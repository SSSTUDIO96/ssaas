import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authMiddleware, superAdminMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);
router.use(superAdminMiddleware);

// ==================== TENANTS ====================

// GET /api/admin/tenants
router.get('/tenants', async (_req: Request, res: Response) => {
    try {
        const tenants = await prisma.tenant.findMany({ orderBy: { createdAt: 'desc' } });
        res.json({ data: tenants });
    } catch (error) { res.status(500).json({ error: 'Failed to fetch tenants' }); }
});

// POST /api/admin/tenants
router.post('/tenants', async (req: Request, res: Response) => {
    try {
        const tenant = await prisma.tenant.create({ data: req.body });
        await prisma.tenantSettings.create({ data: { tenantId: tenant.id } });
        res.status(201).json(tenant);
    } catch (error) {
        console.error('Create tenant error:', error);
        res.status(500).json({ error: 'Failed to create tenant' });
    }
});

// PUT /api/admin/tenants/:id
router.put('/tenants/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        const tenant = await prisma.tenant.update({
            where: { id },
            data: req.body,
        });
        res.json(tenant);
    } catch (error) { res.status(500).json({ error: 'Failed to update tenant' }); }
});

// DELETE /api/admin/tenants/:id
router.delete('/tenants/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.tenant.delete({ where: { id } });
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'Failed to delete tenant' }); }
});

// ==================== PACKAGES ====================

// GET /api/admin/packages
router.get('/packages', async (_req: Request, res: Response) => {
    try {
        const packages = [
            {
                id: 'basic', name: 'Basic', price: 0,
                features: ['contracts', 'personnel', 'inventory', 'financial', 'settings', 'gallery'],
                maxStaff: 10, maxContracts: 100,
            },
            {
                id: 'pro', name: 'Pro', price: 500000,
                features: ['contracts', 'personnel', 'inventory', 'financial', 'settings', 'gallery', 'reports', 'automation'],
                maxStaff: 50, maxContracts: 1000,
            },
            {
                id: 'vip', name: 'VIP', price: 1500000,
                features: ['contracts', 'personnel', 'inventory', 'financial', 'settings', 'gallery', 'reports', 'automation', 'api', 'whitelabel'],
                maxStaff: -1, maxContracts: -1,
            },
        ];
        res.json({ data: packages });
    } catch (error) { res.status(500).json({ error: 'Failed to fetch packages' }); }
});

// PUT /api/admin/packages/:id
router.put('/packages/:id', async (req: Request, res: Response) => {
    res.json({ ...req.body, id: req.params.id });
});

export default router;
