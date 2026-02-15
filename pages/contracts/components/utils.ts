
import { ComboPackage, SingleService, PrintProduct } from '../../../types';

// Helper function to get the display name for any item type
// FIX: Simplified function. The previous logic caused a compile error because all types
// in the union have a 'name' property, making the 'else' block unreachable.
export const getItemName = (item: ComboPackage | SingleService | PrintProduct): string => {
    return item.name;
};

const extractSize = (sizeString: string): { width: number; height: number; area: number } | null => {
    if (!sizeString) return null;
    const match = sizeString.match(/(\d+)\s*x\s*(\d+)/);
    if (match && match[1] && match[2]) {
        const width = parseInt(match[1], 10);
        const height = parseInt(match[2], 10);
        return { width, height, area: width * height };
    }
    return null;
};

export const sortPrintProductsBySize = (products: PrintProduct[]): PrintProduct[] => {
    return [...products].sort((a, b) => {
        const sizeA = extractSize(a.size);
        const sizeB = extractSize(b.size);

        if (sizeA && sizeB) {
            if (sizeA.area !== sizeB.area) {
                return sizeA.area - sizeB.area; // Sort by area (ascending)
            }
            // If area is the same, sort by width
            return sizeA.width - sizeB.width;
        }
        if (sizeA) return -1; // Items with sizes come before items without
        if (sizeB) return 1;
        // Fallback for items without sizes (sort alphabetically)
        return getItemName(a).localeCompare(getItemName(b));
    });
};
