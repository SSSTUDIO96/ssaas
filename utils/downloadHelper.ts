/**
 * Download Helper
 * Routes Google Drive file downloads through the backend proxy to avoid CORS issues
 * and ensure compatibility with iPad/iOS Safari.
 * 
 * For multiple files: uses ZIP download (single file) to avoid Safari blocking.
 * For saving to Photos on iOS: uses Web Share API with native share sheet.
 */

const getApiBaseUrl = (): string => {
    if ((import.meta as any).env?.VITE_API_URL) return (import.meta as any).env.VITE_API_URL;
    if (typeof window !== 'undefined' && !window.location.hostname.includes('localhost')) {
        return 'https://ssapp-production.up.railway.app/api';
    }
    return 'http://localhost:3001/api';
};

const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('auth_token');
    const tenantId = localStorage.getItem('tenant_id');
    return {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...(tenantId ? { 'x-tenant-id': tenantId } : {}),
    };
};

/**
 * Extract Google Drive file ID from various URL formats.
 */
function extractDriveFileId(url: string): string | null {
    try {
        const urlObj = new URL(url);
        const idParam = urlObj.searchParams.get('id');
        if (idParam && (url.includes('drive.google.com') || url.includes('googleusercontent.com'))) {
            return idParam;
        }
        const match = url.match(/\/(?:file\/)?d\/([a-zA-Z0-9_-]+)/);
        if (match) return match[1];
        const lhMatch = url.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
        if (lhMatch) return lhMatch[1];
        return null;
    } catch {
        return null;
    }
}

/**
 * Check if Web Share API with file sharing is available (iOS Safari 15+)
 */
export const canShareFiles = (): boolean => {
    return typeof navigator !== 'undefined' && !!navigator.share && !!navigator.canShare;
};

/**
 * Fetch a file from the backend proxy as a File object.
 */
async function fetchDriveFileAsFile(fileId: string, fallbackName: string): Promise<File | null> {
    try {
        const proxyUrl = `${getApiBaseUrl()}/drive/download/${fileId}`;
        const response = await fetch(proxyUrl, { headers: getAuthHeaders() });
        if (!response.ok) throw new Error(`Proxy failed: ${response.status}`);

        // Extract original filename from Content-Disposition header (set by backend from Drive metadata)
        let fileName = fallbackName;
        const disposition = response.headers.get('Content-Disposition');
        if (disposition) {
            const match = disposition.match(/filename="?([^";\n]+)"?/);
            if (match) fileName = decodeURIComponent(match[1]);
        }

        const blob = await response.blob();
        return new File([blob], fileName, { type: blob.type || 'image/jpeg' });
    } catch (error) {
        console.warn(`Failed to fetch file ${fileId}:`, error);
        return null;
    }
}

/**
 * Step 1: Fetch photos from Drive proxy into memory as File objects.
 * Call this on the first button tap (can be async, no user-gesture needed).
 * Returns an array of File objects ready for sharing.
 */
export const preparePhotosForShare = async (
    photos: { url: string; name: string }[],
    onProgress?: (current: number, total: number) => void
): Promise<File[]> => {
    const files: File[] = [];

    for (let i = 0; i < photos.length; i++) {
        onProgress?.(i + 1, photos.length);
        const driveFileId = extractDriveFileId(photos[i].url);
        if (driveFileId) {
            const file = await fetchDriveFileAsFile(driveFileId, photos[i].name);
            if (file) files.push(file);
        }
    }

    return files;
};

/**
 * Step 2: Share pre-fetched files via Web Share API.
 * MUST be called from a direct user tap/click (user gesture required by Safari).
 * Returns true if share was initiated successfully.
 */
export const shareFilesToAlbum = async (files: File[]): Promise<boolean> => {
    if (!canShareFiles() || files.length === 0) return false;

    try {
        const shareData = { files };
        if (!navigator.canShare(shareData)) {
            console.warn('Cannot share these files');
            return false;
        }
        await navigator.share(shareData);
        return true;
    } catch (error: any) {
        if (error?.name === 'AbortError') return true; // User dismissed share sheet
        console.warn('Share failed:', error);
        return false;
    }
};

/**
 * Legacy wrapper: saves photos to album (single step - only works for 1 photo or quick operations).
 */
export const saveToPhotos = async (
    photos: { url: string; name: string }[],
    onProgress?: (current: number, total: number) => void
): Promise<boolean> => {
    if (!canShareFiles()) return false;
    const files = await preparePhotosForShare(photos, onProgress);
    return shareFilesToAlbum(files);
};

/**
 * Downloads a single file.
 */
export const downloadFile = async (url: string, filename?: string): Promise<boolean> => {
    const driveFileId = extractDriveFileId(url);

    if (driveFileId) {
        try {
            const proxyUrl = `${getApiBaseUrl()}/drive/download/${driveFileId}`;
            const response = await fetch(proxyUrl, { headers: getAuthHeaders() });
            if (!response.ok) throw new Error(`Proxy download failed: ${response.status}`);

            // Extract original filename from backend response header
            let downloadName = filename || 'photo.jpg';
            const disposition = response.headers.get('Content-Disposition');
            if (disposition) {
                const match = disposition.match(/filename="?([^";\n]+)"?/);
                if (match) downloadName = decodeURIComponent(match[1]);
            }

            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = downloadName;
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();
            setTimeout(() => {
                document.body.removeChild(link);
                window.URL.revokeObjectURL(blobUrl);
            }, 200);
            return true;
        } catch (error) {
            console.warn("Backend proxy download failed:", error);
            window.open(url, '_blank');
            return false;
        }
    }

    try {
        const response = await fetch(url, { mode: 'cors' });
        if (!response.ok) throw new Error('Network response was not ok');
        const blob = await response.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = filename || 'downloaded-image.jpg';
        document.body.appendChild(link);
        link.click();
        setTimeout(() => {
            document.body.removeChild(link);
            window.URL.revokeObjectURL(blobUrl);
        }, 100);
        return true;
    } catch (error) {
        console.warn("Direct download failed:", error);
        window.open(url, '_blank');
        return false;
    }
};

/**
 * Downloads multiple files as a single ZIP archive.
 * onProgress reports: 'zipping' (server preparing), 'downloading' (receiving ZIP), 'done', 'error'
 */
export const downloadMultipleFiles = async (
    files: { url: string; name?: string }[],
    onProgress?: (status: 'zipping' | 'downloading' | 'done' | 'error', detail?: string) => void
) => {
    const driveFiles = files
        .map(f => ({ fileId: extractDriveFileId(f.url), name: f.name }))
        .filter((f): f is { fileId: string; name: string | undefined } => f.fileId !== null);

    if (driveFiles.length > 0) {
        try {
            onProgress?.('zipping', `Đang nén ${driveFiles.length} ảnh trên server...`);
            const response = await fetch(`${getApiBaseUrl()}/drive/download-zip`, {
                method: 'POST',
                headers: {
                    ...getAuthHeaders(),
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ files: driveFiles }),
            });
            if (!response.ok) throw new Error(`ZIP download failed: ${response.status}`);

            onProgress?.('downloading', 'Đang tải file ZIP...');

            // Try to read with progress if possible
            const contentLength = response.headers.get('Content-Length');
            let blob: Blob;
            if (contentLength && response.body) {
                const total = parseInt(contentLength, 10);
                const reader = response.body.getReader();
                const chunks: Uint8Array[] = [];
                let received = 0;
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    chunks.push(value);
                    received += value.length;
                    const pct = Math.round((received / total) * 100);
                    onProgress?.('downloading', `Đang tải ZIP... ${pct}%`);
                }
                blob = new Blob(chunks as BlobPart[]);
            } else {
                blob = await response.blob();
            }

            const blobUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = `photos_${new Date().toISOString().slice(0, 10)}.zip`;
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();
            setTimeout(() => {
                document.body.removeChild(link);
                window.URL.revokeObjectURL(blobUrl);
            }, 500);
            onProgress?.('done');
            return;
        } catch (error) {
            console.warn('ZIP download failed, falling back to individual downloads:', error);
            onProgress?.('error', 'ZIP thất bại, đang tải từng ảnh...');
        }
    }

    for (let i = 0; i < files.length; i++) {
        onProgress?.('downloading', `Đang tải ảnh ${i + 1}/${files.length}...`);
        await downloadFile(files[i].url, files[i].name);
        await new Promise(resolve => setTimeout(resolve, 800));
    }
    onProgress?.('done');
};
