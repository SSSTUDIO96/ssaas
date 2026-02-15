import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /api/customers
router.get('/', async (req: Request, res: Response) => {
    try {
        const customers = await prisma.customer.findMany({
            where: { tenantId: req.tenantId! },
            orderBy: { createdAt: 'desc' },
        });
        res.json({ data: customers });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch customers' });
    }
});

// GET /api/customers/:id
router.get('/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        const customer = await prisma.customer.findFirst({ where: { id, tenantId: req.tenantId! } });
        if (!customer) { res.status(404).json({ error: 'Customer not found' }); return; }
        res.json(customer);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch customer' });
    }
});

// POST /api/customers
router.post('/', async (req: Request, res: Response) => {
    try {
        const data = req.body;
        const customer = await prisma.customer.create({
            data: {
                id: data.id || `cust-${Date.now()}`,
                tenantId: req.tenantId!,
                name: data.name,
                phone: data.phone,
                address: data.address,
                source: data.source,
                sourceDetail: data.sourceDetail,
                email: data.email,
                facebookUrl: data.facebookUrl,
                totalSpent: data.totalSpent || 0,
                contractCount: data.contractCount || 0,
                rank: data.rank,
                status: data.status,
                leadStatus: data.leadStatus,
                notes: data.notes,
                assignedStaffId: data.assignedStaffId,
                data: data.data || {},
            },
        });
        res.status(201).json(customer);
    } catch (error) {
        console.error('Create customer error:', error);
        res.status(500).json({ error: 'Failed to create customer' });
    }
});

// PUT /api/customers/:id
router.put('/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        const data = req.body;
        await prisma.customer.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: {
                name: data.name,
                phone: data.phone,
                address: data.address,
                source: data.source,
                sourceDetail: data.sourceDetail,
                email: data.email,
                facebookUrl: data.facebookUrl,
                totalSpent: data.totalSpent,
                contractCount: data.contractCount,
                rank: data.rank,
                status: data.status,
                lastInteractionDate: data.lastInteractionDate,
                leadStatus: data.leadStatus,
                notes: data.notes,
                assignedStaffId: data.assignedStaffId,
                data: data.data,
            },
        });
        const updated = await prisma.customer.findFirst({ where: { id, tenantId: req.tenantId! } });
        res.json(updated);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update customer' });
    }
});

export default router;
