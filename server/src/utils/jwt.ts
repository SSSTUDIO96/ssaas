import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-change-me';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export interface JwtPayload {
    staffId: number;
    tenantId: string;
    subdomain: string;
    title: string;
    team: string;
}

export const signToken = (payload: JwtPayload): string => {
    const expiresInSeconds = 7 * 24 * 60 * 60; // 7 days
    return jwt.sign(payload as object, JWT_SECRET, { expiresIn: expiresInSeconds });
};

export const verifyToken = (token: string): JwtPayload => {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
};
