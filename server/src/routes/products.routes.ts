import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /api/products/combo-packages
router.get('/combo-packages', async (req: Request, res: Response) => {
    try {
        const settings = await prisma.tenantSettings.findUnique({ where: { tenantId: req.tenantId! } });
        res.json({ data: (settings?.comboPackages as any[]) || [] });
    } catch (error) { res.status(500).json({ error: 'Failed to fetch combo packages' }); }
});

// PUT /api/products/combo-packages
router.put('/combo-packages', async (req: Request, res: Response) => {
    try {
        await prisma.tenantSettings.upsert({
            where: { tenantId: req.tenantId! },
            create: { tenantId: req.tenantId!, comboPackages: req.body },
            update: { comboPackages: req.body },
        });
        res.json({ data: req.body });
    } catch (error) { res.status(500).json({ error: 'Failed to update combo packages' }); }
});

// GET /api/products/single-services
router.get('/single-services', async (req: Request, res: Response) => {
    try {
        const settings = await prisma.tenantSettings.findUnique({ where: { tenantId: req.tenantId! } });
        res.json({ data: (settings?.singleServices as any[]) || [] });
    } catch (error) { res.status(500).json({ error: 'Failed to fetch single services' }); }
});

// PUT /api/products/single-services
router.put('/single-services', async (req: Request, res: Response) => {
    try {
        await prisma.tenantSettings.upsert({
            where: { tenantId: req.tenantId! },
            create: { tenantId: req.tenantId!, singleServices: req.body },
            update: { singleServices: req.body },
        });
        res.json({ data: req.body });
    } catch (error) { res.status(500).json({ error: 'Failed to update single services' }); }
});

// GET /api/products/print-products
router.get('/print-products', async (req: Request, res: Response) => {
    try {
        const settings = await prisma.tenantSettings.findUnique({ where: { tenantId: req.tenantId! } });
        res.json({ data: (settings?.printProducts as any[]) || [] });
    } catch (error) { res.status(500).json({ error: 'Failed to fetch print products' }); }
});

// PUT /api/products/print-products
router.put('/print-products', async (req: Request, res: Response) => {
    try {
        await prisma.tenantSettings.upsert({
            where: { tenantId: req.tenantId! },
            create: { tenantId: req.tenantId!, printProducts: req.body },
            update: { printProducts: req.body },
        });
        res.json({ data: req.body });
    } catch (error) { res.status(500).json({ error: 'Failed to update print products' }); }
});

export default router;
