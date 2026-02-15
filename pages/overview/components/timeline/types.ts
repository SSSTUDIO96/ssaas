
import { ReactNode } from 'react';

export interface TimelineServiceItem {
    label: string;      // E.g., "Cô dâu", "Mẹ CD"
    staffName: string;  // E.g., "Sam Nguyễn"
    location: string;   // E.g., "Tại nhà gái"
    type: 'package' | 'extra'; // Trong gói / Phát sinh
    cost?: number;      // Optional cost for extra
}

export interface TimelineServiceGroup {
    title: string;      // E.g., "Team Makeup", "Team Photo"
    icon?: 'makeup' | 'photo' | 'costume';
    items: TimelineServiceItem[];
}

export interface TimelineEventObj {
    id: string;
    date: Date;
    title: string;
    type: 'creation' | 'shoot' | 'engagement' | 'wedding' | 'handover' | 'pickup' | 'return';
    status: 'completed' | 'active' | 'pending' | 'missed';
    staffInfo: { role: string; name: string }[];
    location?: string;
    startTime?: string;
    endTime?: string;
    // New fields for rich details
    details: string[]; 
    itemsList?: { name: string; note?: string; cost?: number }[]; // For costumes
    serviceGroups?: TimelineServiceGroup[]; // NEW: For structured services (Makeup/Photo)
    progressStatus?: string; // For handover
    action?: () => void; // For click actions (e.g. view contract)
    actionLabel?: string;
    
    // NEW: External Link support (for Drive/Photos)
    externalLink?: string;
    externalLinkLabel?: string;
}
