
import { compressImageToBlob } from '../utils/imageUtils';

/**
 * Supabase Storage configuration
 */
const SUPABASE_URL = 'https://vuexssjcpcwtcynxmbur.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ1ZXhzc2pjcGN3dGN5bnhtYnVyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA5NzY0NDMsImV4cCI6MjA4NjU1MjQ0M30.ACL_CAbmppDtD_VmU0CEcPHJTwPLLVfeN10QknkVSpw';
const STORAGE_BUCKET = 'images';

/**
 * Upload types for organizing files in storage
 */
export type UploadType = 'avatars' | 'expenses' | 'payments' | 'gallery' | 'packages' | 'inventory' | 'products' | 'music' | 'catalogs' | 'settings' | 'concept-shoots' | 'contracts' | 'general';

/**
 * Get the correct Supabase Storage bucket for each upload type.
 * - 'music' → bucket 'audio'
 * - 'catalogs' → bucket 'catalogs'
 * - everything else → bucket 'images'
 */
const getBucketForType = (type: UploadType): string => {
    if (type === 'music') return 'audio';
    if (type === 'catalogs') return 'catalogs';
    return STORAGE_BUCKET; // 'images'
};

/**
 * Upload a file to Supabase Storage.
 * Routes to the correct bucket based on upload type.
 * 
 * @param file - The file to upload
 * @param type - Category for organizing files (e.g., 'avatars', 'music', 'catalogs')
 * @param customPath - Optional custom path within the type folder
 * @returns Public URL of the uploaded file
 */
export const uploadImage = async (
    file: File,
    type: UploadType = 'general',
    customPath?: string
): Promise<string> => {
    try {
        const bucket = getBucketForType(type);
        console.log(`[Upload] Uploading ${file.name} (${(file.size / 1024 / 1024).toFixed(2)}MB) to bucket '${bucket}'...`);

        // Step 1: Generate unique file path
        const tenantId = localStorage.getItem('tenant_id') || 'default';
        const timestamp = Date.now();
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').substring(0, 50);
        const filePath = customPath
            ? `${tenantId}/${type}/${customPath}`
            : `${tenantId}/${type}/${timestamp}_${safeName}`;

        // Step 2: Upload file to the correct Supabase Storage bucket
        console.log(`[Upload] Uploading to ${bucket}/${filePath}...`);
        const uploadUrl = `${SUPABASE_URL}/storage/v1/object/${bucket}/${filePath}`;

        const response = await fetch(uploadUrl, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
                'apikey': SUPABASE_ANON_KEY,
                'Content-Type': file.type || 'image/jpeg',
                'x-upsert': 'true', // Overwrite if exists
            },
            body: file, // Upload original file directly
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Upload failed (${response.status}): ${errorText}`);
        }

        // Step 3: Return public URL
        const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/${filePath}`;
        console.log(`[Upload] ✅ Uploaded: ${publicUrl} (${(file.size / 1024 / 1024).toFixed(2)}MB)`);
        return publicUrl;
    } catch (error) {
        console.error('[Upload] ❌ Upload failed:', error);
        throw error;
    }
};

/**
 * Upload multiple images in parallel
 */
export const uploadImages = async (
    files: File[],
    type: UploadType = 'general'
): Promise<string[]> => {
    return Promise.all(files.map(f => uploadImage(f, type)));
};

/**
 * Delete an image from Supabase Storage by its URL
 */
export const deleteImage = async (url: string): Promise<void> => {
    try {
        const prefix = `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/`;
        if (!url.startsWith(prefix)) return;

        const filePath = url.replace(prefix, '');
        const deleteUrl = `${SUPABASE_URL}/storage/v1/object/${STORAGE_BUCKET}/${filePath}`;

        await fetch(deleteUrl, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
                'apikey': SUPABASE_ANON_KEY,
            },
        });
        console.log(`[Upload] 🗑️ Deleted: ${filePath}`);
    } catch (error) {
        console.error('[Upload] Failed to delete image:', error);
    }
};

/**
 * Check if a URL is a Supabase Storage URL (vs base64 data URI)
 */
export const isStorageUrl = (url: string): boolean => {
    return url?.startsWith('http') && !url.startsWith('data:');
};

/**
 * Delete multiple files from Supabase Storage by their URLs.
 * Filters out non-Storage URLs (base64, empty, null) automatically.
 * Used for cleanup when deleting data that contains file references.
 */
export const deleteStorageUrls = async (urls: (string | undefined | null)[]): Promise<void> => {
    const storageUrls = urls.filter((url): url is string => !!url && isStorageUrl(url));
    if (storageUrls.length === 0) return;
    console.log(`[Storage Cleanup] Deleting ${storageUrls.length} files...`);
    await Promise.allSettled(storageUrls.map(url => deleteImage(url)));
};
