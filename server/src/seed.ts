import prisma from './lib/prisma';
import bcrypt from 'bcryptjs';

/**
 * Auto-seed: create default admin if no tenants exist
 * Username: admin | Password: 123456
 */
export async function seedDefaultAdmin() {
    try {
        const tenantCount = await prisma.tenant.count();
        if (tenantCount > 0) {
            console.log('📋 Database already has data, skipping seed.');
            return;
        }

        console.log('🌱 First startup - creating default admin...');

        const passwordHash = await bcrypt.hash('123456', 10);

        const tenant = await prisma.tenant.create({
            data: {
                subdomain: 'studio',
                name: 'Studio',
                buyerName: 'Admin',
                phone: '',
                email: '',
                packageTier: 'Pro',
                features: ['contracts', 'personnel', 'inventory', 'financial', 'settings', 'gallery', 'reports'],
                services: [],
                status: 'Active',
                paymentStatus: 'Paid',
                expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
                adminUsername: 'admin',
                adminPasswordHash: passwordHash,
            },
        });

        await prisma.tenantSettings.create({
            data: {
                tenantId: tenant.id,
                studioInfo: {
                    name: 'Studio',
                    phone: '',
                    address: '',
                    email: '',
                },
                teams: [
                    { id: 'sale', name: 'Kinh doanh', vietnameseName: 'Kinh doanh' },
                    { id: 'photo', name: 'Photo', vietnameseName: 'Chụp ảnh' },
                    { id: 'makeup', name: 'Makeup', vietnameseName: 'Trang điểm' },
                    { id: 'reception', name: 'Reception', vietnameseName: 'Lễ tân' },
                ],
            },
        });

        await prisma.staff.create({
            data: {
                tenantId: tenant.id,
                name: 'Admin',
                title: 'Giám Đốc',
                team: 'Sale',
                phone: '',
                email: '',
                account: { username: 'admin', passwordHash },
            },
        });

        console.log('✅ Default admin created!');
        console.log('   Username: admin');
        console.log('   Password: 123456');
    } catch (error) {
        console.error('❌ Seed error:', error);
    }
}
