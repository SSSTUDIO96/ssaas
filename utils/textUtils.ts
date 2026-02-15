
import { Contract, ComboPackage } from '../types';

// A utility function to remove Vietnamese diacritics from a string.
export const removeDiacritics = (str: string): string => {
    if (!str) return '';
    return str
        .normalize('NFD') // Decompose combined graphemes into base characters and diacritics
        .replace(/[\u0300-\u036f]/g, '') // Remove diacritical marks
        .replace(/đ/g, 'd').replace(/Đ/g, 'D'); // Handle the 'đ' character separately
};


// --- Number to Vietnamese Text Conversion ---
export const normalizeGroupName = (str: string): string => {
    if (!str) return '';
    const lower = str.trim().toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
};

export const numberToVietnameseText = (n: number | string): string => {
    const defaultNumbers: { [key: string]: string } = {
        '0': 'không', '1': 'một', '2': 'hai', '3': 'ba', '4': 'bốn', '5': 'năm', '6': 'sáu', '7': 'bảy', '8': 'tám', '9': 'chín'
    };
    const units = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];

    const num = String(n).replace(/,/g, '');
    if (num === '0') return 'Không đồng';
    if (!num || isNaN(Number(num))) return '';

    const readGroupOfThree = (threeDigits: string): string => {
        let result = '';
        const [hundred, ten, unit] = threeDigits.padStart(3, '0');

        if (hundred !== '0') {
            result += defaultNumbers[hundred] + ' trăm ';
        }

        if (ten === '0' && unit !== '0' && hundred !== '0') {
            result += 'linh ';
        } else if (ten !== '0') {
            if (ten === '1') result += 'mười ';
            else result += defaultNumbers[ten] + ' mươi ';
        }

        if (unit !== '0') {
            if (ten !== '0' && ten !== '1' && unit === '1') {
                result += 'mốt';
            } else if (ten !== '0' && unit === '5') {
                result += 'lăm';
            } else if (ten === '1' && unit === '5') {
                result += 'lăm';
            } else {
                result += defaultNumbers[unit];
            }
        }
        return result.trim();
    };

    let i = num.length;
    let head = 0;
    const parts: string[] = [];

    while (i > 0) {
        const chunk = num.substring(Math.max(0, i - 3), i);
        const part = readGroupOfThree(chunk);
        if (part) {
            parts.push(part + ' ' + units[head]);
        }
        i -= 3;
        head++;
    }

    const fullText = parts.reverse().join(' ').trim().replace(/\s+/g, ' ');
    return fullText.charAt(0).toUpperCase() + fullText.slice(1) + ' đồng';
};
// --- End Conversion ---

// NEW: Supports templates
export const generateZaloGroupNameCore = (
    contract: Partial<Contract>,
    templates?: { wedding: string, general: string, psc?: string }
): string => {
    const mainPackageItem = contract.items?.find(i => i.type === 'Gói Combo');
    const customerName = contract.customerInfo?.name || '';
    const salutation = contract.customerInfo?.salutation || 'KH';

    // If contract ID doesn't exist yet (e.g. TEMP-...), use empty string or placeholder. 
    // It will be prepended later if using this function for *display* only. 
    // But if we want full generation, we need an ID.
    // The previous logic prepended ID outside. Here we try to handle it if present.
    const id = (contract.id && !contract.id.startsWith('TEMP')) ? contract.id : '';

    const pkg = mainPackageItem?.item as ComboPackage;
    const category = pkg?.category || 'Dịch vụ';
    const isWedding = category === 'Cưới Studio' || category === 'Couple';
    const isPSC = category === 'PSC';

    const brideName = mainPackageItem?.memberInfo?.brideName || '[CD]';
    const groomName = mainPackageItem?.memberInfo?.groomName || '[CR]';
    const packageName = pkg?.name || 'Gói PSC';

    // Defaults based on requirements
    const defaultWedding = '{{id}} CD {{bride}} CR {{groom}}';
    const defaultGeneral = '{{id}} chụp {{category}} {{salutation}} {{name}}';
    const defaultPSC = '{{id}} {{salutation}} {{name}} PSC {{packageName}}';

    // Single Service Logic
    if (!mainPackageItem) {
        const makeupItem = contract.items?.find(i => i.type === 'Dịch vụ lẻ' && (i.item as any).category === 'Makeup');
        if (makeupItem) {
            // Determine Prefix
            let prefix = 'Makeup lẻ CD';
            const detail = (makeupItem as any).makeupDetail;
            const hasMother = detail?.extraServices?.some((es: any) =>
                es.target === 'bride_mother' ||
                es.target === 'groom_mother' ||
                (es.name || '').toLowerCase().includes('mẹ')
            );

            if (hasMother) prefix = 'Makeup lẻ mẹ và CD';

            // Get Date & Time
            let timeStr = '';
            if (detail?.startTime) {
                timeStr = detail.startTime;
            }
            let dateStr = '';
            if (makeupItem.executionDate) {
                const [y, m, d] = makeupItem.executionDate.split('-');
                dateStr = `${d}/${m}`;
            }

            const parts = [
                prefix,
                customerName,
                timeStr
            ].filter(Boolean);

            return parts.join(' ');
        }
    }

    let template = '';

    if (isPSC) {
        template = templates?.psc || defaultPSC;
    } else if (isWedding) {
        template = templates?.wedding || defaultWedding;
    } else {
        template = templates?.general || defaultGeneral;
    }

    // Replace placeholders
    let result = template
        .replace('{{id}}', id)
        .replace('{{bride}}', brideName)
        .replace('{{groom}}', groomName)
        .replace('{{category}}', category)
        .replace('{{salutation}}', salutation)
        .replace('{{name}}', customerName)
        .replace('{{packageName}}', packageName);

    // Cleanup extra spaces if ID is missing (leading space)
    return result.trim();
};

// --- NEW: Generate Abbreviation from String ---
export const getAbbreviation = (str: string): string => {
    if (!str) return '';
    const cleanStr = removeDiacritics(str).toUpperCase();
    const words = cleanStr.split(/\s+/).filter(Boolean);

    // Nếu chỉ có 1 từ, lấy 2 ký tự đầu
    if (words.length === 1) {
        return words[0].substring(0, 2);
    }
    // Nếu nhiều từ, lấy chữ cái đầu của mỗi từ
    return words.map(w => w.charAt(0)).join('');
};

// --- NEW: Get Contract Suffix (Format: S3.060126.03 -> 060126.03) ---
export const getContractSuffix = (id: string): string => {
    if (!id) return '';
    const parts = id.split('.');
    if (parts.length > 1) {
        return parts.slice(1).join('.');
    }
    return id;
};

// --- NEW: Get Name Suffix Only (e.g. "CD A CR B") ---
export const extractContractNameSuffix = (contract: Contract | undefined): string => {
    if (!contract) return '';

    // Prioritize Zalo Group Name Suffix
    let suffix = '';
    if (contract.zaloGroup?.name) {
        // Remove ID part if present at start
        suffix = contract.zaloGroup.name.replace(contract.id, '').trim();
    } else {
        // Fallback to Customer Name
        suffix = contract.customerInfo.name;
    }

    // Clean up leading dashes or spaces
    return suffix.replace(/^[-–\s]+/, '').trim();
};

// --- NEW: Get Full Display ID with Suffix (e.g. "S3.0101.01 (CD A CR B)") ---
export const formatContractDisplayId = (contract: Contract | undefined, rawId: string): string => {
    if (!contract) return rawId;
    const suffix = extractContractNameSuffix(contract);
    if (suffix) {
        return `${contract.id} (${suffix})`;
    }
    return contract.id;
};

// --- DRIVE FOLDER UTILITIES ---

/**
 * Parse date from contract ID
 * Contract ID format: {PackageCode}.{DDMMYY}.{Sequence}
 * Example: TD.300126.99 → { day: '30', month: '01', year: '2026', yearShort: '26' }
 */
export const parseDateFromContractId = (contractId: string): {
    day: string;
    month: string;
    year: string;
    yearShort: string;
    fullPath: string;
} | null => {
    const parts = contractId.split('.');
    if (parts.length < 2) return null;

    const dateStr = parts[1]; // DDMMYY
    if (dateStr.length !== 6) return null;

    const day = dateStr.substring(0, 2);
    const month = dateStr.substring(2, 4);
    const yearShort = dateStr.substring(4, 6);

    // Convert YY to YYYY (assuming 20xx for 2-digit year)
    const yearNum = parseInt(yearShort);
    const year = yearNum >= 0 && yearNum <= 99 ? `20${yearShort}` : `19${yearShort}`;

    // Build folder path: yyyy/mm.yyyy/dd.mm
    const fullPath = `${year}/${month}.${year}/${day}.${month}`;

    return { day, month, year, yearShort, fullPath };
};

/**
 * Generate Drive-safe folder name (no diacritics, proper format)
 * Example: "TD.300126.99 CD Minh Anh CR Hoang Anh"
 */
export const generateDriveFolderName = (contractId: string, zaloGroupName: string): string => {
    // Extract name part from zalo group (after contract ID)
    let namePart = zaloGroupName.replace(contractId, '').trim();
    if (!namePart) {
        namePart = 'Khach Hang';
    }
    // Remove diacritics and return
    return `${contractId} ${removeDiacritics(namePart)}`;
};

/**
 * Generate print product subfolder name
 * Format: "{quantity}a {productDetails}"
 * For table/wall photos, add "them chan moc" suffix
 * Example: "Ảnh phóng 60x90 8K mờ Bọc cạnh bạc" qty 2 → "2a 60x90 8K mo boc canh bac"
 * Example: "Ảnh để bàn 15x21" qty 3 → "3a 15x21 them chan moc"
 */
export const generatePrintFolderName = (productName: string, quantity: number, category?: string): string => {
    let cleanName = removeDiacritics(productName).trim();

    // Standardize: Remove special chars allowed?
    // Remove "Anh phong", "Anh de ban" based on user request ("bỏ chữ tên nhóm sau đơn vị a").
    cleanName = cleanName
        .replace(/^Anh phong\s*/i, '')
        .replace(/^Anh de ban\s*/i, '')
        .replace(/^Anh treo tuong\s*/i, '')
        .replace(/^Anh cong\s*/i, '')
        .replace(/^Anh Ban\s*/i, '')
        .replace(/^Album\s*/i, 'Album ')
        .replace(/[^a-zA-Z0-9\s]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

    // Note: We ignore 'category' param for naming prefix now.

    // Check suffix logic (Table/Wall)
    const lowerName = (productName + (category || '')).toLowerCase();
    const isTableOrWall = lowerName.includes('bàn') ||
        lowerName.includes('ban') ||
        lowerName.includes('tường') ||
        lowerName.includes('tuong') ||
        lowerName.includes('để bàn') ||
        lowerName.includes('treo');

    let folderName = `${quantity}a ${cleanName}`;

    // Add suffix if needed
    if (isTableOrWall && !folderName.toLowerCase().includes('them chan moc')) {
        folderName += ' them chan moc';
    }

    return folderName;
};

/**
 * Generate all print subfolders for a contract
 * Returns array of folder names
 */
export const generatePrintSubfolders = (
    products: { name: string; quantity: number; category?: string }[]
): string[] => {
    const grouped: Record<string, { name: string; total: number; category?: string }> = {};

    products.forEach(p => {
        const key = (p.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!key) return;

        if (!grouped[key]) {
            grouped[key] = { name: p.name, total: 0, category: p.category };
        }
        grouped[key].total += (p.quantity || 1);
        if (!grouped[key].category && p.category) {
            grouped[key].category = p.category;
        }
    });

    return Object.values(grouped).map(g => generatePrintFolderName(g.name, g.total, g.category));
};

/**
 * Drive folder structure paths
 */
export const DRIVE_FOLDERS = {
    ROOT: 'Anh Khach Hang', // Synced Google Drive folder name
    ORIGINAL: 'Anh goc',     // Original photos from camera
    RAW: 'Raw',              // Raw photos for comparison
    SELECTED_RAW: 'Chon raw', // Selected raw after copy
    EDITED: 'Sua ok',        // Edited photos ready for delivery
    PRINT: 'In',             // Print folder with subfolders
} as const;

/**
 * Build full Drive path with date hierarchy
 * Structure: Anh Khach Hang/yyyy/mm.yyyy/dd.mm/{ContractFolder}/
 */
export const buildDrivePath = (
    contractId: string,
    folderName: string,
    folderType: keyof typeof DRIVE_FOLDERS
): string => {
    // Parse date from contract ID for folder hierarchy
    const dateInfo = parseDateFromContractId(contractId);
    const datePath = dateInfo ? dateInfo.fullPath : '';

    const base = datePath
        ? `${DRIVE_FOLDERS.ROOT}/${datePath}/${folderName}`
        : `${DRIVE_FOLDERS.ROOT}/${folderName}`;

    const folder = DRIVE_FOLDERS[folderType];

    if (folderType === 'PRINT') {
        return `${base}/${folder} ${contractId}/`;
    }
    return `${base}/${folder}/`;
};

/**
 * Get full base path for a contract (without subfolder type)
 * Example: "Anh Khach Hang/2026/01.2026/30.01/TD.300126.99 CD Minh Anh CR Hoang Anh"
 */
export const getContractBasePath = (contractId: string, zaloGroupName: string): string => {
    const folderName = generateDriveFolderName(contractId, zaloGroupName);
    const dateInfo = parseDateFromContractId(contractId);
    const datePath = dateInfo ? dateInfo.fullPath : '';

    return datePath
        ? `${DRIVE_FOLDERS.ROOT}/${datePath}/${folderName}`
        : `${DRIVE_FOLDERS.ROOT}/${folderName}`;
};
