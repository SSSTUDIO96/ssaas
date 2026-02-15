import { Request, Response, NextFunction } from 'express';
import { verifyToken, JwtPayload } from '../utils/jwt';

// Extend Express Request type
declare global {
    namespace Express {
        interface Request {
            user?: JwtPayload;
            tenantId?: string;
        }
    }
}

/**
 * JWT Authentication middleware
 * Verifies Bearer token and attaches user info to request
 */
export const authMiddleware = (req: Request, res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Unauthorized', message: 'No token provided' });
        return;
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = verifyToken(token);
        req.user = decoded;
        req.tenantId = decoded.tenantId;
        next();
    } catch (error) {
        res.status(401).json({ error: 'Unauthorized', message: 'Invalid or expired token' });
    }
};

/**
 * Optional auth — doesn't reject, just attaches user if token present
 */
export const optionalAuth = (req: Request, _res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
        try {
            req.user = verifyToken(authHeader.split(' ')[1]);
            req.tenantId = req.user.tenantId;
        } catch { /* ignore invalid tokens */ }
    }
    next();
};

/**
 * Super Admin middleware — checks for super admin password in header
 */
export const superAdminMiddleware = (req: Request, res: Response, next: NextFunction): void => {
    const adminPassword = req.headers['x-admin-password'] as string;
    if (adminPassword !== process.env.SUPER_ADMIN_PASSWORD) {
        // Also allow if user is authenticated with title 'Administrator'
        if (req.user?.title === 'Administrator') {
            next();
            return;
        }
        res.status(403).json({ error: 'Forbidden', message: 'Super admin access required' });
        return;
    }
    next();
};
