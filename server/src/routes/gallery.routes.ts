import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /api/gallery/albums
router.get('/albums', async (req: Request, res: Response) => {
    try {
        const albums = await prisma.galleryAlbum.findMany({ where: { tenantId: req.tenantId! } });
        res.json({ data: albums });
    } catch (error) { res.status(500).json({ error: 'Failed to fetch albums' }); }
});

// POST /api/gallery/albums
router.post('/albums', async (req: Request, res: Response) => {
    try {
        const album = await prisma.galleryAlbum.create({
            data: { id: req.body.id || `album-${Date.now()}`, tenantId: req.tenantId!, data: req.body },
        });
        res.status(201).json(album);
    } catch (error) { res.status(500).json({ error: 'Failed to create album' }); }
});

// PUT /api/gallery/albums/:id
router.put('/albums/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.galleryAlbum.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: { data: req.body },
        });
        const updated = await prisma.galleryAlbum.findFirst({ where: { id, tenantId: req.tenantId! } });
        res.json(updated);
    } catch (error) { res.status(500).json({ error: 'Failed to update album' }); }
});

// DELETE /api/gallery/albums/:id
router.delete('/albums/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.galleryAlbum.deleteMany({ where: { id, tenantId: req.tenantId! } });
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'Failed to delete album' }); }
});

export default router;
