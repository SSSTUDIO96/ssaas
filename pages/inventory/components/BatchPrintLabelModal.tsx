
import React, { useState, useMemo, useEffect } from 'react';
import { InventoryItem, InventoryItemVariant } from '../../../types';
import { useSettings, useInventory } from '../../../contexts/AppContext';
import SmartSearchSelect from '../../../components/SmartSearchSelect';
import { ITEM_CATEGORIES, COSTUME_GROUPS } from '../../../constants';
import { XMarkIcon, PrinterIcon, TrashIcon, SearchIcon, FilterIcon, CalendarDaysIcon, EyeIcon } from '../../contracts/components/shared/Icons';

interface BatchPrintLabelModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialItems?: InventoryItem[];
}

interface PrintItem {
    id: string;
    inventoryItemId: string;
    variantId?: string; // Should be mandatory for unique QR
    name: string;
    sku: string; // This will hold Variant ID now
    price: number;
    size?: string;
    color?: string;
    printQuantity: number;
    displaySku?: string;
}

const LABEL_PRESETS = [
    { id: 'custom', name: 'Tùy chỉnh', config: {} },
    { id: '1row_70x40', name: '1 Hàng - 70x40mm (Ngang)', config: { width: 70, height: 40, cols: 1, gapX: 0, gapY: 2, pageMarginLeft: 2 } },
    { id: '1row_50x30', name: '1 Hàng - 50x30mm (Ngang)', config: { width: 50, height: 30, cols: 1, gapX: 0, gapY: 2, pageMarginLeft: 2 } },
    { id: '1row_30x50', name: '1 Hàng - 30x50mm (Dọc)', config: { width: 30, height: 50, cols: 1, gapX: 0, gapY: 2, pageMarginLeft: 2, layoutDirection: 'vertical', rotateText: true } },
    { id: '2row_35x22', name: '2 Hàng - 35x22mm (Ngang)', config: { width: 35, height: 22, cols: 2, gapX: 2, gapY: 2, pageMarginLeft: 1 } },
];

const ArrowUpIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" /></svg>);
const ArrowDownIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>);

const SETTINGS_KEY = 'ss_print_settings';

const BatchPrintLabelModal: React.FC<BatchPrintLabelModalProps> = ({ isOpen, onClose, initialItems }) => {
    const { studioInfo } = useSettings();
    const { inventoryItems, purchaseOrders } = useInventory();

    const [activePreset, setActivePreset] = useState('1row_30x50');
    const [config, setConfig] = useState({
        width: 30,
        height: 50,
        cols: 1,
        pageMarginTop: 2,
        pageMarginLeft: 2,
        gapX: 0,
        gapY: 2,
        paddingTop: 2,
        paddingBottom: 2,
        paddingLeft: 3,
        paddingRight: 3,
        fontSizeStudio: 8,
        fontSizeSku: 12,
        fontSizeName: 10,
        fontSizeMeta: 9,
        showSize: false, // Default: Hide Size
        showColor: true, // Default: Show Color
        showPrice: false,
        showStudioName: true,
        showSku: true, // Default: Show SKU (Parent)
        layoutDirection: 'vertical' as 'horizontal' | 'vertical',
        rotateText: false,
        qrScale: 90 // Default QR Scale %
    });

    // Load settings from localStorage on mount
    useEffect(() => {
        const savedSettings = localStorage.getItem(SETTINGS_KEY);
        if (savedSettings) {
            try {
                const parsed = JSON.parse(savedSettings);
                if (parsed.activePreset) setActivePreset(parsed.activePreset);
                if (parsed.config) setConfig(prev => ({ ...prev, ...parsed.config }));
            } catch (e) {
                console.error("Error loading print settings", e);
            }
        }
    }, []);

    // Save settings whenever they change
    useEffect(() => {
        const settingsToSave = {
            activePreset,
            config
        };
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settingsToSave));
    }, [activePreset, config]);

    const handlePresetChange = (presetId: string) => {
        setActivePreset(presetId);
        const preset = LABEL_PRESETS.find(p => p.id === presetId);
        if (preset && presetId !== 'custom') {
            setConfig(prev => ({
                ...prev,
                layoutDirection: 'horizontal',
                rotateText: false,
                ...preset.config
            } as typeof config));
        }
    };

    const [filterType, setFilterType] = useState<'all' | 'category' | 'date' | 'manual'>('manual');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [dateRange, setDateRange] = useState({ start: '', end: '' });
    const [manualSearch, setManualSearch] = useState('');
    const [itemsToPrint, setItemsToPrint] = useState<PrintItem[]>([]);

    useEffect(() => {
        if (isOpen && initialItems && initialItems.length > 0) {
            const initialList: PrintItem[] = [];
            initialItems.forEach(item => {
                const variants = item.variants || [];

                variants.forEach(v => {
                    if (v.status !== 'Loại bỏ') {
                        if (v.pieces && v.pieces.length > 0) {
                            v.pieces.forEach(piece => {
                                initialList.push({
                                    id: piece.id,
                                    inventoryItemId: item.id,
                                    variantId: v.id,
                                    name: item.name,
                                    sku: piece.id,
                                    displaySku: item.id,
                                    price: item.rentalPrice,
                                    size: v.size,
                                    color: item.details?.color || '',
                                    printQuantity: 1
                                });
                            });
                        } else {
                            initialList.push({
                                id: `${item.id}-${v.id}`,
                                inventoryItemId: item.id,
                                variantId: v.id,
                                name: item.name,
                                sku: v.id,
                                displaySku: item.id,
                                price: item.rentalPrice,
                                size: v.size,
                                color: item.details?.color || '',
                                printQuantity: v.quantity || 1
                            });
                        }
                    }
                });
            });
            setItemsToPrint(initialList);
            setFilterType('manual');
        } else if (isOpen) {
            if (!initialItems || initialItems.length === 0) setItemsToPrint([]);
        }
    }, [isOpen, initialItems]);

    const handleApplyFilter = () => {
        let candidates: InventoryItem[] = [];
        if (filterType === 'all') candidates = inventoryItems;
        else if (filterType === 'category') {
            if (!categoryFilter) { alert('Vui lòng chọn nhóm.'); return; }

            // Check if filter is a Group Key (e.g. "Áo dài", "Vest")
            const groupKey = Object.keys(COSTUME_GROUPS).find(k => k === categoryFilter);

            if (groupKey) {
                // Filter by all subcategories in this group
                const validSubCats = COSTUME_GROUPS[groupKey];
                candidates = inventoryItems.filter(i =>
                    i.category === categoryFilter || // Direct category match
                    i.subCategory === categoryFilter || // Direct subcategory match
                    (i.subCategory && validSubCats.includes(i.subCategory)) // Child of group match
                );
            } else {
                // Regular match
                candidates = inventoryItems.filter(i => i.category === categoryFilter || i.subCategory === categoryFilter);
            }
        } else if (filterType === 'date') {
            if (!dateRange.start || !dateRange.end) { alert('Vui lòng chọn khoảng thời gian.'); return; }
            const start = new Date(dateRange.start); start.setHours(0, 0, 0, 0);
            const end = new Date(dateRange.end); end.setHours(23, 59, 59, 999);
            candidates = inventoryItems.filter(item => {
                const po = purchaseOrders.find(o => o.items.some(i => i.sku === item.id) && o.status === 'Đã nhận');
                if (po && po.receiptDate) {
                    const rDate = new Date(po.receiptDate);
                    return rDate >= start && rDate <= end;
                }
                const log = item.editHistory.find(h => h.field === 'Nhập kho' || h.newValue.includes('Nhập kho'));
                return log ? (new Date(log.date) >= start && new Date(log.date) <= end) : false;
            });
        }

        const newPrintItems: PrintItem[] = [];
        candidates.forEach(item => {
            item.variants.forEach(v => {
                if (v.status !== 'Loại bỏ') {
                    // Check pieces
                    if (v.pieces && v.pieces.length > 0) {
                        v.pieces.forEach(piece => {
                            // Check if already in list
                            if (!itemsToPrint.some(p => p.sku === piece.id)) {
                                newPrintItems.push({
                                    id: piece.id,
                                    inventoryItemId: item.id,
                                    variantId: v.id,
                                    name: item.name,
                                    sku: piece.id,
                                    displaySku: item.id,
                                    price: item.rentalPrice,
                                    size: v.size,
                                    color: item.details.color,
                                    printQuantity: 1
                                });
                            }
                        });
                    } else if (!itemsToPrint.some(p => p.variantId === v.id)) {
                        newPrintItems.push({
                            id: `${item.id}-${v.id}`,
                            inventoryItemId: item.id,
                            variantId: v.id,
                            name: item.name,
                            sku: v.id,
                            displaySku: item.id,
                            price: item.rentalPrice,
                            size: v.size,
                            color: item.details.color,
                            printQuantity: v.quantity
                        });
                    }
                }
            });
        });
        setItemsToPrint(prev => [...prev, ...newPrintItems]);
    };

    const handleManualAdd = (itemId: string) => {
        const item = inventoryItems.find(i => i.id === itemId);
        if (item) {
            const newItems: PrintItem[] = [];
            item.variants.forEach(v => {
                if (v.status !== 'Loại bỏ') {
                    if (v.pieces && v.pieces.length > 0) {
                        v.pieces.forEach(piece => {
                            if (!itemsToPrint.some(p => p.sku === piece.id)) {
                                newItems.push({
                                    id: piece.id,
                                    inventoryItemId: item.id,
                                    variantId: v.id,
                                    name: item.name,
                                    sku: piece.id, // QR
                                    displaySku: item.id,
                                    price: item.rentalPrice,
                                    size: v.size,
                                    color: item.details.color,
                                    printQuantity: 1
                                });
                            }
                        });
                    } else if (!itemsToPrint.some(p => p.variantId === v.id)) {
                        newItems.push({
                            id: `${item.id}-${v.id}`,
                            inventoryItemId: item.id,
                            variantId: v.id,
                            name: item.name,
                            sku: v.id,
                            displaySku: item.id,
                            price: item.rentalPrice,
                            size: v.size,
                            color: item.details.color,
                            printQuantity: v.quantity
                        });
                    }
                }
            });
            setItemsToPrint(prev => [...prev, ...newItems]);
            setManualSearch('');
        }
    };

    const handleQuantityChange = (index: number, qty: number) => {
        setItemsToPrint(prev => {
            const newList = [...prev];
            newList[index] = { ...newList[index], printQuantity: Math.max(1, qty) };
            return newList;
        });
    };

    const handleMoveItem = (index: number, direction: 'up' | 'down') => {
        setItemsToPrint(prev => {
            const newList = [...prev];
            const targetIndex = direction === 'up' ? index - 1 : index + 1;
            if (targetIndex >= 0 && targetIndex < newList.length) {
                const temp = newList[index];
                newList[index] = newList[targetIndex];
                newList[targetIndex] = temp;
            }
            return newList;
        });
    };

    const handleRemoveItem = (index: number) => {
        setItemsToPrint(prev => prev.filter((_, i) => i !== index));
    };

    const handlePrint = () => {
        if (itemsToPrint.length === 0) { alert("Vui lòng chọn ít nhất 1 sản phẩm để in."); return; }

        const printWindow = window.open('', '_blank', 'width=800,height=600');
        if (!printWindow) {
            alert("Trình duyệt đã chặn cửa sổ in. Vui lòng cho phép popup để tiếp tục.");
            return;
        }

        const flatPrintList: PrintItem[] = [];
        itemsToPrint.forEach(item => {
            for (let i = 0; i < item.printQuantity; i++) {
                flatPrintList.push(item);
            }
        });

        const items = flatPrintList;

        const style = `
            @page { size: ${config.width}mm ${config.height}mm; margin: 0; }
            body { font-family: 'Arial', sans-serif; margin: 0; padding: 0; background: white; }
            .print-container { width: ${config.width}mm; height: ${config.height}mm; }
            
            .label { 
                width: ${config.width}mm; 
                height: ${config.height}mm; 
                box-sizing: border-box; 
                overflow: hidden; 
                page-break-after: always;
                border: 0.1mm dashed #ccc; /* Optional border for visualization, might want to remove for final print if it bleeds */
                position: relative;
                display: flex;
                padding: ${config.paddingTop}mm ${config.paddingRight}mm ${config.paddingBottom}mm ${config.paddingLeft}mm; 
            }
            .label:last-child { page-break-after: avoid; }

            .label.layout-vertical { 
                flex-direction: column; 
                align-items: center; 
                justify-content: center; 
                text-align: center; 
            }
            
            .label.layout-horizontal { 
                flex-direction: row; 
                align-items: center; 
                justify-content: space-between;
                text-align: left;
            }

            .label .content-info {
                flex: 1;
                display: flex;
                flex-direction: column;
                justify-content: center;
                width: 100%;
                overflow: hidden;
            }
            .layout-vertical .content-info { align-items: center; }
            .layout-horizontal .content-info { align-items: flex-start; text-align: left; margin-right: 2px; }

            .studio { font-size: ${config.fontSizeStudio}px; font-weight: bold; text-transform: uppercase; border-bottom: 0.1mm solid #000; padding-bottom: 1px; margin-bottom: 1mm; width: 100%; }
            .sku { font-size: ${config.fontSizeSku}px; font-weight: 900; margin: 0; text-transform: uppercase; line-height: 1.1; color: black; word-break: break-all; }
            .product-name { margin: 1mm 0; line-height: 1.1; max-height: 2.2em; overflow: hidden; white-space: normal; }
            .layout-vertical .product-name { text-align: center; }
            .layout-horizontal .product-name { text-align: left; }

            .meta { font-size: ${config.fontSizeMeta}px; color: #333; display: flex; gap: 4px; flex-wrap: wrap; margin-top: 1px; }
            .layout-vertical .meta { justify-content: center; }
            .layout-horizontal .meta { justify-content: flex-start; }

            .qr-code { display: flex; justify-content: center; align-items: center; }
            .layout-vertical .qr-code { margin-top: 1mm; width: ${config.qrScale || 40}%; height: auto; aspect-ratio: 1/1; }
            .layout-horizontal .qr-code { width: ${config.qrScale || 40}%; height: auto; aspect-ratio: 1/1; flex-shrink: 0; }
            
            .qr-code > div { width: 100%; display: flex; justify-content: center; }
            .qr-code canvas, .qr-code img { width: 100% !important; height: auto !important; object-fit: contain; display: block; }
        `;

        printWindow.document.write(`
            <html>
            <head>
                <title>In Tem</title>
                <style>${style}</style>
            </head>
            <body>
        `);

        items.forEach((item, index) => {
            // Generate clean SKU (remove hyphens)
            const cleanParentSku = item.displaySku ? item.displaySku.replace(/-/g, '') : '';
            const layoutClass = config.layoutDirection === 'horizontal' ? 'layout-horizontal' : 'layout-vertical';

            printWindow.document.write(`
                    <div class="label ${layoutClass}" style="
                        transform: ${config.rotateText ? 'rotate(90deg)' : 'none'};
                    ">
                        <div class="content-info">
                            ${config.showStudioName ? `<div class="studio">${studioInfo.name || 'STUDIO'}</div>` : ''}
                            ${config.showSku ? `<div class="sku">${cleanParentSku}</div>` : ''}
                            <div class="product-name" style="font-size: ${config.fontSizeName}px;">${item.name}</div>
                            
                            <div class="meta">
                                ${config.showSize ? `<span>Size: <strong>${item.size || 'FS'}</strong></span>` : ''}
                                ${config.showColor && item.color ? `<span>Màu: ${item.color}</span>` : ''}
                                ${config.showPrice ? `<span>Giá: ${item.price.toLocaleString('vi-VN')}đ</span>` : ''}
                            </div>
                        </div>

                        <div class="qr-code">
                            <div id="qr-${index}"></div>
                        </div>
                    </div>
                `);
        });

        printWindow.document.write(`
                </div>
                <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>
                <script>
                    window.onload = function() {
                        const items = ${JSON.stringify(items)};
                        items.forEach((item, index) => {
                            new QRCode(document.getElementById("qr-" + index), {
                                text: item.sku, // Unique ID for QR
                                width: 128,
                                height: 128,
                                colorDark : "#000000",
                                colorLight : "#ffffff",
                                correctLevel : QRCode.CorrectLevel.M
                            });
                        });
                        setTimeout(() => {
                            window.print();
                        }, 500);
                    };
                </script>
            </body>
            </html>
            `);
        printWindow.document.close();
    };

    // --- PREVIEW RENDERER ---
    const renderPreview = () => {
        const previewItem = itemsToPrint.length > 0 ? itemsToPrint[0] : {
            sku: 'VCSS01-M-1', name: 'Váy Cưới Luxury Đuôi Cá', price: 5000000, size: 'M', color: 'Trắng', displaySku: 'VCSS01'
        };

        // Generate clean SKU (remove hyphens)
        const cleanParentSku = previewItem.displaySku ? previewItem.displaySku.replace(/-/g, '') : '';

        return (
            <div className="flex flex-col items-center justify-center p-4 bg-gray-100 rounded-lg border border-gray-300 mt-4 overflow-hidden">
                <p className="text-xs text-gray-500 font-bold uppercase mb-2 flex items-center gap-1">
                    <EyeIcon className="h-3 w-3" /> Xem trước (Tỷ lệ tương đối)
                </p>
                <div className={`border border-gray-300 bg-white relative overflow-hidden flex flex-col items-center justify-between text-center p-1 font-sans ${config.rotateText ? 'rotate-90' : ''}`}
                    style={{
                        width: `${config.width}mm`,
                        height: `${config.height}mm`,
                        padding: `${config.paddingTop}mm ${config.paddingRight}mm ${config.paddingBottom}mm ${config.paddingLeft}mm`
                    }}
                >
                    <div>
                        {config.showStudioName && <div className="font-bold uppercase tracking-wide truncate w-full" style={{ fontSize: `${config.fontSizeStudio}px` }}>{studioInfo.name || 'STUDIO'}</div>}
                        {config.showSku && <div className="font-bold my-0.5" style={{ fontSize: `${config.fontSizeSku}px` }}>{cleanParentSku}</div>}
                        <div className="font-medium leading-tight line-clamp-2" style={{ fontSize: `${config.fontSizeName}px` }}>{previewItem.name}</div>

                        <div className="mt-0.5 space-x-2 text-gray-600 truncate w-full" style={{ fontSize: `${config.fontSizeMeta}px` }}>
                            {config.showSize && <span>Size: <strong>{previewItem.size || 'FS'}</strong></span>}
                            {config.showColor && previewItem.color && <span>Màu: {previewItem.color}</span>}
                        </div>
                        {config.showPrice && <div className="font-bold" style={{ fontSize: `${config.fontSizeMeta}px` }}>{previewItem.price.toLocaleString('vi-VN')}đ</div>}
                    </div>

                    <div className="flex justify-center items-center mt-1" style={{ width: `${config.qrScale || 40}%`, aspectRatio: '1/1' }}>
                        <img src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${previewItem.sku}`} alt="QR" className="w-full h-full object-contain" />
                    </div>
                </div>
            </div>
        );
    };

    if (!isOpen) return null;

    const inputClass = "block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-xs p-1.5 text-gray-900 dark:text-white";
    const labelClass = "block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-[100] flex justify-center items-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 shrink-0">
                    <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                        <PrinterIcon className="h-5 w-5 text-blue-600" /> In Tem Mã Vạch Unique (Batch Print)
                    </h3>
                    <button onClick={onClose}><XMarkIcon className="h-6 w-6 text-gray-400 hover:text-gray-600" /></button>
                </div>

                <div className="flex flex-grow overflow-hidden">
                    {/* LEFT: Config Panel */}
                    <div className="w-1/3 p-4 border-r border-gray-200 dark:border-gray-700 overflow-y-auto bg-gray-50 dark:bg-gray-900/30 overscroll-contain">
                        <div className="space-y-6">
                            {/* 1. Presets */}
                            <div>
                                <label className={labelClass}>Mẫu tem (Presets)</label>
                                <select value={activePreset} onChange={e => handlePresetChange(e.target.value)} className={inputClass}>
                                    {LABEL_PRESETS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                </select>
                            </div>

                            {/* 2. Page Layout */}
                            <div className="p-3 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
                                <h5 className="font-bold text-xs text-blue-600 mb-2 uppercase">Bố cục trang in</h5>
                                <div className="grid grid-cols-2 gap-3">
                                    <div><label className={labelClass}>Số cột</label><input type="number" value={config.cols} onChange={e => setConfig({ ...config, cols: Number(e.target.value) })} className={inputClass} /></div>
                                    <div><label className={labelClass}>Lề Trái (mm)</label><input type="number" value={config.pageMarginLeft} onChange={e => setConfig({ ...config, pageMarginLeft: Number(e.target.value) })} className={inputClass} /></div>
                                    <div><label className={labelClass}>Lề Trên (mm)</label><input type="number" value={config.pageMarginTop} onChange={e => setConfig({ ...config, pageMarginTop: Number(e.target.value) })} className={inputClass} /></div>
                                    <div><label className={labelClass}>Khoảng cách Y (mm)</label><input type="number" value={config.gapY} onChange={e => setConfig({ ...config, gapY: Number(e.target.value) })} className={inputClass} /></div>
                                </div>
                            </div>

                            {/* 3. Label Size */}
                            <div className="p-3 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
                                <h5 className="font-bold text-xs text-blue-600 mb-2 uppercase">Kích thước Tem</h5>
                                <div className="grid grid-cols-2 gap-3">
                                    <div><label className={labelClass}>Rộng (mm)</label><input type="number" value={config.width} onChange={e => setConfig({ ...config, width: Number(e.target.value) })} className={inputClass} /></div>
                                    <div><label className={labelClass}>Cao (mm)</label><input type="number" value={config.height} onChange={e => setConfig({ ...config, height: Number(e.target.value) })} className={inputClass} /></div>
                                </div>
                                <div className="mt-2">
                                    <label className="flex items-center space-x-2 cursor-pointer">
                                        <input type="checkbox" checked={config.layoutDirection === 'vertical'} onChange={e => setConfig({ ...config, layoutDirection: e.target.checked ? 'vertical' : 'horizontal' })} className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4" />
                                        <span className="text-xs text-gray-700 dark:text-gray-300">Xoay dọc nội dung (QR dưới)</span>
                                    </label>
                                    <label className="flex items-center space-x-2 cursor-pointer mt-1">
                                        <input type="checkbox" checked={config.rotateText} onChange={e => setConfig({ ...config, rotateText: e.target.checked })} className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4" />
                                        <span className="text-xs text-gray-700 dark:text-gray-300">Xoay chữ 90 độ (Dành cho tem bé)</span>
                                    </label>
                                    <div className="mt-2 pt-2 border-t border-gray-100">
                                        <label className={labelClass}>Cỡ QR (%)</label>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="range"
                                                min="20"
                                                max="100"
                                                step="5"
                                                value={config.qrScale || 60}
                                                onChange={e => setConfig({ ...config, qrScale: Number(e.target.value) })}
                                                className="flex-grow h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                                            />
                                            <span className="text-xs font-bold w-8 text-right">{config.qrScale || 60}%</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* 3.5. Font Sizes (NEW) */}
                            <div className="p-3 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
                                <h5 className="font-bold text-xs text-blue-600 mb-2 uppercase">Cỡ chữ (px)</h5>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className={labelClass}>Tên SP</label>
                                        <input type="number" value={config.fontSizeName} onChange={e => setConfig({ ...config, fontSizeName: Number(e.target.value) })} className={inputClass} />
                                    </div>
                                    <div>
                                        <label className={labelClass}>Mã Nhóm</label>
                                        <input type="number" value={config.fontSizeSku} onChange={e => setConfig({ ...config, fontSizeSku: Number(e.target.value) })} className={inputClass} />
                                    </div>
                                    <div>
                                        <label className={labelClass}>Tên Studio</label>
                                        <input type="number" value={config.fontSizeStudio} onChange={e => setConfig({ ...config, fontSizeStudio: Number(e.target.value) })} className={inputClass} />
                                    </div>
                                    <div>
                                        <label className={labelClass}>Thông tin khác</label>
                                        <input type="number" value={config.fontSizeMeta} onChange={e => setConfig({ ...config, fontSizeMeta: Number(e.target.value) })} className={inputClass} />
                                    </div>
                                </div>
                            </div>

                            {/* 4. Content Visibility */}
                            <div className="p-3 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
                                <h5 className="font-bold text-xs text-blue-600 mb-2 uppercase">Nội dung hiển thị</h5>
                                <div className="space-y-1">
                                    <label className="flex items-center space-x-2">
                                        <input type="checkbox" checked={config.showStudioName} onChange={e => setConfig({ ...config, showStudioName: e.target.checked })} className="rounded text-[var(--color-accent-600)]" />
                                        <span className="text-sm">Tên Studio</span>
                                    </label>
                                    <label className="flex items-center space-x-2">
                                        <input type="checkbox" checked={config.showSku} onChange={e => setConfig({ ...config, showSku: e.target.checked })} className="rounded text-[var(--color-accent-600)]" />
                                        <span className="text-sm">Mã nhóm (Parent ID)</span>
                                    </label>
                                    <div className="flex gap-4">
                                        <label className="flex items-center space-x-2">
                                            <input type="checkbox" checked={config.showSize} onChange={e => setConfig({ ...config, showSize: e.target.checked })} className="rounded text-[var(--color-accent-600)]" />
                                            <span className="text-sm">Hiển thị Size</span>
                                        </label>
                                        <label className="flex items-center space-x-2">
                                            <input type="checkbox" checked={config.showColor} onChange={e => setConfig({ ...config, showColor: e.target.checked })} className="rounded text-[var(--color-accent-600)]" />
                                            <span className="text-sm">Hiển thị Màu</span>
                                        </label>
                                    </div>
                                    <label className="flex items-center space-x-2">
                                        <input type="checkbox" checked={config.showPrice} onChange={e => setConfig({ ...config, showPrice: e.target.checked })} className="rounded text-[var(--color-accent-600)]" />
                                        <span className="text-sm">Giá thuê</span>
                                    </label>
                                </div>

                                {/* 5. PREVIEW AREA (NEW) */}
                                {renderPreview()}
                            </div>
                        </div>
                    </div>

                    {/* RIGHT: Selection & Preview */}
                    <div className="w-2/3 flex flex-col h-full bg-white dark:bg-gray-800">
                        {/* Filter Bar */}
                        <div className="p-3 border-b border-gray-200 dark:border-gray-700 flex flex-wrap gap-2 items-center bg-gray-50/50 shrink-0">
                            <select value={filterType} onChange={e => setFilterType(e.target.value as any)} className="text-xs p-1.5 border rounded bg-white">
                                <option value="manual">Chọn thủ công</option>
                                <option value="all">Tất cả kho</option>
                                <option value="category">Theo nhóm</option>
                                <option value="date">Theo ngày nhập</option>
                            </select>

                            {filterType === 'manual' && (
                                <div className="flex-grow max-w-sm">
                                    <SmartSearchSelect
                                        options={inventoryItems.map(i => ({ value: i.id, label: `${i.name} (${i.id})` }))}
                                        value={manualSearch}
                                        onChange={handleManualAdd}
                                        placeholder="Tìm & Thêm SP..."
                                        className="text-xs"
                                    />
                                </div>
                            )}

                            {filterType === 'category' && (
                                <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="text-xs p-1.5 border rounded bg-white">
                                    <option value="">-- Chọn nhóm --</option>
                                    {ITEM_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                    {/* Groups as separate options */}
                                    {Object.keys(COSTUME_GROUPS).map(g => <option key={g} value={g}>[Nhóm] {g}</option>)}
                                    <option disabled>──────────</option>
                                    {/* Detailed Subcategories */}
                                    {Object.entries(COSTUME_GROUPS).map(([group, subCats]) => (
                                        <optgroup key={`opt-${group}`} label={group}>
                                            {subCats.map(sc => <option key={sc} value={sc}>{sc}</option>)}
                                        </optgroup>
                                    ))}
                                </select>
                            )}

                            {filterType === 'date' && (
                                <div className="flex items-center gap-1">
                                    <input type="date" value={dateRange.start} onChange={e => setDateRange({ ...dateRange, start: e.target.value })} className="text-xs p-1 border rounded" />
                                    <span>-</span>
                                    <input type="date" value={dateRange.end} onChange={e => setDateRange({ ...dateRange, end: e.target.value })} className="text-xs p-1 border rounded" />
                                </div>
                            )}

                            {filterType !== 'manual' && (
                                <button onClick={handleApplyFilter} className="px-3 py-1.5 bg-blue-600 text-white text-xs font-bold rounded hover:bg-blue-700">Thêm vào DS</button>
                            )}

                            <div className="flex-grow"></div>
                            <button onClick={() => setItemsToPrint([])} className="text-xs text-red-500 hover:underline">Xóa tất cả ({itemsToPrint.length})</button>
                        </div>

                        {/* List */}
                        <div className="flex-grow overflow-y-auto p-0 overscroll-contain">
                            <table className="w-full text-xs text-left">
                                <thead className="bg-gray-100 dark:bg-gray-700 text-gray-500 sticky top-0 z-10">
                                    <tr>
                                        <th className="p-2 w-8 text-center">#</th>
                                        <th className="p-2">Sản phẩm (Unique Variant)</th>
                                        <th className="p-2 w-20 text-center">SL In</th>
                                        <th className="p-2 w-24 text-center">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                    {itemsToPrint.map((item, index) => (
                                        <tr key={index} className="hover:bg-blue-50 dark:hover:bg-blue-900/20">
                                            <td className="p-2 text-center text-gray-400">{index + 1}</td>
                                            <td className="p-2">
                                                <div className="font-bold text-gray-800 dark:text-gray-200">{item.name}</div>
                                                <div className="text-[10px] text-gray-500 font-mono">
                                                    ID: <strong className="text-blue-600">{item.sku}</strong> | {item.size || 'FS'} | {item.color || '---'}
                                                </div>
                                                {item.printQuantity > 1 && (
                                                    <div className="text-[10px] text-orange-600 flex items-center gap-1 mt-0.5">
                                                        <span className="font-bold">⚠️ Lưu ý:</span> {item.printQuantity} tem này sẽ có <span className="font-bold">CÙNG MÃ QR</span>.
                                                    </div>
                                                )}
                                            </td>
                                            <td className="p-2 text-center">
                                                <input
                                                    type="number"
                                                    min="1"
                                                    value={item.printQuantity}
                                                    onChange={e => handleQuantityChange(index, Number(e.target.value))}
                                                    className="w-12 p-1 text-center border rounded font-bold"
                                                />
                                            </td>
                                            <td className="p-2 text-center">
                                                <div className="flex justify-center gap-1">
                                                    <button onClick={() => handleMoveItem(index, 'up')} className="p-1 hover:bg-gray-200 rounded text-gray-500" disabled={index === 0}><ArrowUpIcon className="h-3 w-3" /></button>
                                                    <button onClick={() => handleMoveItem(index, 'down')} className="p-1 hover:bg-gray-200 rounded text-gray-500" disabled={index === itemsToPrint.length - 1}><ArrowDownIcon className="h-3 w-3" /></button>
                                                    <button onClick={() => handleRemoveItem(index)} className="p-1 hover:bg-red-100 text-red-500 rounded"><TrashIcon className="h-3 w-3" /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {itemsToPrint.length === 0 && (
                                        <tr><td colSpan={4} className="p-8 text-center text-gray-400 italic">Danh sách in trống. Hãy thêm sản phẩm.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Footer Print Button */}
                        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 flex justify-end shrink-0">
                            <button
                                onClick={handlePrint}
                                disabled={itemsToPrint.length === 0}
                                className={`px-6 py-2.5 rounded-lg text-sm font-bold text-white shadow-md flex items-center gap-2 transition-transform active:scale-95 ${itemsToPrint.length === 0 ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                            >
                                <PrinterIcon className="h-5 w-5" />
                                Tiến hành In ({itemsToPrint.reduce((s, i) => s + i.printQuantity, 0)} tem)
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BatchPrintLabelModal;
