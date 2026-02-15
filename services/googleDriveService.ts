// GOOGLE DRIVE SERVICE
// Handles interactions with Google Drive API via 'gapi' + Google Identity Services (GIS) for OAuth2

const GAPI_SCRIPT_SRC = 'https://apis.google.com/js/api.js';
const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';

interface DriveFile {
    id: string;
    name: string;
    mimeType: string;
    thumbnailLink?: string;
    webViewLink?: string;
    webContentLink?: string;
    parents?: string[];
}

let gapiInited = false;
let gisLoaded = false;
let cachedAccessToken: string | null = null;
let tokenExpiresAt = 0;
let cachedHintEmail: string = ''; // Remember configured email for silent refresh

export const googleDriveService = {
    // 1. Load GAPI Client (for API discovery)
    loadGapi: async (apiKey: string): Promise<void> => {
        if (gapiInited) return;

        return new Promise((resolve, reject) => {
            // Check if script already loaded
            if (window.gapi) {
                window.gapi.load('client', async () => {
                    try {
                        await window.gapi.client.init({
                            apiKey: apiKey,
                            discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/drive/v3/rest'],
                        });
                        gapiInited = true;
                        resolve();
                    } catch (err) {
                        reject(err);
                    }
                });
                return;
            }

            const script = document.createElement('script');
            script.src = GAPI_SCRIPT_SRC;
            script.onload = () => {
                window.gapi.load('client', async () => {
                    try {
                        await window.gapi.client.init({
                            apiKey: apiKey,
                            discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/drive/v3/rest'],
                        });
                        gapiInited = true;
                        resolve();
                    } catch (err) {
                        reject(err);
                    }
                });
            };
            script.onerror = (e) => reject(e);
            document.body.appendChild(script);
        });
    },

    // 1b. Load Google Identity Services (GIS) for OAuth2
    loadGis: async (): Promise<void> => {
        if (gisLoaded) return;

        return new Promise((resolve, reject) => {
            if (window.google?.accounts?.oauth2) {
                gisLoaded = true;
                resolve();
                return;
            }

            const script = document.createElement('script');
            script.src = GIS_SCRIPT_SRC;
            script.onload = () => {
                gisLoaded = true;
                resolve();
            };
            script.onerror = (e) => reject(e);
            document.body.appendChild(script);
        });
    },

    // 1c. Ensure OAuth2 authentication for write operations
    // hintEmail: pre-select this account (from API settings) to avoid account chooser popup
    ensureAuth: async (clientId: string, hintEmail?: string): Promise<string> => {
        // Remember the hint email for future internal calls
        if (hintEmail) cachedHintEmail = hintEmail;
        const emailHint = hintEmail || cachedHintEmail;
        // Return cached token if still valid (with 60s buffer)
        if (cachedAccessToken && Date.now() < tokenExpiresAt - 60000) {
            // Set the token on GAPI client
            window.gapi.client.setToken({ access_token: cachedAccessToken });
            return cachedAccessToken;
        }

        await googleDriveService.loadGis();

        // Try silent refresh first (no popup if consent already granted)
        try {
            const token = await new Promise<string>((resolve, reject) => {
                const tokenClient = window.google.accounts.oauth2.initTokenClient({
                    client_id: clientId,
                    scope: DRIVE_SCOPE,
                    hint: emailHint, // Pre-select configured email
                    prompt: '',  // Silent: no popup if already authorized
                    callback: (response: any) => {
                        if (response.error) {
                            reject(new Error(`OAuth silent: ${response.error}`));
                            return;
                        }
                        cachedAccessToken = response.access_token;
                        tokenExpiresAt = Date.now() + (response.expires_in * 1000);
                        window.gapi.client.setToken({ access_token: response.access_token });
                        resolve(response.access_token);
                    },
                    error_callback: (error: any) => {
                        reject(new Error(`GIS silent: ${error.message || error.type || 'Unknown'}`));
                    },
                });
                tokenClient.requestAccessToken();
            });
            return token;
        } catch (silentError) {
            console.log('[Drive Auth] Silent refresh failed, showing consent dialog:', silentError);
        }

        // Fallback: Interactive consent (first-time or consent revoked)
        return new Promise((resolve, reject) => {
            const tokenClient = window.google.accounts.oauth2.initTokenClient({
                client_id: clientId,
                scope: DRIVE_SCOPE,
                hint: emailHint, // Still pre-select configured email
                prompt: 'consent',
                callback: (response: any) => {
                    if (response.error) {
                        console.error('OAuth error:', response);
                        reject(new Error(`OAuth error: ${response.error}`));
                        return;
                    }
                    cachedAccessToken = response.access_token;
                    tokenExpiresAt = Date.now() + (response.expires_in * 1000);
                    // Set the token on GAPI client so all subsequent calls are authenticated
                    window.gapi.client.setToken({ access_token: response.access_token });
                    resolve(response.access_token);
                },
                error_callback: (error: any) => {
                    console.error('GIS error:', error);
                    reject(new Error(`GIS error: ${error.message || 'Unknown error'}`));
                },
            });
            tokenClient.requestAccessToken();
        });
    },

    // Helper: Get cached access token (for upload operations)
    getAccessToken: (): string | null => {
        if (cachedAccessToken && Date.now() < tokenExpiresAt - 60000) {
            return cachedAccessToken;
        }
        return null;
    },

    // 2. List Files in Folder (read-only, API Key is sufficient)
    listFiles: async (folderId: string, apiKey: string): Promise<DriveFile[]> => {
        if (!apiKey) throw new Error("API Key is missing");
        await googleDriveService.loadGapi(apiKey);

        try {
            // Check if folderId looks like a URL, extract ID if so
            let cleanFolderId = folderId;
            if (folderId.includes('drive.google.com')) {
                const match = folderId.match(/[-\w]{25,}/);
                if (match) cleanFolderId = match[0];
            }

            const response = await window.gapi.client.drive.files.list({
                q: `'${cleanFolderId}' in parents and (mimeType contains 'image/' or mimeType = 'application/vnd.google-apps.folder') and trashed = false`,
                fields: 'files(id, name, mimeType, thumbnailLink, webViewLink, webContentLink)',
                pageSize: 100,
                orderBy: 'folder, name'
            });

            return response.result.files || [];
        } catch (error) {
            console.error("Error listing files from Drive:", error);
            throw error;
        }
    },

    // 3. Get File Details
    getFile: async (fileId: string, apiKey: string): Promise<DriveFile | null> => {
        if (!apiKey) throw new Error("API Key is missing");
        await googleDriveService.loadGapi(apiKey);

        try {
            const response = await window.gapi.client.drive.files.get({
                fileId: fileId,
                fields: 'id, name, mimeType, webViewLink, thumbnailLink'
            });
            return response.result;
        } catch (error) {
            console.error("Error getting file:", error);
            return null;
        }
    },

    // 4. Helper: Remove Accents (Vietnamese to English)
    removeAccents: (str: string): string => {
        return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");
    },

    // 5. Get or Create Folder (requires OAuth2 for create)
    getOrCreateFolder: async (folderName: string, parentId: string, apiKey: string): Promise<DriveFile> => {
        const cleanName = googleDriveService.removeAccents(folderName).trim();

        // Check if exists (read operation)
        const existing = await window.gapi.client.drive.files.list({
            q: `'${parentId}' in parents and name = '${cleanName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
            fields: 'files(id, name, mimeType, webViewLink)',
            pageSize: 1
        });

        if (existing.result.files && existing.result.files.length > 0) {
            return existing.result.files[0];
        }

        // Create (write operation — requires OAuth2 token already set via ensureAuth)
        const fileMetadata = {
            'name': cleanName,
            'mimeType': 'application/vnd.google-apps.folder',
            'parents': [parentId]
        };
        const response = await window.gapi.client.drive.files.create({
            resource: fileMetadata,
            fields: 'id, name, mimeType, webViewLink'
        });
        return response.result;
    },

    // 6. Create Contract Folder Structure (requires OAuth2)
    createContractFolderStructure: async (
        contractId: string,
        zaloGroupName: string,
        rootFolderId: string,
        apiKey: string,
        creationDate: Date | string,
        clientId?: string,
        hintEmail?: string
    ): Promise<{ originalUrl: string, editedUrl: string, printUrl: string, contractFolderId: string }> => {
        if (!apiKey) throw new Error("API Key missing");
        await googleDriveService.loadGapi(apiKey);

        // ★ CRITICAL: Authenticate with OAuth2 before write operations
        if (clientId) {
            await googleDriveService.ensureAuth(clientId, hintEmail);
        }

        // 1. Calculate Date Paths
        const dateObj = typeof creationDate === 'string' ? new Date(creationDate) : creationDate;
        const year = dateObj.getFullYear().toString();
        const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
        const day = dateObj.getDate().toString().padStart(2, '0');

        const yearFolder = year;
        const monthFolder = `${month}.${year}`;
        const dayFolder = `${day}.${month}`;

        // 2. Format Folder Name: Use Zalo Group Name (already includes contract ID)
        const contractFolderName = googleDriveService.removeAccents(zaloGroupName).replace(/[^a-zA-Z0-9\s.-]/g, '').trim();

        try {
            // 3. Traverse/Create Hierarchy
            const yFolder = await googleDriveService.getOrCreateFolder(yearFolder, rootFolderId, apiKey);
            const mFolder = await googleDriveService.getOrCreateFolder(monthFolder, yFolder.id, apiKey);
            const dFolder = await googleDriveService.getOrCreateFolder(dayFolder, mFolder.id, apiKey);
            const cFolder = await googleDriveService.getOrCreateFolder(contractFolderName, dFolder.id, apiKey);

            // 4. Create Subfolders
            const prefix = contractId.substring(0, 12);

            const originalFolderName = `Anh goc ${contractFolderName}`;
            const originalFolder = await googleDriveService.getOrCreateFolder(originalFolderName, cFolder.id, apiKey);

            const printFolderName = `In ${prefix}`;
            const printFolder = await googleDriveService.getOrCreateFolder(printFolderName, cFolder.id, apiKey);

            const editedFolderName = `sua ok`;
            const editedFolder = await googleDriveService.getOrCreateFolder(editedFolderName, cFolder.id, apiKey);

            await googleDriveService.getOrCreateFolder(`Raw`, cFolder.id, apiKey);
            await googleDriveService.getOrCreateFolder(`ds chon`, cFolder.id, apiKey);
            await googleDriveService.getOrCreateFolder(`chon raw`, cFolder.id, apiKey);
            await googleDriveService.getOrCreateFolder(`Chay mau ok ${prefix}`, cFolder.id, apiKey);

            return {
                originalUrl: originalFolder.webViewLink || '',
                editedUrl: editedFolder.webViewLink || '',
                printUrl: printFolder.webViewLink || '',
                contractFolderId: cFolder.id
            };

        } catch (error) {
            console.error("Error creating folder structure:", error);
            throw error;
        }
    },

    // 7. Upload File to Google Drive
    uploadFile: async (
        fileName: string,
        base64Content: string,
        mimeType: string,
        parentId: string,
        accessToken: string
    ): Promise<DriveFile | null> => {
        try {
            const boundary = '-------314159265358979323846';
            const delimiter = "\r\n--" + boundary + "\r\n";
            const closeDelim = "\r\n--" + boundary + "--";

            const metadata = {
                name: fileName,
                mimeType: mimeType,
                parents: [parentId]
            };

            const multipartRequestBody =
                delimiter +
                'Content-Type: application/json\r\n\r\n' +
                JSON.stringify(metadata) +
                delimiter +
                'Content-Type: ' + mimeType + '\r\n' +
                'Content-Transfer-Encoding: base64\r\n' +
                '\r\n' +
                base64Content +
                closeDelim;

            const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'multipart/related; boundary=' + boundary
                },
                body: multipartRequestBody
            });

            if (!response.ok) {
                console.error('Upload error:', await response.text());
                return null;
            }

            return await response.json();
        } catch (error) {
            console.error("Error uploading file:", error);
            return null;
        }
    },

    // 8. Upload Contract Image (PNG) to HD Folder
    uploadContractImage: async (
        contract: { id: string, customerInfo: { name: string } },
        base64ImageData: string,
        rootFolderId: string,
        apiKey: string,
        accessToken: string,
        creationDate: Date | string
    ): Promise<{ success: boolean; fileUrl?: string; version: number }> => {
        if (!apiKey || !accessToken) {
            console.error("API Key or Access Token missing");
            return { success: false, version: 0 };
        }

        try {
            await googleDriveService.loadGapi(apiKey);

            // Set the access token for GAPI calls
            window.gapi.client.setToken({ access_token: accessToken });

            const dateObj = typeof creationDate === 'string' ? new Date(creationDate) : creationDate;
            const year = dateObj.getFullYear().toString();
            const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
            const day = dateObj.getDate().toString().padStart(2, '0');

            const yearFolder = year;
            const monthFolder = `${month}.${year}`;
            const dayFolder = `${day}.${month}`;

            const rawFolderName = `${contract.id} ${contract.customerInfo.name}`;
            const contractFolderName = googleDriveService.removeAccents(rawFolderName).replace(/[^a-zA-Z0-9\s.-]/g, '');

            const yFolder = await googleDriveService.getOrCreateFolder(yearFolder, rootFolderId, apiKey);
            const mFolder = await googleDriveService.getOrCreateFolder(monthFolder, yFolder.id, apiKey);
            const dFolder = await googleDriveService.getOrCreateFolder(dayFolder, mFolder.id, apiKey);
            const cFolder = await googleDriveService.getOrCreateFolder(contractFolderName, dFolder.id, apiKey);

            const hdFolder = await googleDriveService.getOrCreateFolder('HD', cFolder.id, apiKey);

            const existingFiles = await window.gapi.client.drive.files.list({
                q: `'${hdFolder.id}' in parents and name contains 'hop-dong-v' and mimeType = 'image/png' and trashed = false`,
                fields: 'files(id, name)',
                pageSize: 100
            });

            let maxVersion = 0;
            (existingFiles.result.files || []).forEach((f: any) => {
                const match = f.name.match(/hop-dong-v(\d+)\.png/);
                if (match) {
                    const vNum = parseInt(match[1], 10);
                    if (vNum > maxVersion) maxVersion = vNum;
                }
            });

            const newVersion = maxVersion + 1;
            const newFileName = `hop-dong-v${newVersion}.png`;

            const uploadedFile = await googleDriveService.uploadFile(
                newFileName,
                base64ImageData,
                'image/png',
                hdFolder.id,
                accessToken
            );

            if (!uploadedFile) {
                return { success: false, version: newVersion };
            }

            return {
                success: true,
                fileUrl: uploadedFile.webViewLink || '',
                version: newVersion
            };

        } catch (error) {
            console.error("Error uploading contract image:", error);
            return { success: false, version: 0 };
        }
    },

    // 9. Find a sub-folder by name inside a parent folder
    findSubFolder: async (parentFolderId: string, folderName: string, apiKey: string): Promise<string | null> => {
        try {
            await googleDriveService.loadGapi(apiKey);
            const cleanName = googleDriveService.removeAccents(folderName).trim();
            const response = await window.gapi.client.drive.files.list({
                q: `'${parentFolderId}' in parents and name = '${cleanName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
                fields: 'files(id, name)',
                pageSize: 1
            });
            const files = response.result.files || [];
            return files.length > 0 ? files[0].id : null;
        } catch (error) {
            console.error(`Error finding subfolder '${folderName}':`, error);
            return null;
        }
    },

    // 10. Copy selected photo files to a target folder (requires OAuth2)
    copySelectedPhotosToFolder: async (
        fileIds: string[],
        targetFolderId: string,
        apiKey: string,
        clientId: string
    ): Promise<{ copied: number; errors: number }> => {
        if (!fileIds.length) return { copied: 0, errors: 0 };

        await googleDriveService.loadGapi(apiKey);
        await googleDriveService.ensureAuth(clientId);

        let copied = 0;
        let errors = 0;

        for (const fileId of fileIds) {
            try {
                await window.gapi.client.drive.files.copy({
                    fileId: fileId,
                    resource: {
                        parents: [targetFolderId]
                    },
                    fields: 'id, name'
                });
                copied++;
            } catch (error) {
                console.error(`Error copying file ${fileId}:`, error);
                errors++;
            }
        }

        return { copied, errors };
    },

    // 11. Copy selected photos from Raw folder to Chon Raw folder (fire-and-forget)
    copyPhotosFromRawToChonRaw: async (
        contractFolderId: string,
        selectedPhotoNames: string[],
        apiKey: string,
        clientId: string
    ): Promise<{ copied: number; errors: number }> => {
        if (!contractFolderId || !selectedPhotoNames.length) return { copied: 0, errors: 0 };

        try {
            await googleDriveService.loadGapi(apiKey);
            await googleDriveService.ensureAuth(clientId);

            // 1. Find Raw and chon raw folders
            const rawFolderId = await googleDriveService.findSubFolder(contractFolderId, 'Raw', apiKey);
            const chonRawFolderId = await googleDriveService.findSubFolder(contractFolderId, 'chon raw', apiKey);

            if (!rawFolderId) {
                console.warn('[Drive Copy] Raw folder not found in contract folder');
                return { copied: 0, errors: 0 };
            }
            if (!chonRawFolderId) {
                console.warn('[Drive Copy] chon raw folder not found in contract folder');
                return { copied: 0, errors: 0 };
            }

            // 2. List all files in Raw folder
            const rawFiles = await googleDriveService.listFiles(rawFolderId, apiKey);
            const imageFiles = rawFiles.filter(f => f.mimeType.startsWith('image/'));

            // 3. Match selected photo names with Raw files
            // Extract numeric code from photo name for matching (e.g., "SST6541.JPG" → "6541")
            const getPhotoCode = (name: string): string => {
                const match = name.replace(/\.[^.]+$/, '').match(/\d+/);
                return match ? match[0] : name.toLowerCase();
            };

            const selectedCodes = new Set(selectedPhotoNames.map(n => getPhotoCode(n)));

            const matchedFiles = imageFiles.filter(f => {
                const code = getPhotoCode(f.name);
                return selectedCodes.has(code);
            });

            if (matchedFiles.length === 0) {
                console.warn('[Drive Copy] No matching files found in Raw folder');
                return { copied: 0, errors: 0 };
            }

            // 4. Check existing files in chon raw to avoid duplicates
            const existingFiles = await googleDriveService.listFiles(chonRawFolderId, apiKey);
            const existingNames = new Set(existingFiles.map(f => f.name.toLowerCase()));

            const filesToCopy = matchedFiles.filter(f => !existingNames.has(f.name.toLowerCase()));

            if (filesToCopy.length === 0) {
                console.log('[Drive Copy] All selected files already exist in chon raw');
                return { copied: 0, errors: 0 };
            }

            // 5. Copy files
            console.log(`[Drive Copy] Copying ${filesToCopy.length} file(s) from Raw → chon raw...`);
            const result = await googleDriveService.copySelectedPhotosToFolder(
                filesToCopy.map(f => f.id),
                chonRawFolderId,
                apiKey,
                clientId
            );

            console.log(`[Drive Copy] Done: ${result.copied} copied, ${result.errors} errors`);
            return result;
        } catch (error) {
            console.error('[Drive Copy] Unexpected error:', error);
            return { copied: 0, errors: 1 };
        }
    },

    // 12. Delete (Trash) a folder by ID
    deleteFolder: async (folderId: string, apiKey: string): Promise<boolean> => {
        try {
            await googleDriveService.loadGapi(apiKey);
            // Move to trash (not permanent delete)
            await window.gapi.client.drive.files.update({
                fileId: folderId,
                resource: { trashed: true }
            });
            return true;
        } catch (error) {
            console.error('Error deleting folder:', error);
            return false;
        }
    },

    // 10. Find Raw folder inside a contract folder
    findRawFolder: async (contractFolderId: string, apiKey: string): Promise<string | null> => {
        try {
            await googleDriveService.loadGapi(apiKey);
            const response = await window.gapi.client.drive.files.list({
                q: `'${contractFolderId}' in parents and name = 'Raw' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
                fields: 'files(id)',
                pageSize: 1
            });
            if (response.result.files && response.result.files.length > 0) {
                return response.result.files[0].id;
            }
            return null;
        } catch (error) {
            console.error('Error finding Raw folder:', error);
            return null;
        }
    },

    // 11. Cleanup expired Raw folders for completed contracts
    cleanupExpiredRawFolders: async (
        contracts: Array<{ id: string; status: string; completedAt?: string; driveFolderId?: string; rawCleaned?: boolean }>,
        cleanupDays: number,
        apiKey: string,
        clientId: string,
        onContractUpdate: (contractId: string, updates: { rawCleaned: boolean }) => void
    ): Promise<{ cleaned: number; errors: number }> => {
        if (!cleanupDays || cleanupDays <= 0) return { cleaned: 0, errors: 0 };

        let cleaned = 0;
        let errors = 0;
        const now = Date.now();
        const cleanupMs = cleanupDays * 24 * 60 * 60 * 1000;

        // Filter eligible contracts
        const eligible = contracts.filter(c =>
            c.status === 'Hoàn thành' &&
            c.completedAt &&
            c.driveFolderId &&
            !c.rawCleaned &&
            (now - new Date(c.completedAt).getTime()) > cleanupMs
        );

        if (eligible.length === 0) return { cleaned: 0, errors: 0 };

        try {
            await googleDriveService.loadGapi(apiKey);
            await googleDriveService.ensureAuth(clientId);

            for (const contract of eligible) {
                try {
                    const rawFolderId = await googleDriveService.findRawFolder(contract.driveFolderId!, apiKey);
                    if (rawFolderId) {
                        const deleted = await googleDriveService.deleteFolder(rawFolderId, apiKey);
                        if (deleted) {
                            onContractUpdate(contract.id, { rawCleaned: true });
                            cleaned++;
                            console.log(`[Drive Cleanup] Deleted Raw folder for contract ${contract.id}`);
                        } else {
                            errors++;
                        }
                    } else {
                        // Raw folder doesn't exist (already deleted or never created)
                        onContractUpdate(contract.id, { rawCleaned: true });
                    }
                } catch (err) {
                    console.error(`[Drive Cleanup] Error cleaning contract ${contract.id}:`, err);
                    errors++;
                }
            }
        } catch (authError) {
            console.error('[Drive Cleanup] Authentication failed:', authError);
        }

        return { cleaned, errors };
    }
};

// ==================== BACKEND PROXY (Service Account mode) ====================
// When serviceAccountKey is configured, all Drive operations go through the backend
// No OAuth popup needed — ever.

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
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...(tenantId ? { 'x-tenant-id': tenantId } : {}),
    };
};

export const driveBackendProxy = {
    // Create folder structure for a contract (via backend Service Account)
    createFolders: async (contractId: string, zaloGroupName: string, rootFolderId: string, creationDate: Date | string): Promise<{
        originalUrl: string; editedUrl: string; printUrl: string; contractFolderId: string;
    }> => {
        const res = await fetch(`${getApiBaseUrl()}/drive/create-folders`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ contractId, zaloGroupName, rootFolderId, creationDate }),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({ error: 'Network error' }));
            throw new Error(err.error || 'Failed to create Drive folders');
        }
        return res.json();
    },

    // List files in a folder (via backend Service Account)
    listFiles: async (folderId: string): Promise<{ files: any[] }> => {
        const encodedId = encodeURIComponent(folderId);
        const res = await fetch(`${getApiBaseUrl()}/drive/list-files/${encodedId}`, {
            headers: getAuthHeaders(),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({ error: 'Network error' }));
            throw new Error(err.error || 'Failed to list files');
        }
        return res.json();
    },

    // Copy selected photos from Raw → chon raw (via backend Service Account)
    copyToChonRaw: async (contractFolderId: string, selectedPhotoNames: string[]): Promise<{ copied: number; errors: number }> => {
        const res = await fetch(`${getApiBaseUrl()}/drive/copy-to-chon-raw`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ contractFolderId, selectedPhotoNames }),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({ error: 'Network error' }));
            throw new Error(err.error || 'Failed to copy files');
        }
        return res.json();
    },

    // Upload a file (via backend Service Account)
    uploadFile: async (folderId: string, fileName: string, base64Content: string, mimeType?: string): Promise<any> => {
        const res = await fetch(`${getApiBaseUrl()}/drive/upload-file`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ folderId, fileName, base64Content, mimeType }),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({ error: 'Network error' }));
            throw new Error(err.error || 'Failed to upload file');
        }
        return res.json();
    },

    // Find contract folder by navigating date hierarchy (via backend Service Account)
    findContractFolder: async (rootFolderId: string, contractId: string, creationDate?: string): Promise<any> => {
        const res = await fetch(`${getApiBaseUrl()}/drive/find-contract-folder`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ rootFolderId, contractId, creationDate }),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({ error: 'Network error' }));
            throw new Error(err.error || 'Failed to find contract folder');
        }
        return res.json();
    },
};

// Type definitions for global objects
declare global {
    interface Window {
        gapi: any;
        google: any;
    }
}
