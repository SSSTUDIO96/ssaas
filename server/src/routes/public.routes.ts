/**
 * Public API Routes — No authentication required
 * These endpoints serve read-only data for customer-facing pages
 * (homepage, service landing pages, costume gallery, etc.)
 */
import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';

const router = Router();

/**
 * Helper: Get the first active tenant's ID
 * For single-tenant deployments, this returns the only tenant
 */
async function getDefaultTenantId(): Promise<string | null> {
    const tenant = await prisma.tenant.findFirst({
        where: { status: 'Active' },
        select: { id: true },
    });
    return tenant?.id || null;
}

// GET /api/public/settings — Studio info, combo packages, customer view config
router.get('/settings', async (_req: Request, res: Response) => {
    try {
        const tenantId = await getDefaultTenantId();
        if (!tenantId) { res.json({}); return; }

        const settings = await prisma.tenantSettings.findUnique({ where: { tenantId } });
        if (!settings) { res.json({}); return; }

        // Only expose customer-safe fields (no sensitive API keys, salary rules, etc.)
        res.json({
            studioInfo: settings.studioInfo,
            comboPackages: settings.comboPackages,
            singleServices: settings.singleServices,
            printProducts: settings.printProducts,
            customerViewConfig: settings.customerViewConfig,
            serviceCategories: settings.serviceCategories,
            surchargeRates: settings.surchargeRates,
            teams: settings.teams,
        });
    } catch (error) {
        console.error('[Public] Failed to fetch settings:', error);
        res.status(500).json({ error: 'Failed to fetch public settings' });
    }
});

// GET /api/public/inventory — All inventory items (costumes)
router.get('/inventory', async (_req: Request, res: Response) => {
    try {
        const tenantId = await getDefaultTenantId();
        if (!tenantId) { res.json({ data: [] }); return; }

        const items = await prisma.inventoryItem.findMany({ where: { tenantId } });
        res.json({ data: items });
    } catch (error) {
        console.error('[Public] Failed to fetch inventory:', error);
        res.status(500).json({ error: 'Failed to fetch public inventory' });
    }
});

// GET /api/public/inventory/:id — Single inventory item by ID (fast lookup for QR pages)
router.get('/inventory/:id', async (req: Request, res: Response) => {
    try {
        const tenantId = await getDefaultTenantId();
        if (!tenantId) { res.json(null); return; }

        const id = req.params.id as string;

        // 1. Try exact item ID match
        let item = await prisma.inventoryItem.findFirst({ where: { id, tenantId } });
        if (item) { res.json(item); return; }

        // 2. Search in JSON data for variant/piece IDs
        // Fetch all items and search in their JSON data
        const allItems = await prisma.inventoryItem.findMany({ where: { tenantId } });
        for (const inv of allItems) {
            const data = inv.data as any;
            if (data?.variants) {
                for (const v of data.variants) {
                    if (v.id === id) { res.json(inv); return; }
                    if (v.pieces) {
                        for (const p of v.pieces) {
                            if (p.id === id) { res.json(inv); return; }
                        }
                    }
                }
            }
        }

        res.json(null);
    } catch (error) {
        console.error('[Public] Failed to fetch inventory item:', error);
        res.status(500).json({ error: 'Failed to fetch inventory item' });
    }
});

// GET /api/public/gallery/albums — All gallery albums (concepts)
router.get('/gallery/albums', async (_req: Request, res: Response) => {
    try {
        const tenantId = await getDefaultTenantId();
        if (!tenantId) { res.json({ data: [] }); return; }

        const albums = await prisma.galleryAlbum.findMany({ where: { tenantId } });
        res.json({ data: albums });
    } catch (error) {
        console.error('[Public] Failed to fetch gallery albums:', error);
        res.status(500).json({ error: 'Failed to fetch public gallery' });
    }
});

// GET /api/public/concepts — All concept shoots
router.get('/concepts', async (_req: Request, res: Response) => {
    try {
        const tenantId = await getDefaultTenantId();
        if (!tenantId) { res.json({ data: [] }); return; }

        const concepts = await prisma.conceptShoot.findMany({ where: { tenantId } });
        res.json({ data: concepts });
    } catch (error) {
        console.error('[Public] Failed to fetch concepts:', error);
        res.status(500).json({ error: 'Failed to fetch public concepts' });
    }
});

// GET /api/public/staff — Staff list (for EKIP display)
router.get('/staff', async (_req: Request, res: Response) => {
    try {
        const tenantId = await getDefaultTenantId();
        if (!tenantId) { res.json({ data: [] }); return; }

        const staff = await prisma.staff.findMany({
            where: { tenantId, isArchived: false },
            select: {
                name: true,
                title: true,
                team: true,
                avatarUrl: true,
                // Exclude sensitive fields: phone, email, salary, account, etc.
            },
        });
        res.json({ data: staff });
    } catch (error) {
        console.error('[Public] Failed to fetch staff:', error);
        res.status(500).json({ error: 'Failed to fetch public staff' });
    }
});

export default router;
