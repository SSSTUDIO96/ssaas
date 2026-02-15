


import { ComboCategory } from '../../types';

export const defaultComboSalaries: Partial<Record<ComboCategory, any>> = {
    'Cưới Studio': {
        'Sale': {},
        'Photo': {
            'shootDay': 600000,
            // FIX: Merged 'Hậu kỳ' (post-production) salary into the 'Photo' team to align with the 'Team' type.
            'photoEditing': 300000,
        },
        'Makeup': {
            'shootDay': 400000,
            'eventMakeup': 500000,
        },
    },
    'Baby': {
        'Photo': {
            'shootDay': 500000,
            // FIX: Merged 'Hậu kỳ' (post-production) salary into the 'Photo' team to align with the 'Team' type.
            'photoEditing': 250000,
        },
    },
    'Gia đình': {
         'Photo': {
            'shootDay': 550000,
            // FIX: Merged 'Hậu kỳ' (post-production) salary into the 'Photo' team to align with the 'Team' type.
            'photoEditing': 280000,
        },
    }
    // Các danh mục khác có thể được thêm vào đây với mức lương mặc định của chúng
};