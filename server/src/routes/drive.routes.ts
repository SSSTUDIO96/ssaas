import { Router, Request, Response } from 'express';
import { google } from 'googleapis';
import prisma from '../lib/prisma';
import { authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// Helper: Get authenticated Drive client from Service Account key stored in tenant settings
async function getDriveClient(tenantId: string) {
    const settings = await prisma.tenantSettings.findUnique({ where: { tenantId } });
    if (!settings) throw new Error('Settings not found');

    const driveInfo = settings.googleDriveInfo as any;
    if (!driveInfo?.serviceAccountKey) {
        throw new Error('Service Account key not configured. Go to Settings > API > Google Drive to paste the JSON key.');
    }

    let keyData: any;
    try {
        keyData = typeof driveInfo.serviceAccountKey === 'string'
            ? JSON.parse(driveInfo.serviceAccountKey)
            : driveInfo.serviceAccountKey;
    } catch {
        throw new Error('Invalid Service Account key JSON format');
    }

    const auth = new google.auth.GoogleAuth({
        credentials: {
            client_email: keyData.client_email,
            private_key: keyData.private_key,
        },
        scopes: ['https://www.googleapis.com/auth/drive'],
    });

    return google.drive({ version: 'v3', auth });
}

// Helper: Remove Vietnamese accents
function removeAccents(str: string): string {
    return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
}

// Helper: Get or Create folder
async function getOrCreateFolder(drive: any, folderName: string, parentId: string): Promise<{ id: string; name: string; webViewLink: string }> {
    const cleanName = removeAccents(folderName).trim();

    // Check if exists
    const existing = await drive.files.list({
        q: `'${parentId}' in parents and name = '${cleanName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
        fields: 'files(id, name, webViewLink)',
        pageSize: 1,
    });

    if (existing.data.files && existing.data.files.length > 0) {
        return existing.data.files[0];
    }

    // Create
    const created = await drive.files.create({
        requestBody: {
            name: cleanName,
            mimeType: 'application/vnd.google-apps.folder',
            parents: [parentId],
        },
        fields: 'id, name, webViewLink',
    });

    return created.data;
}

// ==================== ROUTES ====================

// POST /api/drive/create-folders
// Creates the full folder structure for a contract
router.post('/create-folders', async (req: Request, res: Response) => {
    try {
        const { contractId, zaloGroupName, rootFolderId, creationDate } = req.body;

        if (!contractId || !zaloGroupName || !rootFolderId) {
            return res.status(400).json({ error: 'Missing required fields: contractId, zaloGroupName, rootFolderId' });
        }

        const drive = await getDriveClient(req.tenantId!);

        // Calculate date paths
        const dateObj = new Date(creationDate || Date.now());
        const year = dateObj.getFullYear().toString();
        const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
        const day = dateObj.getDate().toString().padStart(2, '0');

        // Create hierarchy: Year / Month.Year / Day.Month
        const yearFolder = await getOrCreateFolder(drive, year, rootFolderId);
        const monthFolder = await getOrCreateFolder(drive, `${month}.${year}`, yearFolder.id);
        const dayFolder = await getOrCreateFolder(drive, `${day}.${month}`, monthFolder.id);

        // Contract folder
        const contractFolderName = removeAccents(zaloGroupName).trim();
        const cFolder = await getOrCreateFolder(drive, contractFolderName, dayFolder.id);

        // Create subfolders
        await getOrCreateFolder(drive, `Anh goc ${contractFolderName}`, cFolder.id);
        await getOrCreateFolder(drive, `In ${contractId}`, cFolder.id);
        await getOrCreateFolder(drive, 'sua ok', cFolder.id);
        await getOrCreateFolder(drive, 'Raw', cFolder.id);
        await getOrCreateFolder(drive, 'ds chon', cFolder.id);
        await getOrCreateFolder(drive, 'chon raw', cFolder.id);
        await getOrCreateFolder(drive, `Chay mau ok ${contractId}`, cFolder.id);
        const hdFolder = await getOrCreateFolder(drive, 'HD', cFolder.id);

        // ★ After creation, list ALL subfolders and return their actual links
        const allSubResult = await drive.files.list({
            q: `'${cFolder.id}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
            fields: 'files(id, name, webViewLink)',
            pageSize: 50,
            orderBy: 'name',
        });
        const allSubfolders = (allSubResult.data.files || []).map((f: any) => ({
            id: f.id || '',
            name: f.name || '',
            webViewLink: f.webViewLink || `https://drive.google.com/drive/folders/${f.id}`,
        }));

        // Auto-match: find subfolder links by scanning what was actually created
        const findLink = (keywords: string[]) => {
            for (const kw of keywords) {
                const m = allSubfolders.find(f => removeAccents(f.name).toLowerCase().includes(kw.toLowerCase()));
                if (m) return m.webViewLink;
            }
            return '';
        };

        res.json({
            originalUrl: findLink(['anh goc']),
            editedUrl: findLink(['sua ok']),
            printUrl: findLink(['in ']),
            contractFolderId: cFolder.id,
            contractFolderLink: cFolder.webViewLink || `https://drive.google.com/drive/folders/${cFolder.id}`,
            hdFolderId: hdFolder.id,
            hdFolderLink: hdFolder.webViewLink || `https://drive.google.com/drive/folders/${hdFolder.id}`,
            allSubfolders,
        });
    } catch (error: any) {
        console.error('[Drive] Create folders error:', error);
        res.status(500).json({ error: error.message || 'Failed to create Drive folders' });
    }
});

// GET /api/drive/list-files/:folderId
// Lists files in a Drive folder
router.get('/list-files/:folderId', async (req: Request, res: Response) => {
    try {
        const folderId = req.params.folderId as string;

        // Extract ID from URL if needed
        let cleanFolderId = folderId;
        if (folderId.includes('drive.google.com')) {
            const match = folderId.match(/[-\w]{25,}/);
            if (match) cleanFolderId = match[0];
        }

        const drive = await getDriveClient(req.tenantId!);

        const response = await drive.files.list({
            q: `'${cleanFolderId}' in parents and (mimeType contains 'image/' or mimeType = 'application/vnd.google-apps.folder') and trashed = false`,
            fields: 'files(id, name, mimeType, thumbnailLink, webViewLink, webContentLink)',
            pageSize: 100,
            orderBy: 'folder, name',
        });

        res.json({ files: response.data.files || [] });
    } catch (error: any) {
        console.error('[Drive] List files error:', error);
        res.status(500).json({ error: error.message || 'Failed to list Drive files' });
    }
});

// POST /api/drive/find-contract-folder
// 1) Navigate: rootFolderId → yyyy → mm.yyyy → dd.mm
// 2) Find folder whose name contains contractId
// 3) List ALL subfolders inside it → return links for each
router.post('/find-contract-folder', async (req: Request, res: Response) => {
    try {
        const { rootFolderId, contractId, creationDate } = req.body;

        if (!rootFolderId || !contractId) {
            return res.status(400).json({ error: 'Missing rootFolderId or contractId' });
        }

        const drive = await getDriveClient(req.tenantId!);

        // Helper: find folder by name inside parent (read-only, no create)
        const findFolder = async (parentId: string, name: string) => {
            const cleanName = removeAccents(name).trim();
            const result = await drive.files.list({
                q: `'${parentId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
                fields: 'files(id, name, webViewLink)',
                pageSize: 100,
                orderBy: 'name',
            });
            const files = (result.data.files || []) as any[];
            return files.find(f => removeAccents(f.name || '').trim() === cleanName)
                || files.find(f => removeAccents(f.name || '').trim().includes(cleanName))
                || null;
        };

        // Helper: list all folders inside parent
        const listFolders = async (parentId: string) => {
            const result = await drive.files.list({
                q: `'${parentId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
                fields: 'files(id, name, webViewLink)',
                pageSize: 200,
                orderBy: 'name',
            });
            return ((result.data.files || []) as any[]).map(f => ({
                id: f.id || '',
                name: f.name || '',
                webViewLink: f.webViewLink || `https://drive.google.com/drive/folders/${f.id}`,
            }));
        };

        // Parse date from contract ID or creationDate
        // Contract ID format: S3.150226.07 → 15/02/2026
        let year = '', month = '', day = '';
        const idDateMatch = contractId.match(/\.(\d{2})(\d{2})(\d{2})\./);
        if (idDateMatch) {
            day = idDateMatch[1];
            month = idDateMatch[2];
            year = `20${idDateMatch[3]}`;
        } else if (creationDate) {
            const d = new Date(creationDate);
            year = d.getFullYear().toString();
            month = (d.getMonth() + 1).toString().padStart(2, '0');
            day = d.getDate().toString().padStart(2, '0');
        }

        const steps: { step: string; status: 'ok' | 'not_found'; folderId?: string; folderName?: string; folders?: any[] }[] = [];
        let currentParent = rootFolderId;

        // Step 1: Find year folder
        if (year) {
            const yearFolder = await findFolder(currentParent, year);
            if (yearFolder) {
                steps.push({ step: `📁 Năm: ${year}`, status: 'ok', folderId: yearFolder.id, folderName: yearFolder.name });
                currentParent = yearFolder.id;
            } else {
                const allYears = await listFolders(currentParent);
                steps.push({ step: `📁 Năm: ${year}`, status: 'not_found', folders: allYears });
                return res.json({ success: false, steps, message: `Không tìm thấy thư mục năm ${year}` });
            }
        }

        // Step 2: Find month folder (mm.yyyy)
        if (month && year) {
            const monthName = `${month}.${year}`;
            const monthFolder = await findFolder(currentParent, monthName);
            if (monthFolder) {
                steps.push({ step: `📁 Tháng: ${monthName}`, status: 'ok', folderId: monthFolder.id, folderName: monthFolder.name });
                currentParent = monthFolder.id;
            } else {
                const allMonths = await listFolders(currentParent);
                steps.push({ step: `📁 Tháng: ${monthName}`, status: 'not_found', folders: allMonths });
                return res.json({ success: false, steps, message: `Không tìm thấy thư mục tháng ${monthName}` });
            }
        }

        // Step 3: Find day folder (dd.mm)
        if (day && month) {
            const dayName = `${day}.${month}`;
            const dayFolder = await findFolder(currentParent, dayName);
            if (dayFolder) {
                steps.push({ step: `📁 Ngày: ${dayName}`, status: 'ok', folderId: dayFolder.id, folderName: dayFolder.name });
                currentParent = dayFolder.id;
            } else {
                const allDays = await listFolders(currentParent);
                steps.push({ step: `📁 Ngày: ${dayName}`, status: 'not_found', folders: allDays });
                return res.json({ success: false, steps, message: `Không tìm thấy thư mục ngày ${dayName}` });
            }
        }

        // Step 4: Find contract folder (whose name contains contractId)
        const contractFolders = await listFolders(currentParent);
        const contractFolder = contractFolders.find(f => f.name.includes(contractId));
        if (!contractFolder) {
            steps.push({ step: `📁 Hợp đồng: ${contractId}`, status: 'not_found', folders: contractFolders });
            return res.json({ success: false, steps, message: `Không tìm thấy thư mục hợp đồng ${contractId}` });
        }
        steps.push({ step: `📁 Hợp đồng: ${contractId}`, status: 'ok', folderId: contractFolder.id, folderName: contractFolder.name });

        // Step 5: List ALL subfolders inside contract folder → return every link
        const allSubfolders = await listFolders(contractFolder.id);
        steps.push({ step: '📁 Quét thư mục con', status: 'ok', folders: allSubfolders });

        // Auto-match link types from actual subfolder names
        const findLink = (keywords: string[]) => {
            for (const kw of keywords) {
                const m = allSubfolders.find(f => removeAccents(f.name).toLowerCase().includes(kw.toLowerCase()));
                if (m) return m.webViewLink;
            }
            return '';
        };

        const links = {
            originalPhotoLink: findLink(['anh goc']),
            editedPhotoLink: findLink(['sua ok']),
            printPhotoLink: findLink(['in ']),
        };

        res.json({
            success: true,
            steps,
            links,
            contractFolderId: contractFolder.id,
            contractFolderLink: contractFolder.webViewLink,
            allSubfolders,
        });
    } catch (error: any) {
        console.error('[Drive] Find contract folder error:', error);
        res.status(500).json({ error: error.message || 'Failed to find contract folder' });
    }
});
// POST /api/drive/copy-to-chon-raw
// Copy selected photos from Raw folder to chon raw folder
router.post('/copy-to-chon-raw', async (req: Request, res: Response) => {
    try {
        const { contractFolderId, selectedPhotoNames } = req.body;

        if (!contractFolderId || !selectedPhotoNames?.length) {
            return res.status(400).json({ error: 'Missing contractFolderId or selectedPhotoNames' });
        }

        const drive = await getDriveClient(req.tenantId!);

        // Find Raw and chon raw folders
        const findSubFolder = async (parentId: string, name: string): Promise<string | null> => {
            const cleanName = removeAccents(name).trim();
            const result = await drive.files.list({
                q: `'${parentId}' in parents and name = '${cleanName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
                fields: 'files(id)',
                pageSize: 1,
            });
            return result.data.files?.[0]?.id || null;
        };

        const rawFolderId = await findSubFolder(contractFolderId, 'Raw');
        const chonRawFolderId = await findSubFolder(contractFolderId, 'chon raw');

        if (!rawFolderId) return res.json({ copied: 0, errors: 0, message: 'Raw folder not found' });
        if (!chonRawFolderId) return res.json({ copied: 0, errors: 0, message: 'chon raw folder not found' });

        // List Raw files
        const rawFiles = await drive.files.list({
            q: `'${rawFolderId}' in parents and mimeType contains 'image/' and trashed = false`,
            fields: 'files(id, name, mimeType)',
            pageSize: 500,
        });
        const imageFiles = rawFiles.data.files || [];

        // Match by photo code
        const getPhotoCode = (name: string): string => {
            const match = name.replace(/\.[^.]+$/, '').match(/\d+/);
            return match ? match[0] : name.toLowerCase();
        };

        const selectedCodes = new Set(selectedPhotoNames.map((n: string) => getPhotoCode(n)));
        const matchedFiles = imageFiles.filter((f: any) => selectedCodes.has(getPhotoCode(f.name)));

        if (matchedFiles.length === 0) {
            return res.json({ copied: 0, errors: 0, message: 'No matching files in Raw' });
        }

        // Check existing files in chon raw
        const existingFiles = await drive.files.list({
            q: `'${chonRawFolderId}' in parents and trashed = false`,
            fields: 'files(name)',
            pageSize: 500,
        });
        const existingNames = new Set((existingFiles.data.files || []).map((f: any) => f.name.toLowerCase()));
        const filesToCopy = matchedFiles.filter((f: any) => !existingNames.has(f.name.toLowerCase()));

        if (filesToCopy.length === 0) {
            return res.json({ copied: 0, errors: 0, message: 'All files already in chon raw' });
        }

        // Copy files
        let copied = 0;
        let errors = 0;
        for (const file of filesToCopy) {
            try {
                await drive.files.copy({
                    fileId: file.id!,
                    requestBody: { parents: [chonRawFolderId] },
                    fields: 'id',
                });
                copied++;
            } catch (err) {
                console.error(`[Drive] Copy error for ${file.name}:`, err);
                errors++;
            }
        }

        res.json({ copied, errors });
    } catch (error: any) {
        console.error('[Drive] Copy to chon raw error:', error);
        res.status(500).json({ error: error.message || 'Failed to copy files' });
    }
});

// POST /api/drive/upload-file
// Upload a file (like contract PNG) to a specific folder
router.post('/upload-file', async (req: Request, res: Response) => {
    try {
        const { folderId, fileName, mimeType, base64Content } = req.body;

        if (!folderId || !fileName || !base64Content) {
            return res.status(400).json({ error: 'Missing folderId, fileName, or base64Content' });
        }

        const drive = await getDriveClient(req.tenantId!);

        const buffer = Buffer.from(base64Content, 'base64');
        const { Readable } = require('stream');
        const stream = new Readable();
        stream.push(buffer);
        stream.push(null);

        const result = await drive.files.create({
            requestBody: {
                name: fileName,
                parents: [folderId],
            },
            media: {
                mimeType: mimeType || 'image/png',
                body: stream,
            },
            fields: 'id, name, webViewLink',
        });

        res.json(result.data);
    } catch (error: any) {
        console.error('[Drive] Upload file error:', error);
        res.status(500).json({ error: error.message || 'Failed to upload file' });
    }
});

// DELETE /api/drive/trash/:folderId
// Move a folder to trash
router.delete('/trash/:folderId', async (req: Request, res: Response) => {
    try {
        const folderId = req.params.folderId as string;
        const drive = await getDriveClient(req.tenantId!);

        await (drive.files as any).update({
            fileId: folderId,
            requestBody: { trashed: true },
        });

        res.json({ success: true });
    } catch (error: any) {
        console.error('[Drive] Trash error:', error);
        res.status(500).json({ error: error.message || 'Failed to trash folder' });
    }
});

// GET /api/drive/download/:fileId
// Proxy download a file from Google Drive (avoids CORS, works on iPad/Safari)
router.get('/download/:fileId', async (req: Request, res: Response) => {
    try {
        const fileId = req.params.fileId as string;
        const drive = await getDriveClient(req.tenantId!);

        // Get file metadata first (name + mimeType)
        const meta = await drive.files.get({
            fileId,
            fields: 'name, mimeType, size',
        });

        const fileName = meta.data.name || 'download';
        const mimeType = meta.data.mimeType || 'application/octet-stream';

        // Stream the file content
        const fileStream = await drive.files.get(
            { fileId, alt: 'media' },
            { responseType: 'stream' }
        );

        // Set headers for download
        res.setHeader('Content-Type', mimeType);
        res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
        if (meta.data.size) {
            res.setHeader('Content-Length', meta.data.size);
        }

        // Pipe the stream to the response
        (fileStream.data as any).pipe(res);
    } catch (error: any) {
        console.error('[Drive] Download file error:', error);
        res.status(500).json({ error: error.message || 'Failed to download file' });
    }
});
// POST /api/drive/download-zip
// Download multiple files as a single ZIP (solves iPad Safari blocking multiple downloads)
router.post('/download-zip', async (req: Request, res: Response) => {
    try {
        const { files } = req.body as { files: { fileId: string; name?: string }[] };
        if (!files || !Array.isArray(files) || files.length === 0) {
            return res.status(400).json({ error: 'No files specified' });
        }

        const drive = await getDriveClient(req.tenantId!);

        // Dynamic import archiver
        const archiver = (await import('archiver')).default;
        const archive = archiver('zip', { zlib: { level: 1 } }); // level 1 = fast compression (images are already compressed)

        // Set response headers
        const zipFileName = `photos_${new Date().toISOString().slice(0, 10)}.zip`;
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename="${zipFileName}"`);

        // Pipe archive to response
        archive.pipe(res);

        // Handle archive errors
        archive.on('error', (err: any) => {
            console.error('[Drive] Archive error:', err);
            if (!res.headersSent) {
                res.status(500).json({ error: 'Failed to create ZIP' });
            }
        });

        // Add each file to the archive
        for (let i = 0; i < files.length; i++) {
            try {
                const { fileId, name } = files[i];

                // Get file metadata if name not provided
                let fileName = name;
                if (!fileName) {
                    const meta = await drive.files.get({ fileId, fields: 'name' });
                    fileName = meta.data.name || `photo_${i + 1}.jpg`;
                }

                // Get file stream
                const fileStream = await drive.files.get(
                    { fileId, alt: 'media' },
                    { responseType: 'stream' }
                );

                // Append to archive with the filename
                archive.append(fileStream.data as any, { name: fileName });
            } catch (fileErr: any) {
                console.warn(`[Drive] Failed to add file ${files[i].fileId} to ZIP:`, fileErr.message);
                // Continue with remaining files
            }
        }

        // Finalize the archive
        await archive.finalize();
    } catch (error: any) {
        console.error('[Drive] Download ZIP error:', error);
        if (!res.headersSent) {
            res.status(500).json({ error: error.message || 'Failed to create ZIP download' });
        }
    }
});

export default router;
