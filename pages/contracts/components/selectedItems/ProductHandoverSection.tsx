
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { ComboPackage, ProductHandoverInfo, IncludedPrintProduct, Contract, SelectedContractItem, ProductProgressStatus, PrintProduct, PrintProductGroup, AddedPrintProduct } from '../../../../types';
import SmartSearchSelect from '../../../../components/SmartSearchSelect';
import AddPrintModal from './AddPrintModal';
// import { initialPrintProducts } from '../../../../data/pricing/printProducts'; // REMOVED STATIC IMPORT
import ProductProgressTracker from '../ProductProgressTracker';
import { useSettings , usePersonnel } from '../../../../contexts/AppContext';
import { useNotification } from '../../../../contexts/NotificationContext';
import { generatePrintFolderName, removeDiacritics, normalizeGroupName } from '../../../../utils/textUtils';
import { useAuth } from '../../../../contexts/AuthContext';

interface ProductHandoverSectionProps {
    pkg: ComboPackage;
    handoverInfo: ProductHandoverInfo;
    onHandoverInfoChange: (newInfo: ProductHandoverInfo) => void;
    shootDayDate?: string;
    isFarApart?: boolean;
    engagementPickupDate?: string;
    weddingPickupDate?: string;
    weddingDate?: string;
    focusField?: string | null;
    contractId?: string;
}

const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.036-2.134H8.716C7.58 2.25 6.67 3.204 6.67 4.384v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>);

const parseFrameOptions = (name: string): string[] | null => {
    if (!name) return null;
    const match = name.match(/\(([^)]+)\)/);
    if (match && match[1]) {
        return match[1].split(',').map(s => s.trim());
    }
    return null;
};

// Using the `name` property directly is the correct approach.
const getPrintProductFullName = (p: PrintProduct) => p.name;


const ProductHandoverSection: React.FC<ProductHandoverSectionProps> = ({ pkg, handoverInfo, onHandoverInfoChange, shootDayDate, isFarApart, engagementPickupDate, weddingPickupDate, weddingDate, focusField, contractId }) => {
    const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
    const [modalProps, setModalProps] = useState<{
        initialMode: 'new' | 'upgrade';
        initialGroup: PrintProductGroup | '';
        upgradeFromProduct: IncludedPrintProduct | null;
        availableQuantity?: number;
    }>({ initialMode: 'new', initialGroup: '', upgradeFromProduct: null });
    const [isUrgentEdit, setIsUrgentEdit] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const { surchargeRates, printProducts } = useSettings();
    const { staffList } = usePersonnel(); // Added printProducts from settings
    const { notify } = useNotification();
    const { user } = useAuth();

    // Director (Giám đốc) has full permissions regardless of team
    const isDirector = user?.title === 'Giám Đốc' || user?.title === 'Phó giám đốc' || user?.team === 'Administrator';

    // Photo team restriction: cannot edit return dates, only progress/status
    // Exception: Directors have full access
    const isPhotoTeam = user?.team === 'Photo' && !isDirector;

    // Only Lễ Tân and Sale can add/upgrade print products
    // Exception: Directors have full access
    const canEditPrintProducts = isDirector || user?.team === 'Lễ Tân' || user?.team === 'Sale';

    // Check if there are physical products
    const hasPhysicalProducts = useMemo(() => {
        const included = handoverInfo.printedProductInfo?.includedProducts || [];
        const added = handoverInfo.printedProductInfo?.addedProducts || [];
        return included.length > 0 || added.length > 0;
    }, [handoverInfo.printedProductInfo]);

    // Ref to track previous pickup dates to avoid effect loops
    const prevPickupDates = useRef({
        eng: engagementPickupDate,
        wed: weddingPickupDate
    });

    useEffect(() => {
        if (focusField && focusField.startsWith('productHandoverInfo') && containerRef.current) {
            const timer = setTimeout(() => {
                const element = containerRef.current?.querySelector<HTMLElement>(`[data-focus-id="${focusField}"]`);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });

                    let targetElement = element;
                    // If the found element is a container (div), find the first actual input inside it to highlight.
                    if (element.tagName === 'DIV') {
                        const focusableChild = element.querySelector<HTMLElement>('input, select, textarea, button');
                        if (focusableChild) {
                            targetElement = focusableChild;
                        }
                    }

                    targetElement.classList.add('field-highlight');
                    targetElement.focus({ preventScroll: true });

                    // Clean up the class after the animation is done.
                    setTimeout(() => {
                        if (targetElement.isConnected) { // Check if element is still in the DOM
                            targetElement.classList.remove('field-highlight');
                        }
                    }, 1500); // Must match animation duration
                }
            }, 100);
            return () => clearTimeout(timer);
        }
    }, [focusField]);

    const photoTeam = staffList.filter(s => s.team === 'Photo' || (s.secondaryTeams || []).includes('Photo'));

    const handleSubInfoChange = (section: 'editedPhotoInfo' | 'printedProductInfo', field: string, value: any) => {
        const newInfo = {
            ...handoverInfo,
            [section]: {
                ...handoverInfo[section],
                [field]: value
            }
        };
        onHandoverInfoChange(newInfo);
    };

    // Logic: Automatically set Printed Product Return Date to the LATEST Costume Pickup Date
    // This ensures the customer receives photos when they come to pick up costumes for the last time.
    useEffect(() => {
        // Check if dates actually changed
        if (engagementPickupDate === prevPickupDates.current.eng && weddingPickupDate === prevPickupDates.current.wed) {
            return;
        }

        // Update ref
        prevPickupDates.current = { eng: engagementPickupDate, wed: weddingPickupDate };

        const dates = [engagementPickupDate, weddingPickupDate].filter(d => d && d.trim() !== '');

        if (dates.length > 0) {
            // Sort descending to find the latest date
            const sortedDates = dates.sort((a, b) => {
                if (a > b) return -1;
                if (a < b) return 1;
                return 0;
            });
            const latestPickupDate = sortedDates[0];

            // Update ONLY if the return date is currently EMPTY
            // This prevents overwriting manual changes by the user
            if (!handoverInfo.printedProductInfo.returnDate) {
                handleSubInfoChange('printedProductInfo', 'returnDate', latestPickupDate);
            }
        }
    }, [engagementPickupDate, weddingPickupDate, handoverInfo.printedProductInfo.returnDate]);

    // Logic: Suggest Edited Photo Return Date
    useEffect(() => {
        if (!shootDayDate || !weddingDate) return;

        // Only auto-fill if currently empty
        if (!handoverInfo.editedPhotoInfo.returnDate) {
            try {
                const shoot = new Date(shootDayDate);
                const wedding = new Date(weddingDate);

                if (!isNaN(shoot.getTime()) && !isNaN(wedding.getTime())) {
                    const diffTime = wedding.getTime() - shoot.getTime();
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                    let targetDate = new Date(shoot);

                    // REQUIREMENT:
                    // "nếu khoảng cách từ ngày chụp tới ngày cưới lớn hơn 15 ngày thì ưu tiên sau ngày chụp 10 ngày sẽ trả ảnh sửa"
                    // "còn nếu khoảng cách nhỏ hơn 10 ngày thì sẽ ưu tiên trả ảnh sửa trước ngày cưới 5 ngày"

                    if (diffDays > 15) {
                        // Priority: 10 days after shoot
                        targetDate.setDate(shoot.getDate() + 10);
                    } else {
                        // Priority: 5 days before wedding
                        targetDate = new Date(wedding);
                        targetDate.setDate(wedding.getDate() - 5);
                    }

                    // Sanity Check
                    if (targetDate < shoot) {
                        targetDate = new Date(shoot);
                        targetDate.setDate(shoot.getDate() + 2);
                    }

                    const yyyy = targetDate.getFullYear();
                    const mm = String(targetDate.getMonth() + 1).padStart(2, '0');
                    const dd = String(targetDate.getDate()).padStart(2, '0');
                    const formattedDate = `${yyyy}-${mm}-${dd}`;

                    handleSubInfoChange('editedPhotoInfo', 'returnDate', formattedDate);
                }
            } catch (e) {
                console.error("Error calculating suggested edit return date", e);
            }
        }
    }, [shootDayDate, weddingDate, handoverInfo.editedPhotoInfo.returnDate]);


    useEffect(() => {
        if (!shootDayDate || !handoverInfo.printedProductInfo.returnDate) {
            setIsUrgentEdit(false);
            return;
        }

        try {
            const shoot = new Date(shootDayDate);
            const printReturn = new Date(handoverInfo.printedProductInfo.returnDate);

            if (isNaN(shoot.getTime()) || isNaN(printReturn.getTime())) {
                setIsUrgentEdit(false);
                return;
            }

            const suggestedEditReturn = new Date(shoot);
            suggestedEditReturn.setDate(suggestedEditReturn.getDate() + 10);

            suggestedEditReturn.setHours(0, 0, 0, 0);
            printReturn.setHours(0, 0, 0, 0);

            if (suggestedEditReturn >= printReturn) {
                setIsUrgentEdit(true);
            } else {
                setIsUrgentEdit(false);
            }
        } catch (e) {
            console.error("Error calculating urgent check", e);
            setIsUrgentEdit(false);
        }
    }, [shootDayDate, handoverInfo.printedProductInfo.returnDate]);


    const upgradedQuantities = useMemo(() => {
        const counts = new Map<string, number>();
        handoverInfo.printedProductInfo.addedProducts.forEach(p => {
            if (p.upgradeFromId) {
                counts.set(p.upgradeFromId, (counts.get(p.upgradeFromId) || 0) + p.quantity);
            }
        });
        return counts;
    }, [handoverInfo.printedProductInfo.addedProducts]);

    const groupedProducts = useMemo(() => {
        const groups: Record<string, { group: PrintProductGroup; items: IncludedPrintProduct[] }> = {};

        handoverInfo.printedProductInfo.includedProducts.forEach(includedProd => {
            // UPDATED: Use printProducts from settings instead of initialPrintProducts
            const details = printProducts.find(p => p.id === includedProd.productId);
            if (details) {
                if (!groups[details.group]) {
                    groups[details.group] = { group: details.group, items: [] };
                }
                groups[details.group].items.push(includedProd);
            }
        });

        // Add empty groups for added products if their group doesn't exist yet
        handoverInfo.printedProductInfo.addedProducts.forEach(addedProd => {
            // UPDATED: Use printProducts from settings
            const details = printProducts.find(p => p.id === addedProd.productId);
            if (details) {
                const normalizedGroup = normalizeGroupName(details.group);
                if (!groups[normalizedGroup]) {
                    groups[normalizedGroup] = { group: normalizedGroup as PrintProductGroup, items: [] };
                }
            }
        });

        // Sort items within each group by size
        for (const groupKey in groups) {
            groups[groupKey].items.sort((a, b) => {
                // UPDATED: Use printProducts from settings
                const productA = printProducts.find(p => p.id === a.productId);
                const productB = printProducts.find(p => p.id === b.productId);
                if (!productA || !productB) return 0;

                const extractSizeLocal = (sizeString: string) => {
                    const match = sizeString.match(/(\d+)\s*x\s*(\d+)/);
                    if (match && match[1] && match[2]) {
                        const width = parseInt(match[1], 10);
                        const height = parseInt(match[2], 10);
                        return { width, height, area: width * height };
                    }
                    return null;
                };

                const sizeA = extractSizeLocal(productA.size);
                const sizeB = extractSizeLocal(productB.size);

                if (sizeA && sizeB) {
                    if (sizeA.area !== sizeB.area) return sizeA.area - sizeB.area;
                    return sizeA.width - sizeB.width;
                }
                if (sizeA) return -1;
                if (sizeB) return 1;
                return a.name.localeCompare(b.name);
            });
        }

        const groupOrder: PrintProductGroup[] = ['Ảnh phóng', 'Ảnh để bàn', 'Ảnh treo tường', 'Ảnh in thường'];
        return Object.values(groups).sort((a, b) => groupOrder.indexOf(a.group) - groupOrder.indexOf(b.group));
    }, [handoverInfo.printedProductInfo]);

    const finalProductsList = useMemo(() => {
        const finalProducts: {
            uniqueId: string;
            productId: string;
            isAdded: boolean;
            name: string;
            originalName?: string;
            selectedFrameCode?: string;
            quantity: number;
            note: string;
        }[] = [];

        const upgradedQuantities = new Map<string, number>();
        handoverInfo.printedProductInfo.addedProducts.forEach(p => {
            if (p.upgradeFromId) {
                upgradedQuantities.set(p.upgradeFromId, (upgradedQuantities.get(p.upgradeFromId) || 0) + p.quantity);
            }
        });

        // Process added/upgraded products
        handoverInfo.printedProductInfo.addedProducts.forEach(p => {
            finalProducts.push({
                uniqueId: `added-${p.id}`,
                productId: p.productId,
                isAdded: true,
                name: p.name,
                originalName: p.originalName,
                selectedFrameCode: p.selectedFrameCode,
                quantity: p.quantity,
                note: p.upgradeFromId ? 'Nâng cấp' : 'In thêm mới',
            });
        });

        // Process remaining included products
        handoverInfo.printedProductInfo.includedProducts.forEach(p => {
            const upgradedCount = upgradedQuantities.get(p.id) || 0;
            const remainingCount = p.quantity - upgradedCount;
            if (remainingCount > 0) {
                finalProducts.push({
                    uniqueId: `included-${p.id}`,
                    productId: p.productId,
                    isAdded: false,
                    name: p.name,
                    originalName: p.originalName,
                    selectedFrameCode: p.selectedFrameCode,
                    quantity: remainingCount,
                    note: 'Sản phẩm trong gói',
                });
            }
        });

        return finalProducts;
    }, [handoverInfo.printedProductInfo]);

    const groupedFinalProducts = useMemo(() => {
        type GroupedProduct = (typeof finalProductsList)[0] & {
            notes: { note: string; quantity: number }[];
        };

        const grouped = finalProductsList.reduce((acc, product) => {
            // Normalize key by stripping Group Name if present (to merge "60x90" with "Ảnh phóng 60x90")
            // UPDATED: Use printProducts from settings
            const details = printProducts.find(p => p.id === product.productId);
            const groupName = normalizeGroupName(details?.group || '');

            let cleanName = removeDiacritics(product.name || '').toLowerCase().trim();
            const cleanGroup = removeDiacritics(groupName).toLowerCase().trim();

            if (cleanGroup && cleanName.startsWith(cleanGroup)) {
                cleanName = cleanName.substring(cleanGroup.length).trim();
            }

            const key = cleanName.replace(/[^a-z0-9]/g, '');
            if (!key) return acc;

            if (!acc[key]) {
                acc[key] = {
                    ...product,
                    quantity: 0,
                    notes: [] as { note: string; quantity: number }[],
                };
            }
            (acc[key] as any).quantity += product.quantity;
            (acc[key] as any).notes.push({ note: product.note, quantity: product.quantity });
            return acc;
        }, {} as Record<string, GroupedProduct>);

        const finalGrouped = Object.values(grouped).map(g => {
            const noteCounts = (g as any).notes.reduce((counts: Record<string, number>, n: { note: string; quantity: number }) => {
                counts[n.note] = (counts[n.note] || 0) + n.quantity;
                return counts;
            }, {});

            const noteString = Object.entries(noteCounts)
                .map(([note, count]) => {
                    if (note === 'Sản phẩm trong gói') return `${count} SP trong gói`;
                    return `${count} SP ${note}`;
                })
                .join(', ');

            return { ...(g as any), note: noteString };
        });

        const groupOrder: PrintProductGroup[] = ['Ảnh phóng', 'Ảnh để bàn', 'Ảnh treo tường', 'Ảnh in thường'];
        finalGrouped.sort((a, b) => {
            const detailsA = printProducts.find(p => p.id === a.productId);
            const detailsB = printProducts.find(p => p.id === b.productId);

            const indexA = detailsA ? groupOrder.indexOf(normalizeGroupName(detailsA.group) as PrintProductGroup) : Infinity;
            const indexB = detailsB ? groupOrder.indexOf(normalizeGroupName(detailsB.group) as PrintProductGroup) : Infinity;

            if (indexA !== indexB) {
                return indexA - indexB;
            }
            return a.name.localeCompare(b.name);
        });

        return finalGrouped;
    }, [finalProductsList]);


    const handleInfoChange = (field: keyof ProductHandoverInfo, value: any) => {
        const newInfo = { ...handoverInfo, [field]: value };
        onHandoverInfoChange(newInfo);
    };

    const handleFrameCodeChange = (includedProductId: string, code: string) => {
        const newIncludedProducts = handoverInfo.printedProductInfo.includedProducts.map(p => {
            if (p.id === includedProductId) {
                const baseName = p.originalName || p.name;
                const nameWithoutOptions = baseName.replace(/\s*\([^)]+\)/, '').replace(/[-]+$/, '').trim();
                const newName = code ? `${nameWithoutOptions}${code}` : nameWithoutOptions;
                return { ...p, selectedFrameCode: code, name: newName };
            }
            return p;
        });
        handleSubInfoChange('printedProductInfo', 'includedProducts', newIncludedProducts);
    };

    const handleAddedFrameCodeChange = (addedProductId: string, code: string) => {
        const newAddedProducts = handoverInfo.printedProductInfo.addedProducts.map(p => {
            if (p.id === addedProductId) {
                const baseName = p.originalName || p.name;
                const nameWithoutOptions = baseName.replace(/\s*\([^)]+\)/, '').replace(/[-]+$/, '').trim();
                const newName = code ? `${nameWithoutOptions}${code}` : nameWithoutOptions;
                return { ...p, selectedFrameCode: code, name: newName };
            }
            return p;
        });
        handleSubInfoChange('printedProductInfo', 'addedProducts', newAddedProducts);
    };

    const handleAddOrUpdatePrintProduct = (product: AddedPrintProduct) => {
        const existingIndex = handoverInfo.printedProductInfo.addedProducts.findIndex(p => p.id === product.id);
        let newProducts;
        let isNew = false;
        if (existingIndex > -1) {
            newProducts = [...handoverInfo.printedProductInfo.addedProducts];
            newProducts[existingIndex] = product;
        } else {
            newProducts = [...handoverInfo.printedProductInfo.addedProducts, product];
            isNew = true;
        }
        handleSubInfoChange('printedProductInfo', 'addedProducts', newProducts);
        setIsPrintModalOpen(false);

        // Notify about folder update
        const folderName = generatePrintFolderName(product.name, product.quantity);
        const titlePrefix = contractId ? `[${contractId}] ` : '';
        notify(
            `${titlePrefix}${isNew ? 'Đã thêm sản phẩm in' : 'Đã cập nhật sản phẩm in'}`,
            `Folder "${folderName}" ${isNew ? 'sẽ được tạo' : 'đã được cập nhật'} trên Drive.`,
            'Drive Sync',
            'success'
        );
    };

    const handleRemovePrintProduct = (productId: string) => {
        const removedProduct = handoverInfo.printedProductInfo.addedProducts.find(p => p.id === productId);
        const newProducts = handoverInfo.printedProductInfo.addedProducts.filter(p => p.id !== productId);
        handleSubInfoChange('printedProductInfo', 'addedProducts', newProducts);

        // Notify about folder removal
        if (removedProduct) {
            const folderName = generatePrintFolderName(removedProduct.name, removedProduct.quantity);
            const titlePrefix = contractId ? `[${contractId}] ` : '';
            notify(
                `${titlePrefix}Đã xóa sản phẩm in`,
                `Folder "${folderName}" sẽ được xóa khỏi Drive.`,
                'Drive Sync',
                'info'
            );
        }
    };

    const handleOpenAddModal = () => {
        setModalProps({ initialMode: 'new', initialGroup: '', upgradeFromProduct: null });
        setIsPrintModalOpen(true);
    };

    const handleOpenUpgradeModal = (product: IncludedPrintProduct, availableQty: number) => {
        // UPDATED: Use printProducts from settings
        const details = printProducts.find(p => p.id === product.productId);
        if (details) {
            setModalProps({
                initialMode: 'upgrade',
                initialGroup: normalizeGroupName(details.group) as PrintProductGroup,
                upgradeFromProduct: product,
                availableQuantity: availableQty
            });
            setIsPrintModalOpen(true);
        } else {
            alert('Không tìm thấy thông tin chi tiết của sản phẩm gốc.');
        }
    };

    const handleSetReturnDate = (date?: string) => {
        if (date) {
            handleSubInfoChange('printedProductInfo', 'returnDate', date);
        }
    };

    const smartSelectClass = "block w-full text-sm p-2 border rounded-md bg-app-card border-app text-app-primary";

    const editPricePerPhoto = surchargeRates.edit.byCategory?.[pkg.category]?.price ?? surchargeRates.edit.extraPerPhoto;


    return (
        <div ref={containerRef} className="mt-4 p-4 rounded-lg bg-sky-50 dark:bg-sky-900/20">
            <AddPrintModal
                isOpen={isPrintModalOpen}
                onClose={() => setIsPrintModalOpen(false)}
                onSave={handleAddOrUpdatePrintProduct}
                initialMode={modalProps.initialMode}
                initialGroup={modalProps.initialGroup}
                upgradeFromProduct={modalProps.upgradeFromProduct}
                availableQuantity={modalProps.availableQuantity}
            />
            <h5 className="font-semibold text-app-primary mb-3">Thông tin Bàn giao Sản phẩm</h5>
            <div className="space-y-4 p-4 bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-700">
                {/* Progress Tracker */}
                <div data-focus-id="productHandoverInfo.productHandoverStatus">
                    <ProductProgressTracker
                        currentStatus={handoverInfo.productHandoverStatus || 'Chờ chọn ảnh sửa'}
                        onStatusChange={(newStatus) => onHandoverInfoChange({ ...handoverInfo, productHandoverStatus: newStatus })}
                        hasPhysicalProducts={hasPhysicalProducts}
                        editedPhotoReturnDate={handoverInfo.editedPhotoInfo.returnDate} // Pass date
                        printedProductReturnDate={handoverInfo.printedProductInfo.returnDate} // Pass date
                        canEditProcess={isPhotoTeam} // Only Photo team can update steps 1-8
                        canFinalizeHandover={canEditPrintProducts} // Only Sale/Lễ Tân can confirm final handover
                    />
                </div>

                {/* Assigned Staff */}
                <div className="pt-4 border-t border-app">
                    <h6 className="text-sm font-semibold text-gray-600 dark:text-gray-400">Nhân sự phụ trách (Hậu kỳ)</h6>
                    <div className="mt-2 max-w-sm" data-focus-id="productHandoverInfo.assignedStaffId">
                        <SmartSearchSelect
                            value={String(handoverInfo.assignedStaffId || '')}
                            onChange={(staffId) => handleInfoChange('assignedStaffId', staffId ? Number(staffId) : undefined)}
                            options={photoTeam.map(staff => ({ value: String(staff.id), label: staff.name }))}
                            placeholder="-- Chọn nhân sự --"
                            className={smartSelectClass}
                        />
                    </div>
                </div>

                {/* Edited Photos Section */}
                <div className="pt-4 border-t border-app">
                    <h6 className="text-sm font-semibold text-gray-600 dark:text-gray-400 pb-2 mb-3">File ảnh sửa</h6>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="text-xs font-medium text-gray-500">Ngày trả file</label>
                            {isUrgentEdit && <span className="ml-2 text-xs font-bold text-red-500">Sửa gấp!</span>}
                            <input
                                data-focus-id="productHandoverInfo.editedPhotoInfo.returnDate"
                                type="date"
                                value={handoverInfo.editedPhotoInfo.returnDate || ''}
                                onChange={e => handleSubInfoChange('editedPhotoInfo', 'returnDate', e.target.value)}
                                className={`block w-full text-sm p-2 border rounded-md bg-app-card ${isUrgentEdit ? 'border-red-500' : 'border-app'} disabled:bg-gray-200 dark:disabled:bg-gray-700`}
                                disabled={isPhotoTeam}
                            />
                            {isUrgentEdit && <p className="text-xs text-red-500 mt-1">Ngày trả file sửa phải trước ngày trả ảnh in.</p>}
                        </div>
                        <div>
                            <label className="text-xs font-medium text-gray-500">Số lượng theo gói</label>
                            <p className="block w-full text-sm p-2">{pkg.productInfo.editedPhotos} ảnh</p>
                        </div>
                        <div>
                            <label className="text-xs font-medium text-gray-500">Sửa ảnh thêm</label>
                            <input data-focus-id="productHandoverInfo.editedPhotoInfo.extraEditedCount" type="number" min="0" value={handoverInfo.editedPhotoInfo.extraEditedCount || 0} onChange={e => handleSubInfoChange('editedPhotoInfo', 'extraEditedCount', Number(e.target.value))} className="block w-full text-sm p-2 border rounded-md bg-app-card border-app" placeholder="Số lượng..." />
                            <p className="text-xs text-gray-400 mt-1">Phí sửa thêm: {editPricePerPhoto.toLocaleString('vi-VN')} đ/ảnh</p>
                        </div>
                    </div>
                </div>

                {/* Printed Products Section */}
                <div className="pt-4 border-t border-app">
                    <h6 className="text-sm font-semibold text-gray-600 dark:text-gray-400 pb-2 mb-3">Sản phẩm ảnh in</h6>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-4">
                        <div className="md:col-span-1">
                            <label className="text-xs font-medium text-gray-500">Ngày trả ảnh in</label>
                            <input data-focus-id="productHandoverInfo.printedProductInfo.returnDate" type="date" value={handoverInfo.printedProductInfo.returnDate || ''} onChange={e => handleSubInfoChange('printedProductInfo', 'returnDate', e.target.value)} className="block w-full text-sm p-2 border rounded-md bg-app-card border-app disabled:bg-gray-200 dark:disabled:bg-gray-700" disabled={!hasPhysicalProducts || isPhotoTeam} />
                            {isFarApart && (engagementPickupDate || weddingPickupDate) && (
                                <div className="flex items-center flex-wrap gap-2 mt-1">
                                    <span className="text-xs text-gray-400">Gợi ý:</span>
                                    {engagementPickupDate && (
                                        <button type="button" onClick={() => handleSetReturnDate(engagementPickupDate)} className="text-xs px-2 py-0.5 bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600">
                                            Ngày lấy đồ ăn hỏi
                                        </button>
                                    )}
                                    {weddingPickupDate && engagementPickupDate !== weddingPickupDate && (
                                        <button type="button" onClick={() => handleSetReturnDate(weddingPickupDate)} className="text-xs px-2 py-0.5 bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600">
                                            Ngày lấy đồ cưới
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                        <div className="md:col-span-2">
                            <div className="space-y-4">
                                {groupedProducts.map(({ group, items }) => (
                                    <div key={group}>
                                        <p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">{group}</p>
                                        <div className="space-y-2 pl-2 border-l-2 border-gray-200 dark:border-gray-700">
                                            {items.map(p => {
                                                const availableQuantity = p.quantity - (upgradedQuantities.get(p.id) || 0);
                                                if (availableQuantity <= 0) return null;

                                                const frameOptions = parseFrameOptions(p.originalName || p.name);
                                                const isSelectionMissing = frameOptions && !p.selectedFrameCode;
                                                return (
                                                    <div key={p.id} className="flex justify-between items-center text-xs text-gray-600 dark:text-gray-400">
                                                        <div className="flex-1 flex items-center gap-2">
                                                            <span>{availableQuantity} x </span>
                                                            {/* Added Thumbnail Image */}
                                                            {(() => {
                                                                const prodDetails = printProducts.find(prod => prod.id === p.productId);
                                                                if (prodDetails && prodDetails.imageUrl) {
                                                                    return (
                                                                        <img
                                                                            src={prodDetails.imageUrl}
                                                                            alt=""
                                                                            className="w-8 h-8 object-cover rounded border border-gray-200"
                                                                        />
                                                                    );
                                                                }
                                                                return null;
                                                            })()}
                                                            {frameOptions ? (
                                                                <div className="inline-flex items-center gap-2 flex-wrap">
                                                                    <span>{(p.originalName || p.name).split('(')[0]}</span>
                                                                    <select
                                                                        value={p.selectedFrameCode || ''}
                                                                        onChange={(e) => handleFrameCodeChange(p.id, e.target.value)}
                                                                        className={`text-xs p-1 border rounded-md bg-app-card text-gray-800 dark:text-gray-200 ${isSelectionMissing ? 'border-red-500' : 'border-app'}`}
                                                                        data-focus-id={`productHandoverInfo.printedProductInfo.includedProducts.${p.id}.selectedFrameCode`}
                                                                    >
                                                                        <option value="">-- Chọn mã --</option>
                                                                        {frameOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                                                    </select>
                                                                </div>
                                                            ) : (
                                                                <span>{p.name}</span>
                                                            )}
                                                        </div>
                                                        <button type="button" onClick={() => handleOpenUpgradeModal(p, availableQuantity)} className="text-[var(--color-accent-600)] hover:underline font-semibold ml-4 disabled:text-gray-400 disabled:no-underline disabled:cursor-not-allowed" disabled={availableQuantity <= 0 || !canEditPrintProducts}>Nâng cấp</button>
                                                    </div>
                                                );
                                            })}
                                            {handoverInfo.printedProductInfo.addedProducts
                                                .filter(addedP => {
                                                    // UPDATED: Use printProducts from settings
                                                    const details = printProducts.find(ip => ip.id === addedP.productId);
                                                    return normalizeGroupName(details?.group || '') === group;
                                                })
                                                .map(p => {
                                                    const frameOptions = parseFrameOptions(p.originalName || p.name);
                                                    const isSelectionMissing = frameOptions && !p.selectedFrameCode;
                                                    return (
                                                        <div key={p.id} className="flex justify-between items-center text-xs p-1.5 bg-gray-50 dark:bg-gray-800/50 rounded-md">
                                                            <div className="flex-1 flex items-center gap-2">
                                                                <span className="text-app-primary">{p.quantity} x </span>
                                                                {/* Added Thumbnail Image for Added Products */}
                                                                {(() => {
                                                                    const prodDetails = printProducts.find(prod => prod.id === p.productId);
                                                                    if (prodDetails && prodDetails.imageUrl) {
                                                                        return (
                                                                            <img
                                                                                src={prodDetails.imageUrl}
                                                                                alt=""
                                                                                className="w-8 h-8 object-cover rounded border border-gray-200"
                                                                            />
                                                                        );
                                                                    }
                                                                    return null;
                                                                })()}
                                                                {frameOptions ? (
                                                                    <div className="inline-flex items-center gap-2 flex-wrap">
                                                                        <span>{(p.originalName || p.name).split('(')[0]}</span>
                                                                        <select
                                                                            value={p.selectedFrameCode || ''}
                                                                            onChange={(e) => handleAddedFrameCodeChange(p.id, e.target.value)}
                                                                            className={`text-xs p-1 border rounded-md bg-app-card text-gray-800 dark:text-gray-200 ${isSelectionMissing ? 'border-red-500' : 'border-app'}`}
                                                                            data-focus-id={`productHandoverInfo.printedProductInfo.addedProducts.${p.id}.selectedFrameCode`}
                                                                        >
                                                                            <option value="">-- Chọn mã --</option>
                                                                            {frameOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                                                        </select>
                                                                        <span className="text-app-primary">{p.upgradeFromId ? '(nâng cấp)' : ''}</span>
                                                                    </div>
                                                                ) : (
                                                                    <span className="text-app-primary">{p.name} {p.upgradeFromId ? '(nâng cấp)' : ''}</span>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center space-x-2">
                                                                <span className="font-mono text-green-600 font-semibold">+{p.price.toLocaleString('vi-VN')} đ</span>
                                                                {canEditPrintProducts && (
                                                                    <button type="button" onClick={() => handleRemovePrintProduct(p.id)} className="text-red-500 hover:text-red-700"><TrashIcon className="h-3 w-3" /></button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )
                                                })
                                            }
                                        </div>
                                    </div>
                                ))}
                                <div className="pt-2">
                                    {canEditPrintProducts && (
                                        <button type="button" onClick={handleOpenAddModal} className="text-sm font-semibold text-white bg-blue-500 hover:bg-blue-600 px-3 py-1.5 rounded-md shadow-sm" data-focus-id="productHandoverInfo.printedProductInfo.addMoreButton">
                                            + Thêm SP In
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                    {finalProductsList.length > 0 && (
                        <div className="mt-6 pt-4 border-t border-dashed border-gray-300 dark:border-gray-600">
                            <h6 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">Bảng Tổng Hợp Sản Phẩm In Cuối Cùng</h6>
                            <div className="overflow-x-auto rounded-md border border-gray-200 dark:border-gray-700">
                                <table className="w-full text-sm">
                                    <thead className="bg-gray-100 dark:bg-gray-800">
                                        <tr>
                                            <th className="px-3 py-2 text-left font-medium text-gray-600 dark:text-gray-300">Tên Sản phẩm</th>
                                            <th className="px-3 py-2 text-center font-medium text-gray-600 dark:text-gray-300">Số lượng</th>
                                            <th className="px-3 py-2 text-left font-medium text-gray-600 dark:text-gray-300">Ghi chú</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                        {groupedFinalProducts.map((product) => {
                                            // Find group info by ID for accuracy
                                            // UPDATED: Use printProducts from settings
                                            const details = printProducts.find(p => p.id === product.productId);
                                            const groupName = details?.group;

                                            // Check to avoid duplication if product name already contains group
                                            const shouldShowGroup = groupName && !product.name.toLowerCase().startsWith(groupName.toLowerCase());

                                            return (
                                                <tr key={product.uniqueId}>
                                                    <td className="px-3 py-2 text-gray-800 dark:text-gray-200">
                                                        {shouldShowGroup && (
                                                            <span className="font-semibold text-gray-700 dark:text-gray-300 mr-1">
                                                                {groupName}
                                                            </span>
                                                        )}
                                                        {product.name}
                                                    </td>
                                                    <td className="px-3 py-2 text-center text-gray-800 dark:text-gray-200">{product.quantity}</td>
                                                    <td className="px-3 py-2 text-gray-500 dark:text-gray-400">{product.note}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ProductHandoverSection;
