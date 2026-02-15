import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /api/settings
router.get('/', async (req: Request, res: Response) => {
    try {
        let settings = await prisma.tenantSettings.findUnique({ where: { tenantId: req.tenantId! } });
        if (!settings) {
            // Auto-create default settings for tenant
            settings = await prisma.tenantSettings.create({ data: { tenantId: req.tenantId! } });
        }
        res.json(settings);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch settings' });
    }
});

// PUT /api/settings
router.put('/', async (req: Request, res: Response) => {
    try {
        const data = req.body;
        const settings = await prisma.tenantSettings.upsert({
            where: { tenantId: req.tenantId! },
            create: {
                tenantId: req.tenantId!,
                studioInfo: data.studioInfo,
                googleDriveInfo: data.googleDriveInfo,
                surchargeRates: data.surchargeRates,
                comboPackages: data.comboPackages,
                singleServices: data.singleServices,
                printProducts: data.printProducts,
                salaryRules: data.salaryRules,
                contractConfig: data.contractConfig,
                automationRules: data.automationRules,
                customerViewConfig: data.customerViewConfig,
                teams: data.teams,
                personnelPolicy: data.personnelPolicy,
                serviceCategories: data.serviceCategories,
            },
            update: {
                ...(data.studioInfo !== undefined && { studioInfo: data.studioInfo }),
                ...(data.googleDriveInfo !== undefined && { googleDriveInfo: data.googleDriveInfo }),
                ...(data.surchargeRates !== undefined && { surchargeRates: data.surchargeRates }),
                ...(data.comboPackages !== undefined && { comboPackages: data.comboPackages }),
                ...(data.singleServices !== undefined && { singleServices: data.singleServices }),
                ...(data.printProducts !== undefined && { printProducts: data.printProducts }),
                ...(data.salaryRules !== undefined && { salaryRules: data.salaryRules }),
                ...(data.contractConfig !== undefined && { contractConfig: data.contractConfig }),
                ...(data.automationRules !== undefined && { automationRules: data.automationRules }),
                ...(data.customerViewConfig !== undefined && { customerViewConfig: data.customerViewConfig }),
                ...(data.teams !== undefined && { teams: data.teams }),
                ...(data.personnelPolicy !== undefined && { personnelPolicy: data.personnelPolicy }),
                ...(data.serviceCategories !== undefined && { serviceCategories: data.serviceCategories }),
            },
        });
        res.json(settings);
    } catch (error) {
        console.error('Update settings error:', error);
        res.status(500).json({ error: 'Failed to update settings' });
    }
});

// GET /api/settings/api-config
router.get('/api-config', async (req: Request, res: Response) => {
    try {
        const tenant = await prisma.tenant.findUnique({ where: { id: req.tenantId! } });
        res.json({
            tenantId: req.tenantId,
            subdomain: tenant?.subdomain,
            features: tenant?.features || [],
            services: tenant?.services || [],
            packageTier: tenant?.packageTier || 'Basic',
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch API config' });
    }
});

export default router;
