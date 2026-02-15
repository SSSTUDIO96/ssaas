import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// Helper for generic CRUD on JSONB models
const createGenericCRUD = (
    modelName: string,
    basePath: string,
    prefix: string
) => {
    const getModel = () => (prisma as any)[modelName];

    // GET all
    router.get(`/${basePath}`, async (req: Request, res: Response) => {
        try {
            const items = await getModel().findMany({ where: { tenantId: req.tenantId! } });
            res.json({ data: items });
        } catch (error) { res.status(500).json({ error: `Failed to fetch ${basePath}` }); }
    });

    // POST create
    router.post(`/${basePath}`, async (req: Request, res: Response) => {
        try {
            const item = await getModel().create({
                data: { id: req.body.id || `${prefix}-${Date.now()}`, tenantId: req.tenantId!, data: req.body },
            });
            res.status(201).json(item);
        } catch (error) { res.status(500).json({ error: `Failed to create ${basePath}` }); }
    });

    // PUT update
    router.put(`/${basePath}/:id`, async (req: Request, res: Response) => {
        try {
            const id = req.params.id as string;
            await getModel().updateMany({
                where: { id, tenantId: req.tenantId! },
                data: { data: req.body },
            });
            const updated = await getModel().findFirst({
                where: { id, tenantId: req.tenantId! },
            });
            res.json(updated);
        } catch (error) { res.status(500).json({ error: `Failed to update ${basePath}` }); }
    });

    // DELETE
    router.delete(`/${basePath}/:id`, async (req: Request, res: Response) => {
        try {
            const id = req.params.id as string;
            await getModel().deleteMany({ where: { id, tenantId: req.tenantId! } });
            res.json({ success: true });
        } catch (error) { res.status(500).json({ error: `Failed to delete ${basePath}` }); }
    });
};

// Register all financial sub-routes
createGenericCRUD('expense', 'expenses', 'exp');
createGenericCRUD('fixedPayment', 'fixed-payments', 'fp');
createGenericCRUD('withdrawal', 'withdrawals', 'wd');
createGenericCRUD('printPayment', 'print-payments', 'pp');
createGenericCRUD('balanceAdjustment', 'balance-adjustments', 'ba');
createGenericCRUD('monthlyAdjustment', 'monthly-adjustments', 'ma');
createGenericCRUD('manualBonusPenalty', 'manual-bonus-penalties', 'mbp');

// POST /api/financial/expenses/:id/payments
router.post('/expenses/:id/payments', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        const expense = await prisma.expense.findFirst({
            where: { id, tenantId: req.tenantId! },
        });
        if (!expense) { res.status(404).json({ error: 'Expense not found' }); return; }
        const data = expense.data as any;
        if (!data.paymentHistory) data.paymentHistory = [];
        data.paymentHistory.push({ ...req.body, id: `epay-${Date.now()}`, date: new Date().toISOString() });
        await prisma.expense.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: { data },
        });
        const updated = await prisma.expense.findFirst({ where: { id, tenantId: req.tenantId! } });
        res.json(updated);
    } catch (error) { res.status(500).json({ error: 'Failed to add payment' }); }
});

export default router;
