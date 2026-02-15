import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import bcrypt from 'bcryptjs';
import { authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /api/staff
router.get('/', async (req: Request, res: Response) => {
    try {
        const staff = await prisma.staff.findMany({
            where: { tenantId: req.tenantId! },
            orderBy: { id: 'asc' },
        });
        res.json({ data: staff });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch staff' });
    }
});

// GET /api/staff/:id
router.get('/:id', async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id as string);
        const staff = await prisma.staff.findFirst({
            where: { id, tenantId: req.tenantId! },
        });
        if (!staff) { res.status(404).json({ error: 'Staff not found' }); return; }
        res.json(staff);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch staff' });
    }
});

// POST /api/staff
router.post('/', async (req: Request, res: Response) => {
    try {
        const data = req.body;
        if (data.account?.password) {
            data.account.passwordHash = await bcrypt.hash(data.account.password, 10);
            delete data.account.password;
        }
        const staff = await prisma.staff.create({
            data: {
                tenantId: req.tenantId!,
                name: data.name,
                title: data.title,
                team: data.team,
                secondaryTeams: data.secondaryTeams || [],
                avatarUrl: data.avatarUrl,
                phone: data.phone,
                email: data.email,
                dob: data.dob,
                startDate: data.startDate,
                identityCard: data.identityCard,
                address: data.address,
                relativePhone: data.relativePhone,
                salary: data.salary || { base: 0, allowance: 0 },
                account: data.account,
                bankAccount: data.bankAccount,
                rankId: data.rankId,
            },
        });
        res.status(201).json(staff);
    } catch (error) {
        console.error('Create staff error:', error);
        res.status(500).json({ error: 'Failed to create staff' });
    }
});

// PUT /api/staff/:id
router.put('/:id', async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id as string);
        const data = req.body;
        if (data.account?.password && !data.account?.passwordHash) {
            data.account.passwordHash = await bcrypt.hash(data.account.password, 10);
            delete data.account.password;
        }
        await prisma.staff.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: {
                name: data.name,
                title: data.title,
                team: data.team,
                secondaryTeams: data.secondaryTeams,
                avatarUrl: data.avatarUrl,
                phone: data.phone,
                email: data.email,
                dob: data.dob,
                startDate: data.startDate,
                endDate: data.endDate,
                identityCard: data.identityCard,
                address: data.address,
                relativePhone: data.relativePhone,
                salary: data.salary,
                allowanceHistory: data.allowanceHistory,
                account: data.account,
                bankAccount: data.bankAccount,
                finalStats: data.finalStats,
                rankId: data.rankId,
            },
        });
        const updated = await prisma.staff.findFirst({
            where: { id, tenantId: req.tenantId! },
        });
        res.json(updated);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update staff' });
    }
});

// DELETE /api/staff/:id (archive)
router.delete('/:id', async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id as string);
        await prisma.staff.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: { isArchived: true, endDate: new Date().toISOString() },
        });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to archive staff' });
    }
});

// POST /api/staff/:id/restore
router.post('/:id/restore', async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id as string);
        await prisma.staff.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: { isArchived: false, endDate: null },
        });
        const staff = await prisma.staff.findFirst({
            where: { id, tenantId: req.tenantId! },
        });
        res.json(staff);
    } catch (error) {
        res.status(500).json({ error: 'Failed to restore staff' });
    }
});

// POST /api/staff/:id/reset-password
router.post('/:id/reset-password', async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id as string);
        const { newPassword } = req.body;
        const passwordHash = await bcrypt.hash(newPassword, 10);
        const staff = await prisma.staff.findFirst({
            where: { id, tenantId: req.tenantId! },
        });
        if (!staff) { res.status(404).json({ error: 'Staff not found' }); return; }
        const account = (staff.account as any) || {};
        await prisma.staff.updateMany({
            where: { id: staff.id, tenantId: req.tenantId! },
            data: { account: { ...account, passwordHash, password: undefined } },
        });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to reset password' });
    }
});

export default router;
