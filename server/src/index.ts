import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import morgan from 'morgan';

// Routes
import authRoutes from './routes/auth.routes';
import staffRoutes from './routes/staff.routes';
import contractRoutes from './routes/contracts.routes';
import customerRoutes from './routes/customers.routes';
import inventoryRoutes from './routes/inventory.routes';
import financialRoutes from './routes/financial.routes';
import settingsRoutes from './routes/settings.routes';
import productsRoutes from './routes/products.routes';
import requestsRoutes from './routes/requests.routes';
import scheduleRoutes from './routes/schedule.routes';
import galleryRoutes from './routes/gallery.routes';
import adminRoutes from './routes/admin.routes';
import publicRoutes from './routes/public.routes';
import driveRoutes from './routes/drive.routes';
import { errorHandler } from './middleware/errorHandler';
import { seedDefaultAdmin } from './seed';

const app = express();
const PORT = process.env.PORT || 3001;

// ==================== MIDDLEWARE ====================

// CORS - Allow multiple origins (dev + production)
const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:5173',
    'https://ssapp.vercel.app',
    'https://ssstudiowedding.vn',
    'https://www.ssstudiowedding.vn',
    process.env.CORS_ORIGIN,
].filter(Boolean) as string[];

app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, curl, etc.)
        if (!origin) return callback(null, true);
        // Allow all Vercel deployments (preview, branch, production)
        if (origin.endsWith('.vercel.app') || origin.endsWith('.ssstudiowedding.vn') || origin === 'https://ssstudiowedding.vn') {
            return callback(null, true);
        }
        if (allowedOrigins.some(allowed => origin.startsWith(allowed))) {
            return callback(null, true);
        }
        console.warn(`CORS blocked origin: ${origin}`);
        callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
}));

// Body parsing
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Logging
if (process.env.NODE_ENV !== 'production') {
    app.use(morgan('dev'));
}

// ==================== ROUTES ====================

// Public routes (no auth required) — must be before authenticated routes
app.use('/api/public', publicRoutes);

app.use('/api/auth', authRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/contracts', contractRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/financial', financialRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/requests', requestsRoutes);
app.use('/api/schedule', scheduleRoutes);
app.use('/api/gallery', galleryRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/drive', driveRoutes);

// Health check
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ==================== ERROR HANDLING ====================

app.use(errorHandler);

// ==================== DATABASE SETUP & START SERVER ====================

import { execSync } from 'child_process';

async function startServer() {
    // Step 1: Push database schema
    try {
        const dbUrl = process.env.DATABASE_URL;
        if (dbUrl) {
            console.log('📦 Running prisma db push...');
            execSync(`npx prisma db push --skip-generate --accept-data-loss`, {
                stdio: 'inherit',
                env: { ...process.env, DATABASE_URL: dbUrl },
            });
            console.log('✅ Database schema synced!');
        } else {
            console.log('⚠️ DATABASE_URL not set, skipping prisma db push');
        }
    } catch (error) {
        console.error('⚠️ prisma db push failed, continuing...');
    }

    // Step 2: Start server
    app.listen(PORT, async () => {
        console.log(`🚀 Studio Pro API running on http://localhost:${PORT}`);
        console.log(`📋 Environment: ${process.env.NODE_ENV || 'development'}`);

        // Step 3: Auto-seed default admin on first startup
        await seedDefaultAdmin();
    });
}

startServer();

export default app;
