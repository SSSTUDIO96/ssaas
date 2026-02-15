import { ComboCategory } from '../../types';

/**
 * Defines the cost for each extra edited photo based on the combo package category.
 */
export const extraPhotoPrices: Partial<Record<ComboCategory, number>> = {
    'Cưới Studio': 50000,
    'Couple': 50000, // Assuming same as Cưới Studio
    'Baby': 20000,
    'Gia đình': 50000,
    'Concept': 40000,
    'Sinh Nhật': 40000,
    'Bầu': 40000,
    'Kỷ yếu': 40000, // Assuming same as Concept
};

// A fallback price for any category not explicitly listed.
export const DEFAULT_EXTRA_PHOTO_PRICE = 50000;