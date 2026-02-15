import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// ==================== SUPPLIERS ====================
// IMPORTANT: These must come BEFORE /:id to avoid being caught by the param route

router.get('/suppliers', async (req: Request, res: Response) => {
    try {
        const items = await prisma.supplier.findMany({ where: { tenantId: req.tenantId! } });
        res.json({ data: items });
    } catch (error) { res.status(500).json({ error: 'Failed to fetch suppliers' }); }
});

router.post('/suppliers', async (req: Request, res: Response) => {
    try {
        const item = await prisma.supplier.create({
            data: { id: req.body.id || `sup-${Date.now()}`, tenantId: req.tenantId!, data: req.body },
        });
        res.status(201).json(item);
    } catch (error) { res.status(500).json({ error: 'Failed to create supplier' }); }
});

router.put('/suppliers/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.supplier.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: { data: req.body },
        });
        const updated = await prisma.supplier.findFirst({ where: { id, tenantId: req.tenantId! } });
        res.json(updated);
    } catch (error) { res.status(500).json({ error: 'Failed to update supplier' }); }
});

router.delete('/suppliers/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.supplier.deleteMany({ where: { id, tenantId: req.tenantId! } });
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'Failed to delete supplier' }); }
});

// ==================== PURCHASE ORDERS ====================

router.get('/purchase-orders', async (req: Request, res: Response) => {
    try {
        const items = await prisma.purchaseOrder.findMany({ where: { tenantId: req.tenantId! } });
        res.json({ data: items });
    } catch (error) { res.status(500).json({ error: 'Failed to fetch purchase orders' }); }
});

router.post('/purchase-orders', async (req: Request, res: Response) => {
    try {
        const item = await prisma.purchaseOrder.create({
            data: { id: req.body.id || `po-${Date.now()}`, tenantId: req.tenantId!, data: req.body },
        });
        res.status(201).json(item);
    } catch (error) { res.status(500).json({ error: 'Failed to create purchase order' }); }
});

router.put('/purchase-orders/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.purchaseOrder.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: { data: req.body },
        });
        const updated = await prisma.purchaseOrder.findFirst({ where: { id, tenantId: req.tenantId! } });
        res.json(updated);
    } catch (error) { res.status(500).json({ error: 'Failed to update purchase order' }); }
});

router.delete('/purchase-orders/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.purchaseOrder.deleteMany({ where: { id, tenantId: req.tenantId! } });
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'Failed to delete purchase order' }); }
});

router.post('/purchase-orders/:id/approve', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        const po = await prisma.purchaseOrder.findFirst({ where: { id, tenantId: req.tenantId! } });
        if (!po) { res.status(404).json({ error: 'Not found' }); return; }
        const data = po.data as any;
        data.status = 'Approved';
        data.approverId = req.body.approverId;
        data.approvedAt = new Date().toISOString();
        await prisma.purchaseOrder.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: { data },
        });
        res.json({ ...po, data });
    } catch (error) { res.status(500).json({ error: 'Failed to approve' }); }
});

router.post('/purchase-orders/:id/reject', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        const po = await prisma.purchaseOrder.findFirst({ where: { id, tenantId: req.tenantId! } });
        if (!po) { res.status(404).json({ error: 'Not found' }); return; }
        const data = po.data as any;
        data.status = 'Rejected';
        data.approverId = req.body.approverId;
        data.rejectionReason = req.body.reason;
        await prisma.purchaseOrder.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: { data },
        });
        res.json({ ...po, data });
    } catch (error) { res.status(500).json({ error: 'Failed to reject' }); }
});

// ==================== PROCESSING ITEMS ====================

router.get('/processing', async (req: Request, res: Response) => {
    try {
        const items = await prisma.processingItem.findMany({ where: { tenantId: req.tenantId! } });
        res.json({ data: items });
    } catch (error) { res.status(500).json({ error: 'Failed to fetch processing items' }); }
});

router.post('/processing', async (req: Request, res: Response) => {
    try {
        const item = await prisma.processingItem.create({
            data: { id: req.body.id || `proc-${Date.now()}`, tenantId: req.tenantId!, data: req.body },
        });
        res.status(201).json(item);
    } catch (error) { res.status(500).json({ error: 'Failed to create processing item' }); }
});

router.put('/processing/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.processingItem.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: { data: req.body },
        });
        const updated = await prisma.processingItem.findFirst({ where: { id, tenantId: req.tenantId! } });
        res.json(updated);
    } catch (error) { res.status(500).json({ error: 'Failed to update processing item' }); }
});

router.delete('/processing/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.processingItem.deleteMany({ where: { id, tenantId: req.tenantId! } });
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'Failed to delete processing item' }); }
});

router.put('/processing/:id/complete', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        const item = await prisma.processingItem.findFirst({ where: { id, tenantId: req.tenantId! } });
        if (!item) { res.status(404).json({ error: 'Not found' }); return; }
        const data = item.data as any;
        data.result = req.body.result;
        data.completedAt = new Date().toISOString();
        if (req.body.details) data.resultDetails = req.body.details;
        await prisma.processingItem.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: { data },
        });
        res.json({ ...item, data });
    } catch (error) { res.status(500).json({ error: 'Failed to complete processing' }); }
});

// ==================== INVENTORY ITEMS ====================
// These generic CRUD routes come LAST because /:id would match 'suppliers', 'purchase-orders', etc.

router.get('/', async (req: Request, res: Response) => {
    try {
        const items = await prisma.inventoryItem.findMany({ where: { tenantId: req.tenantId! } });
        res.json({ data: items });
    } catch (error) { res.status(500).json({ error: 'Failed to fetch inventory' }); }
});

router.get('/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        const item = await prisma.inventoryItem.findFirst({ where: { id, tenantId: req.tenantId! } });
        if (!item) { res.status(404).json({ error: 'Not found' }); return; }
        res.json(item);
    } catch (error) { res.status(500).json({ error: 'Failed to fetch item' }); }
});

router.post('/', async (req: Request, res: Response) => {
    try {
        const item = await prisma.inventoryItem.create({
            data: { id: req.body.id || `inv-${Date.now()}`, tenantId: req.tenantId!, data: req.body },
        });
        res.status(201).json(item);
    } catch (error) { res.status(500).json({ error: 'Failed to create item' }); }
});

router.put('/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.inventoryItem.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: { data: req.body },
        });
        const updated = await prisma.inventoryItem.findFirst({ where: { id, tenantId: req.tenantId! } });
        res.json(updated);
    } catch (error) { res.status(500).json({ error: 'Failed to update item' }); }
});

router.delete('/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.inventoryItem.deleteMany({ where: { id, tenantId: req.tenantId! } });
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'Failed to delete item' }); }
});

export default router;
