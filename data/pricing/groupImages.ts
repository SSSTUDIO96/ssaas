
import { ComboCategory } from '../../types';

export interface GroupImage {
    url: string;
    position: string; // e.g., '50% 50%' for center
    size?: string; // e.g., '150%' for zoom
}

export const initialGroupImages: Record<ComboCategory, GroupImage> = {
    'Cưới Studio': {
        url: 'https://picsum.photos/seed/cuoistudio/1200/300',
        position: '50% 50%',
    },
    'Baby': {
        url: 'https://picsum.photos/seed/baby/1200/300',
        position: '50% 50%',
    },
    'Gia đình': {
        url: 'https://picsum.photos/seed/giadinh/1200/300',
        position: '50% 50%',
    },
    'Sinh Nhật': {
        url: 'https://picsum.photos/seed/sinhnhat/1200/300',
        position: '50% 50%',
    },
    'Bầu': {
        url: 'https://picsum.photos/seed/bau/1200/300',
        position: '50% 50%',
    },
    'Concept': {
        url: 'https://picsum.photos/seed/concept/1200/300',
        position: '50% 50%',
    },
    'Couple': {
        url: 'https://picsum.photos/seed/couple/1200/300',
        position: '50% 50%',
    },
    'Kỷ yếu': {
        url: 'https://picsum.photos/seed/kyyeu/1200/300',
        position: '50% 50%',
    },
    'Khác': {
        url: 'https://picsum.photos/seed/khac/1200/300',
        position: '50% 50%',
    },
};
