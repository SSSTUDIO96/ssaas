import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../lib/prisma';
import { signToken } from '../utils/jwt';
import { authMiddleware } from '../middleware/auth';

const router = Router();

/**
 * POST /api/auth/login
 * Login with username + password, returns JWT token
 */
router.post('/login', async (req: Request, res: Response) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            res.status(400).json({ error: 'Username and password required' });
            return;
        }

        // Find staff with matching account username across all tenants
        const allStaff = await prisma.staff.findMany({
            where: { isArchived: false },
            include: { tenant: true },
        });

        // Find matching staff by account.username
        const matchingStaff = allStaff.find((s: any) => {
            const account = s.account as any;
            return account?.username === username;
        });

        if (!matchingStaff) {
            res.status(401).json({ error: 'Invalid credentials' });
            return;
        }

        // Verify password
        const account = matchingStaff.account as any;
        const isValidPassword = account.passwordHash
            ? await bcrypt.compare(password, account.passwordHash)
            : account.password === password; // Legacy plain-text support

        if (!isValidPassword) {
            res.status(401).json({ error: 'Invalid credentials' });
            return;
        }

        // Check tenant status
        if (matchingStaff.tenant.status !== 'Active') {
            res.status(403).json({ error: 'Tenant account is not active' });
            return;
        }

        // Generate JWT
        const token = signToken({
            staffId: matchingStaff.id,
            tenantId: matchingStaff.tenantId,
            subdomain: matchingStaff.tenant.subdomain,
            title: matchingStaff.title || '',
            team: matchingStaff.team || '',
        });

        // Return staff data (without password)
        const { account: _acc, ...staffData } = matchingStaff;
        res.json({
            token,
            user: staffData,
            tenant: {
                id: matchingStaff.tenant.id,
                subdomain: matchingStaff.tenant.subdomain,
                name: matchingStaff.tenant.name,
                features: matchingStaff.tenant.features,
            },
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

/**
 * POST /api/auth/register
 * Register a new tenant + admin staff
 */
router.post('/register', async (req: Request, res: Response) => {
    try {
        const { name, phone, password, email, subdomain } = req.body;

        if (!name || !password) {
            res.status(400).json({ error: 'Name and password are required' });
            return;
        }

        const tenantSubdomain = subdomain || name.toLowerCase().replace(/\s+/g, '-');

        // Check if subdomain already exists
        const existing = await prisma.tenant.findUnique({ where: { subdomain: tenantSubdomain } });
        if (existing) {
            res.status(409).json({ error: 'Subdomain already taken' });
            return;
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Create tenant + admin staff in a transaction
        const result = await prisma.$transaction(async (tx) => {
            const tenant = await tx.tenant.create({
                data: {
                    subdomain: tenantSubdomain,
                    name,
                    buyerName: name,
                    phone: phone || '',
                    email: email || '',
                    packageTier: 'Basic',
                    features: ['contracts', 'personnel', 'inventory', 'financial', 'settings', 'gallery'],
                    services: [],
                    status: 'Active',
                    paymentStatus: 'Pending',
                    expiryDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days trial
                    adminUsername: 'admin',
                    adminPasswordHash: passwordHash,
                },
            });

            // Create default settings
            await tx.tenantSettings.create({
                data: { tenantId: tenant.id },
            });

            // Create admin staff
            const adminStaff = await tx.staff.create({
                data: {
                    tenantId: tenant.id,
                    name,
                    title: 'Giám Đốc',
                    team: 'Sale',
                    phone: phone || '',
                    email: email || '',
                    account: { username: 'admin', passwordHash },
                },
            });

            return { tenant, adminStaff };
        });

        // Generate token
        const token = signToken({
            staffId: result.adminStaff.id,
            tenantId: result.tenant.id,
            subdomain: result.tenant.subdomain,
            title: 'Giám Đốc',
            team: 'Sale',
        });

        res.status(201).json({
            token,
            user: result.adminStaff,
            tenant: result.tenant,
        });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});

/**
 * GET /api/auth/profile
 */
router.get('/profile', authMiddleware, async (req: Request, res: Response) => {
    try {
        const staff = await prisma.staff.findUnique({
            where: { id: req.user!.staffId },
        });
        if (!staff) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        res.json(staff);
    } catch (error) {
        res.status(500).json({ error: 'Failed to get profile' });
    }
});

/**
 * POST /api/auth/change-password
 */
router.post('/change-password', authMiddleware, async (req: Request, res: Response) => {
    try {
        const { oldPassword, newPassword } = req.body;
        const staff = await prisma.staff.findUnique({ where: { id: req.user!.staffId } });
        if (!staff) { res.status(404).json({ error: 'User not found' }); return; }

        const account = staff.account as any;
        const isValid = account?.passwordHash
            ? await bcrypt.compare(oldPassword, account.passwordHash)
            : account?.password === oldPassword;

        if (!isValid) {
            res.status(400).json({ error: 'Old password is incorrect' });
            return;
        }

        const newHash = await bcrypt.hash(newPassword, 10);
        await prisma.staff.update({
            where: { id: staff.id },
            data: { account: { ...account, passwordHash: newHash, password: undefined } },
        });

        res.json({ success: true, message: 'Password changed' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to change password' });
    }
});

export default router;
