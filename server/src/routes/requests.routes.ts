import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// Helper: generic approval request CRUD
const createRequestCRUD = (type: string, basePath: string, prefix: string) => {
    // GET all
    router.get(`/${basePath}`, async (req: Request, res: Response) => {
        try {
            const items = await prisma.approvalRequest.findMany({
                where: { tenantId: req.tenantId!, type },
            });
            res.json({ data: items });
        } catch (error) { res.status(500).json({ error: `Failed to fetch ${basePath}` }); }
    });

    // POST create
    router.post(`/${basePath}`, async (req: Request, res: Response) => {
        try {
            const item = await prisma.approvalRequest.create({
                data: {
                    id: req.body.id || `${prefix}-${Date.now()}`,
                    tenantId: req.tenantId!,
                    type,
                    data: { ...req.body, status: 'pending', createdAt: new Date().toISOString() },
                },
            });
            res.status(201).json(item);
        } catch (error) { res.status(500).json({ error: `Failed to create ${basePath}` }); }
    });

    // Shared approve handler
    const approveHandler = async (req: Request, res: Response) => {
        try {
            const id = req.params.id as string;
            const item = await prisma.approvalRequest.findFirst({
                where: { id, tenantId: req.tenantId!, type },
            });
            if (!item) { res.status(404).json({ error: 'Not found' }); return; }
            const data = item.data as any;
            data.status = 'approved';
            data.approverId = req.body.approverId;
            data.approvedAt = new Date().toISOString();
            if (req.body.minutes !== undefined) data.approvedMinutes = req.body.minutes;
            await prisma.approvalRequest.updateMany({
                where: { id, tenantId: req.tenantId! },
                data: { data },
            });
            res.json({ ...item, data });
        } catch (error) { res.status(500).json({ error: 'Failed to approve' }); }
    };

    // Shared reject handler
    const rejectHandler = async (req: Request, res: Response) => {
        try {
            const id = req.params.id as string;
            const item = await prisma.approvalRequest.findFirst({
                where: { id, tenantId: req.tenantId!, type },
            });
            if (!item) { res.status(404).json({ error: 'Not found' }); return; }
            const data = item.data as any;
            data.status = 'rejected';
            data.approverId = req.body.approverId;
            data.rejectionReason = req.body.reason;
            data.rejectedAt = new Date().toISOString();
            await prisma.approvalRequest.updateMany({
                where: { id, tenantId: req.tenantId! },
                data: { data },
            });
            res.json({ ...item, data });
        } catch (error) { res.status(500).json({ error: 'Failed to reject' }); }
    };

    // Register both POST and PUT for approve/reject (frontend uses both)
    router.post(`/${basePath}/:id/approve`, approveHandler);
    router.put(`/${basePath}/:id/approve`, approveHandler);
    router.post(`/${basePath}/:id/reject`, rejectHandler);
    router.put(`/${basePath}/:id/reject`, rejectHandler);
};

// Register request types matching frontend API
createRequestCRUD('leave', 'leave-requests', 'lr');
createRequestCRUD('ot', 'ot-requests', 'ot');
createRequestCRUD('late_early', 'late-early-requests', 'le');

export default router;
