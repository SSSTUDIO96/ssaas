import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /api/contracts
router.get('/', async (req: Request, res: Response) => {
    try {
        const contracts = await prisma.contract.findMany({
            where: { tenantId: req.tenantId! },
            orderBy: { creationDate: 'desc' },
        });
        res.json({ data: contracts });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch contracts' });
    }
});

// GET /api/contracts/:id
router.get('/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        const contract = await prisma.contract.findFirst({
            where: { id, tenantId: req.tenantId! },
        });
        if (!contract) { res.status(404).json({ error: 'Contract not found' }); return; }
        res.json(contract);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch contract' });
    }
});

// POST /api/contracts
router.post('/', async (req: Request, res: Response) => {
    try {
        const data = req.body;
        const contractId = data.id || `HD-${Date.now()}`;

        console.log('[Contract] Creating:', contractId, 'tenantId:', req.tenantId, 'fields:', Object.keys(data).join(', '));

        // Safely parse numeric fields (frontend might send strings)
        const safeFloat = (v: any) => {
            if (v === null || v === undefined) return null;
            const n = parseFloat(v);
            return isNaN(n) ? null : n;
        };

        const contractData = {
            tenantId: req.tenantId!,
            customerInfo: data.customerInfo || {},
            items: data.items || [],
            totalAmount: safeFloat(data.totalAmount),
            totalDiscount: safeFloat(data.totalDiscount),
            finalAmount: safeFloat(data.finalAmount),
            deposit: safeFloat(data.deposit),
            paymentSchedule: data.paymentSchedule || null,
            paymentHistory: data.paymentHistory || [],
            zaloGroup: data.zaloGroup || null,
            status: data.status || 'Đang thực hiện',
            editHistory: data.editHistory || [],
            cachedConfig: data.cachedConfig || null,
            salarySnapshot: data.salarySnapshot || null,
            creationDate: data.creationDate ? new Date(data.creationDate) : new Date(),
        };

        // Use upsert to handle duplicate IDs gracefully
        const contract = await prisma.contract.upsert({
            where: { id: contractId },
            create: { id: contractId, ...contractData },
            update: contractData,
        });

        console.log('[Contract] Created/Updated:', contractId, 'OK');
        res.status(201).json(contract);
    } catch (error: any) {
        console.error('[Contract] Create error:', error?.message || error);
        console.error('[Contract] Full error:', JSON.stringify(error, null, 2));
        res.status(500).json({
            error: 'Failed to create contract',
            details: error?.message || String(error),
            code: error?.code
        });
    }
});

// PUT /api/contracts/:id
router.put('/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        const data = req.body;
        await prisma.contract.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: {
                customerInfo: data.customerInfo,
                items: data.items,
                totalAmount: data.totalAmount,
                totalDiscount: data.totalDiscount,
                finalAmount: data.finalAmount,
                deposit: data.deposit,
                paymentSchedule: data.paymentSchedule,
                paymentHistory: data.paymentHistory,
                zaloGroup: data.zaloGroup,
                status: data.status,
                editHistory: data.editHistory,
                cachedConfig: data.cachedConfig,
                feedback: data.feedback,
                cancellationInfo: data.cancellationInfo,
                staffWorkStatus: data.staffWorkStatus,
                salarySnapshot: data.salarySnapshot,
            },
        });
        const updated = await prisma.contract.findFirst({ where: { id, tenantId: req.tenantId! } });
        res.json(updated);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update contract' });
    }
});

// DELETE /api/contracts/:id
router.delete('/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.contract.deleteMany({ where: { id, tenantId: req.tenantId! } });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete contract' });
    }
});

// POST /api/contracts/:id/payments
router.post('/:id/payments', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        const contract = await prisma.contract.findFirst({ where: { id, tenantId: req.tenantId! } });
        if (!contract) { res.status(404).json({ error: 'Contract not found' }); return; }
        const history = (contract.paymentHistory as any[]) || [];
        history.push({ ...req.body, id: `pay-${Date.now()}`, createdAt: new Date().toISOString() });
        await prisma.contract.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: { paymentHistory: history },
        });
        const updated = await prisma.contract.findFirst({ where: { id, tenantId: req.tenantId! } });
        res.json(updated);
    } catch (error) {
        res.status(500).json({ error: 'Failed to add payment' });
    }
});

// POST /api/contracts/:id/cancel
router.post('/:id/cancel', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.contract.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: {
                status: 'Đã hủy',
                cancellationInfo: { reason: req.body.reason, cancelledDate: new Date().toISOString() },
            },
        });
        const updated = await prisma.contract.findFirst({ where: { id, tenantId: req.tenantId! } });
        res.json(updated);
    } catch (error) {
        res.status(500).json({ error: 'Failed to cancel contract' });
    }
});

// POST /api/contracts/:id/complete
router.post('/:id/complete', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.contract.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: { status: 'Hoàn thành' },
        });
        const updated = await prisma.contract.findFirst({ where: { id, tenantId: req.tenantId! } });
        res.json(updated);
    } catch (error) {
        res.status(500).json({ error: 'Failed to complete contract' });
    }
});

export default router;
