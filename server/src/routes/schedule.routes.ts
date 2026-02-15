import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// ==================== SCHEDULE EVENTS ====================

router.get('/events', async (req: Request, res: Response) => {
    try {
        const events = await prisma.scheduleEvent.findMany({ where: { tenantId: req.tenantId! } });
        const { startDate, endDate } = req.query;
        let filtered = events;
        if (startDate || endDate) {
            filtered = events.filter((e) => {
                const data = e.data as any;
                const eventDate = data.date || data.startDate;
                if (!eventDate) return true;
                if (startDate && eventDate < (startDate as string)) return false;
                if (endDate && eventDate > (endDate as string)) return false;
                return true;
            });
        }
        res.json({ data: filtered });
    } catch (error) { res.status(500).json({ error: 'Failed to fetch events' }); }
});

router.post('/events', async (req: Request, res: Response) => {
    try {
        const event = await prisma.scheduleEvent.create({
            data: { id: req.body.id || `evt-${Date.now()}`, tenantId: req.tenantId!, data: req.body },
        });
        res.status(201).json(event);
    } catch (error) { res.status(500).json({ error: 'Failed to create event' }); }
});

router.put('/events/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.scheduleEvent.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: { data: req.body },
        });
        const updated = await prisma.scheduleEvent.findFirst({ where: { id, tenantId: req.tenantId! } });
        res.json(updated);
    } catch (error) { res.status(500).json({ error: 'Failed to update event' }); }
});

router.delete('/events/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.scheduleEvent.deleteMany({ where: { id, tenantId: req.tenantId! } });
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'Failed to delete event' }); }
});

// ==================== CONCEPT SHOOTS ====================

router.get('/concept-shoots', async (req: Request, res: Response) => {
    try {
        const shoots = await prisma.conceptShoot.findMany({ where: { tenantId: req.tenantId! } });
        res.json({ data: shoots });
    } catch (error) { res.status(500).json({ error: 'Failed to fetch concept shoots' }); }
});

router.post('/concept-shoots', async (req: Request, res: Response) => {
    try {
        const shoot = await prisma.conceptShoot.create({
            data: { id: req.body.id || `cs-${Date.now()}`, tenantId: req.tenantId!, data: req.body },
        });
        res.status(201).json(shoot);
    } catch (error) { res.status(500).json({ error: 'Failed to create concept shoot' }); }
});

router.put('/concept-shoots/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.conceptShoot.updateMany({
            where: { id, tenantId: req.tenantId! },
            data: { data: req.body },
        });
        const updated = await prisma.conceptShoot.findFirst({ where: { id, tenantId: req.tenantId! } });
        res.json(updated);
    } catch (error) { res.status(500).json({ error: 'Failed to update concept shoot' }); }
});

router.delete('/concept-shoots/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.conceptShoot.deleteMany({ where: { id, tenantId: req.tenantId! } });
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'Failed to delete concept shoot' }); }
});

export default router;
