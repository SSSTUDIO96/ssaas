import { Request, Response, NextFunction } from 'express';

/**
 * Global error handler middleware
 */
export const errorHandler = (err: any, _req: Request, res: Response, _next: NextFunction): void => {
    console.error('❌ Error:', err.message || err);

    // Prisma error handling
    if (err.code === 'P2002') {
        res.status(409).json({ error: 'Conflict', message: 'A record with this value already exists' });
        return;
    }
    if (err.code === 'P2025') {
        res.status(404).json({ error: 'Not Found', message: 'Record not found' });
        return;
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        res.status(401).json({ error: 'Unauthorized', message: 'Invalid token' });
        return;
    }
    if (err.name === 'TokenExpiredError') {
        res.status(401).json({ error: 'Unauthorized', message: 'Token expired' });
        return;
    }

    // Default error
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        error: err.name || 'Internal Server Error',
        message: process.env.NODE_ENV === 'production' ? 'An error occurred' : err.message,
    });
};
