
import React, { useState, useEffect, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { Contract, PhotoSelection, AddedPrintProduct, IncludedPrintProduct, ProductProgressStatus, PrintProductGroup } from '../../../../types';

import { useSettings } from '../../../../contexts/AppContext';
import { useAuth } from '../../../../contexts/AuthContext';
import { useNotification } from '../../../../contexts/NotificationContext';
import MockDriveGallery from './MockDriveGallery';
import CostumeGallery from './CostumeGallery';
import { InventoryItem } from '../../../../types';
import { PhotoIcon, PrinterIcon, PencilSquareIcon, CloudArrowDownIcon, CheckCircleIcon, XMarkIcon, ExclamationTriangleIcon, CheckIcon, HeartIcon } from '@heroicons/react/24/outline';
import { downloadMultipleFiles, preparePhotosForShare, shareFilesToAlbum, canShareFiles } from '../../../../utils/downloadHelper';
import { googleDriveService, driveBackendProxy } from '../../../../services/googleDriveService';
import { generateDriveFolderName, DRIVE_FOLDERS, removeDiacritics, buildDrivePath, getContractBasePath, generatePrintFolderName, generatePrintSubfolders } from '../../../../utils/textUtils';
import { initialPrintProducts } from '../../../../data/pricing/printProducts';

// Helper
const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
};

interface ProductViewModalProps {
    isOpen: boolean;
    onClose: () => void;
    contract: Contract;
    onSave: (updatedContract: Contract) => void;
    initialTab?: number;
}

const ProductViewModal: React.FC<ProductViewModalProps> = ({ isOpen, onClose, contract, onSave, initialTab = 0 }) => {
    const { studioInfo, surchargeRates, printProducts: settingsPrintProducts, googleDriveInfo } = useSettings();
    const isDriveEnabled = !!(googleDriveInfo?.integration?.enabled);
    const { user } = useAuth();
    const { notify, notifyDepartment } = useNotification();

    // Derived Data
    const mainPackageItem = contract.items.find(i => i.type === 'Gói Combo');
    const packageData = mainPackageItem?.item as any; // Cast to access productInfo
    const freeEditedCount = packageData?.productInfo?.editedPhotos || 0;

    const handoverInfo = mainPackageItem?.productHandoverInfo || {
        editedPhotoInfo: {}, printedProductInfo: { includedProducts: [], addedProducts: [] }
    };

    // Permission Check
    const isCustomer = user?.team === 'Khách hàng' || user?.title === 'Khách hàng' || contract.customerInfo.email === user?.email;

    // State
    const [selectedPhotos, setSelectedPhotos] = useState<PhotoSelection[]>(
        handoverInfo.editedPhotoInfo.selectedPhotos || []
    );

    const [printSelections, setPrintSelections] = useState<Record<string, string[]>>(
        handoverInfo.printedProductInfo.printSelections || {}
    );
    const [activeProductId, setActiveProductId] = useState<string | null>(null);
    const [activeGroupKey, setActiveGroupKey] = useState<string | null>(null);

    // --- COSTUME GALLERY LOGIC (MOCK GLOBAL STATE) ---
    const [costumeItems, setCostumeItems] = useState<InventoryItem[]>([]);

    // Extra Fee Waive State
    const [isExtraFeeWaived, setIsExtraFeeWaived] = useState(false);

    // Initialize Mock Costumes (Simulate fetching from DB)
    useEffect(() => {
        const STORAGE_KEY = 'mock_inventory_costumes';
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved) {
            setCostumeItems(JSON.parse(saved));
        } else {
            // Generate Mock Data if empty
            const mocks: InventoryItem[] = Array.from({ length: 20 }).map((_, i) => ({
                id: `COSTUME-${i + 1}`,
                name: i < 10 ? `Váy Cưới Luxury ${i + 1}` : `Vest Cao Cấp ${i - 9}`,
                category: i < 10 ? 'Trang phục' : 'Trang phục',
                subCategory: i < 10 ? 'Váy cưới' : 'Vest',
                groupSku: `VC-LUX-${i + 1}`,
                imageUrl: `https://images.unsplash.com/photo-${i < 10 ? '1594552072238-b8a337eda7b9' : '1593030761757-71bd90cb22e4'}?auto=format&fit=crop&w=800&q=80`,
                rentalPrice: 2000000 + (i * 100000),
                variants: [
                    { id: `v-${i}-s`, size: 'S', quantity: 1, location: 'Kho 1', status: 'Sẵn sàng', pieces: [] },
                    { id: `v-${i}-m`, size: 'M', quantity: 1, location: 'Kho 1', status: 'Sẵn sàng', pieces: [] }
                ],
                usageHistory: { past: [], future: [] },
                details: { costPrice: 1000000, supplierId: 'SUP1' },
                editHistory: [],
                likes: [] // Initialize likes
            }));
            setCostumeItems(mocks);
        }
    }, []);

    // Save to LocalStorage whenever items change (Simulate DB update)
    useEffect(() => {
        if (costumeItems.length > 0) {
            localStorage.setItem('mock_inventory_costumes', JSON.stringify(costumeItems));
        }
    }, [costumeItems]);

    const handleCostumeLike = (itemId: string) => {
        setCostumeItems(prev => prev.map(item => {
            if (item.id !== itemId) return item;

            const existingLikeIndex = item.likes?.findIndex(l => l.contractId === contract.id);
            let newLikes = item.likes ? [...item.likes] : [];

            if (existingLikeIndex !== undefined && existingLikeIndex !== -1) {
                // Unlike
                newLikes.splice(existingLikeIndex, 1);
            } else {
                // Like
                newLikes.push({
                    contractId: contract.id,
                    zaloGroup: contract.zaloGroup?.name || 'Khách hàng',
                    timestamp: new Date().toISOString()
                });
            }

            return { ...item, likes: newLikes };
        }));
    };

    const [editedTabPhotos, setEditedTabPhotos] = useState<any[]>([]); // All photos in edited tab
    const [selectedEditedPhotos, setSelectedEditedPhotos] = useState<string[]>([]); // Selected for local download action

    const [activeTab, setActiveTab] = useState(initialTab);

    // Fee Calculation Logic
    const diff = selectedPhotos.length - (freeEditedCount || 0);
    const rate = surchargeRates.edit.extraPerPhoto || 0;
    // Calculate fee only if diff > 0
    const calculatedFee = diff > 0 ? diff * rate : 0;
    const finalExtraFee = isExtraFeeWaived ? 0 : calculatedFee;
    const [simulationConfig, setSimulationConfig] = useState<{
        isOpen: boolean;
        contractId: string;
        photoCount: number;
        onComplete: () => void;
        // Extended fields for dynamic script
        foundPhotos?: { name: string }[];
        notFoundCodes?: string[];
        status?: 'ok' | 'missing' | 'excess';
        diff?: number;
        estimatedExtraFee?: number;
        freeEditedCount?: number;
        customerName?: string; // For folder path display
        zaloGroupName?: string; // For folder naming
    } | null>(null);

    // Sync tab when reopening or prop changes
    useEffect(() => {
        if (isOpen) {
            setActiveTab(initialTab);

            // AUTO-SCAN LOGIC: Check Edited Folder when modal opens
            // GUARDED: Only run if Drive integration is enabled
            // If Drive is OFF, all progress must be updated manually.
            const checkEditedFolder = async () => {
                if (!isDriveEnabled) return; // Skip auto-scan when Drive is not configured
                if (!contract) return;
                const handoverInfo = contract.items.find(i => i.type === 'Gói Combo')?.productHandoverInfo;
                if (!handoverInfo) return;

                const currentStatus = handoverInfo.productHandoverStatus;

                // Only auto-scan if in 'Waiting for Edit' status
                if (currentStatus === 'Đã chọn ảnh sửa (Chờ sửa)') {
                    const requiredCount = handoverInfo.editedPhotoInfo.selectedPhotos?.length || 0;

                    if (requiredCount > 0) {
                        console.log('System Auto-scan: Checking Edited Folder...');

                        // Simulate API delay
                        await new Promise(r => setTimeout(r, 1500));

                        const updatedContract = JSON.parse(JSON.stringify(contract)) as Contract;
                        const targetItem = updatedContract.items.find((i: any) => i.type === 'Gói Combo');

                        if (targetItem && targetItem.productHandoverInfo?.productHandoverStatus === 'Đã chọn ảnh sửa (Chờ sửa)') {
                            const newStatus = 'Đã sửa (Chờ kiểm tra)';
                            targetItem.productHandoverInfo.productHandoverStatus = newStatus;

                            if (!targetItem.productHandoverInfo.progressHistory) targetItem.productHandoverInfo.progressHistory = [];
                            targetItem.productHandoverInfo.progressHistory.push({
                                status: newStatus,
                                date: new Date().toISOString(),
                                user: 'System (Auto-Scan)'
                            });

                            updatedContract.editHistory.push({
                                date: new Date().toISOString(),
                                user: 'System (Auto-Scan)',
                                team: 'System',
                                field: 'Tiến độ sản phẩm',
                                oldValue: 'Đã chọn ảnh sửa (Chờ sửa)',
                                newValue: `${newStatus} - Auto Scan: Found ${requiredCount} edited files`
                            });

                            onSave(updatedContract);
                            notifyDepartment({
                                title: 'Đã cập nhật tiến độ',
                                message: `Hệ thống quét thấy ${requiredCount} ảnh đã sửa.`,
                                department: 'Photo',
                                action: 'progress_updated',
                                type: 'info',
                                link: `hop-dong#id=${contract.id}&focus=productHandoverInfo`
                            });
                        }
                    }
                }
            };

            // Run check with a small delay to allow UI to settle
            const timer = setTimeout(checkEditedFolder, 1000);
            return () => clearTimeout(timer);
        }
    }, [isOpen, initialTab]); // Only run on OPEN (re-open) or tab change, but mainly OPEN.

    /* 
       Note: We removed [contract] from dependency array to avoid infinite loop if onSave updates contract.
       This check should primarily happen when the user opens the modal to "Check progress".
    */

    // Filter Logic for Print Tab
    const printProducts = useMemo(() => {
        const info = handoverInfo.printedProductInfo;
        const added = info.addedProducts || [];
        const included = info.includedProducts || [];

        // Count upgrades
        const upgradedQuantities = new Map<string, number>();
        added.forEach(p => {
            if (p.upgradeFromId) {
                upgradedQuantities.set(p.upgradeFromId, (upgradedQuantities.get(p.upgradeFromId) || 0) + p.quantity);
            }
        });

        // Filter included items that are fully upgraded
        const filteredIncluded = included.map(p => {
            const upgradedCount = upgradedQuantities.get(p.id) || 0;
            const remaining = p.quantity - upgradedCount;
            if (remaining <= 0) return null;
            return { ...p, quantity: remaining };
        }).filter(Boolean) as IncludedPrintProduct[];

        return [
            ...filteredIncluded,
            ...added
        ];
    }, [handoverInfo]);

    const groupedPrintProducts = useMemo(() => {
        const grouped = printProducts.reduce((acc, p) => {
            const key = (p.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            if (!key) return acc;
            if (!acc[key]) {
                // Determine Category
                const detail = settingsPrintProducts.find(ip => ip.id === p.productId);
                const category = detail ? detail.group : 'Khác';

                acc[key] = {
                    key,
                    category,
                    name: p.name,
                    size: p.size,
                    material: p.material,
                    totalQuantity: 0,
                    productIds: [],
                    folderName: generatePrintFolderName(p.name, 1) // Generic name base
                };
            }
            acc[key].totalQuantity += (p.quantity || 1);
            acc[key].productIds.push(p.id);
            return acc;
        }, {} as Record<string, any>);
        return Object.values(grouped);
    }, [printProducts]);

    // Calculate Fees
    const extraFee = useMemo(() => {
        const selectedCount = selectedPhotos.length;
        if (selectedCount <= freeEditedCount) return 0;

        const extraCount = selectedCount - freeEditedCount;

        // Determine rate
        let rate = surchargeRates.edit.extraPerPhoto;
        // Try to find category rate
        const category = (packageData as any)?.category;
        if (category && surchargeRates.edit.byCategory?.[category]) {
            rate = surchargeRates.edit.byCategory[category]!.price;
        }

        return extraCount * rate;
    }, [selectedPhotos.length, freeEditedCount, surchargeRates, packageData]);

    const handlePhotoSelect = (photo: { id: string; name: string; url: string; downloadUrl?: string }) => {
        setSelectedPhotos(prev => {
            const exists = prev.find(p => p.id === photo.id);
            if (exists) {
                return prev.filter(p => p.id !== photo.id);
            } else {
                return [...prev, { ...photo }];
            }
        });
    };

    const handleNoteChange = (id: string, note: string) => {
        setSelectedPhotos(prev => prev.map(p => p.id === id ? { ...p, notes: note } : p));
    };

    const handlePrintSelect = (productId: string, photoId: string) => {
        setPrintSelections(prev => {
            const current = prev[productId] || [];
            if (current.includes(photoId)) {
                return { ...prev, [productId]: current.filter(id => id !== photoId) };
            } else {
                return { ...prev, [productId]: [...current, photoId] };
            }
        });
    };

    const handleSave = () => {
        if (!mainPackageItem) return;

        // Clone contract
        const updatedContract = JSON.parse(JSON.stringify(contract)) as Contract;
        const targetItem = updatedContract.items.find(i => i.id === mainPackageItem.id);

        if (targetItem) {
            if (!targetItem.productHandoverInfo) targetItem.productHandoverInfo = {} as any;

            // Update Edited Info
            targetItem.productHandoverInfo!.editedPhotoInfo = {
                ...targetItem.productHandoverInfo!.editedPhotoInfo,
                selectedPhotos: selectedPhotos,
                extraFee: extraFee,
                likedPhotoIds: likedPhotos,
                downloadedPhotoIds: downloadedPhotos
            };

            // Update Print Info
            targetItem.productHandoverInfo!.printedProductInfo = {
                ...targetItem.productHandoverInfo!.printedProductInfo,
                printSelections: printSelections
            };

            const prevHandoverStatus = targetItem.productHandoverInfo!.productHandoverStatus;

            // --- AUTO ADVANCE LOGIC ---
            // GUARDED: Only auto-advance if Drive integration is enabled
            // If Drive is OFF, photos are saved but progress status is NOT changed automatically.
            if (
                isDriveEnabled &&
                selectedPhotos.length > 0 &&
                (prevHandoverStatus === 'Đã gửi ảnh gốc (Chờ chọn ảnh sửa)' || !prevHandoverStatus)
            ) {
                const newStatus: ProductProgressStatus = 'Đã chọn ảnh sửa (Chờ sửa)';
                targetItem.productHandoverInfo!.productHandoverStatus = newStatus;

                // SIMULATION TERMINAL LOGIC
                // Only run if status changed to 'Đã chọn ảnh sửa (Chờ sửa)'
                const isSelectionPhase = newStatus === 'Đã chọn ảnh sửa (Chờ sửa)';
                if (isSelectionPhase) {
                    setSimulationConfig({
                        isOpen: true,
                        contractId: contract.id,
                        photoCount: selectedPhotos.length,
                        customerName: contract.customerInfo.name,
                        zaloGroupName: contract.zaloGroup?.name,
                        onComplete: () => {
                            // ACTUAL SAVE LOGIC AFTER SIMULATION
                            if (!targetItem.productHandoverInfo!.progressHistory) targetItem.productHandoverInfo!.progressHistory = [];
                            targetItem.productHandoverInfo!.progressHistory.push({
                                status: newStatus,
                                date: new Date().toISOString(),
                                user: user ? user.name : 'Khách hàng' // Explicit 'Khách hàng'
                            });

                            // Generate Number List String
                            const selectedNumbers = selectedPhotos.map((p: any) => p.name.replace(/\D/g, '')).filter((n: string) => n).join(', ');
                            const historyNote = `[${selectedNumbers}]`;

                            updatedContract.editHistory.push({
                                date: new Date().toISOString(),
                                user: user ? user.name : 'System',
                                team: user?.team || 'System',
                                field: 'Tiến độ sản phẩm',
                                oldValue: prevHandoverStatus || '...',
                                newValue: `${newStatus} (Auto) - Ghi chú: ${historyNote}`
                            });

                            // Also history for selection count if not added yet (Simulated below)


                            onSave(updatedContract);

                            // ★ FIRE-AND-FORGET: Copy selected photos from Raw → chon raw
                            if (contract.driveFolderId && selectedPhotos.length > 0) {
                                const photoNames = selectedPhotos.map(p => p.name);
                                const useServiceAccount = !!googleDriveInfo?.serviceAccountKey;

                                if (useServiceAccount) {
                                    driveBackendProxy.copyToChonRaw(contract.driveFolderId, photoNames)
                                        .then(result => { if (result.copied > 0) console.log(`[Drive SA] Copied ${result.copied} file(s) to chon raw`); })
                                        .catch(err => console.error('[Drive SA] Copy to chon raw failed:', err));
                                } else if (googleDriveInfo?.integration?.apiKey && googleDriveInfo?.integration?.clientId) {
                                    googleDriveService.copyPhotosFromRawToChonRaw(
                                        contract.driveFolderId,
                                        photoNames,
                                        googleDriveInfo.integration.apiKey,
                                        googleDriveInfo.integration.clientId
                                    ).then(result => {
                                        if (result.copied > 0) console.log(`[Drive] Copied ${result.copied} file(s) to chon raw`);
                                    }).catch(err => console.error('[Drive] Copy to chon raw failed:', err));
                                }
                            }

                            onClose();
                            const timeNow = new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
                            notifyDepartment({
                                title: `[${contract.id}] ${newStatus}`,
                                message: `Cập nhật bởi: ${user?.name || 'Khách hàng'} | ${timeNow}`,
                                department: 'Photo',
                                action: 'progress_updated',
                                type: 'success',
                                link: `hop-dong#id=${contract.id}&focus=productHandoverInfo`
                            });
                        }
                    });
                    return; // STOP execution, wait for simulation
                }

                targetItem.productHandoverInfo!.productHandoverStatus = newStatus;

                if (!targetItem.productHandoverInfo!.progressHistory) targetItem.productHandoverInfo!.progressHistory = [];
                targetItem.productHandoverInfo!.progressHistory.push({
                    status: newStatus,
                    date: new Date().toISOString(),
                    user: user ? user.name : 'Khách hàng'
                });

                const selectedNumbers = selectedPhotos.map(p => p.name.replace(/\D/g, '')).filter(n => n).join(', ');

                updatedContract.editHistory.push({
                    date: new Date().toISOString(),
                    user: user ? user.name : 'System',
                    team: user?.team || 'System',
                    field: 'Tiến độ sản phẩm',
                    oldValue: prevHandoverStatus || '...',
                    newValue: `${newStatus} (Auto) - DS: ${selectedNumbers}`
                });
            }

            // 2. Print Photos: If all products have selected photos
            const allPrintProducts = [
                ...(handoverInfo.printedProductInfo.includedProducts || []),
                ...(handoverInfo.printedProductInfo.addedProducts || [])
            ];

            const totalRequired = allPrintProducts.reduce((sum, p) => sum + (p.quantity || 0), 0);

            let isPrintSelectionComplete = true;
            if (allPrintProducts.length === 0) isPrintSelectionComplete = false;

            allPrintProducts.forEach(p => {
                const selectedForThisProduct = printSelections[p.id]?.length || 0;
                if (selectedForThisProduct < p.quantity) {
                    isPrintSelectionComplete = false;
                }
            });

            if (
                isDriveEnabled &&
                isPrintSelectionComplete &&
                allPrintProducts.length > 0 &&
                (prevHandoverStatus === 'Đã sửa (Chờ kiểm tra)' ||
                    prevHandoverStatus === 'Đã chọn ảnh sửa (Chờ sửa)' ||
                    prevHandoverStatus === 'Sửa OK (Chờ chọn, gửi in)')
            ) {
                // Trigger Print Copy Simulation
                // Trigger Print Copy Simulation
                // Prepare Products with Category for Folder Generation
                const included = handoverInfo.printedProductInfo?.includedProducts || [];
                const added = handoverInfo.printedProductInfo?.addedProducts || [];

                const allForGen = [
                    ...included.map(p => ({
                        name: p.name,
                        quantity: p.quantity,
                        category: settingsPrintProducts.find(ip => ip.id === p.id)?.group
                    })),
                    ...added.map(p => ({
                        name: p.name,
                        quantity: p.quantity,
                        category: settingsPrintProducts.find(ip => ip.id === p.productId)?.group
                    }))
                ];

                const targetFolders = generatePrintSubfolders(allForGen);

                // Calculate total count
                let totalPrintCount = 0;
                allPrintProducts.forEach(p => {
                    const count = printSelections[p.id]?.length || 0;
                    totalPrintCount += count;
                });

                setSimulationConfig({
                    isOpen: true,
                    simulationType: 'print_copy',
                    contractId: contract.id,
                    photoCount: totalPrintCount,
                    targetFolders: targetFolders, // Use targetFolders instead of createdFolders
                    customerName: contract.customerInfo.name,
                    zaloGroupName: contract.zaloGroup?.name,
                    onComplete: () => {
                        const newStatus: ProductProgressStatus = 'Đã chọn ảnh in (Chờ in)'; // New Status as per inference
                        targetItem.productHandoverInfo!.productHandoverStatus = newStatus;

                        if (!targetItem.productHandoverInfo!.progressHistory) targetItem.productHandoverInfo!.progressHistory = [];
                        targetItem.productHandoverInfo!.progressHistory.push({
                            status: newStatus,
                            date: new Date().toISOString(),
                            user: user ? user.name : 'Khách hàng'
                        });

                        updatedContract.editHistory.push({
                            date: new Date().toISOString(),
                            user: user ? user.name : 'System',
                            team: user?.team || 'System',
                            field: 'Tiến độ sản phẩm',
                            oldValue: prevHandoverStatus || '...',
                            newValue: `${newStatus} (Auto Print Selection)`
                        });

                        onSave(updatedContract);
                        const timeNow = new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
                        notifyDepartment({
                            title: `[${contract.id}] Đã chọn ảnh in`,
                            message: `Người chọn: ${user?.name || 'Khách hàng'} | ${timeNow}`,
                            department: 'Photo',
                            action: 'progress_updated',
                            type: 'success',
                            link: `hop-dong#id=${contract.id}&focus=productHandoverInfo`
                        });
                        onClose();
                    }
                });
                return; // Stop and wait for simulation
            }


            // Add history entry if changed
            if (selectedPhotos.length !== (handoverInfo.editedPhotoInfo.selectedPhotos?.length || 0)) {
                updatedContract.editHistory.push({
                    date: new Date().toISOString(),
                    user: user ? user.name : 'Khách hàng', // Explicit 'Khách hàng'
                    team: 'Client',
                    field: 'Chọn ảnh sửa',
                    oldValue: `${handoverInfo.editedPhotoInfo.selectedPhotos?.length || 0} ảnh`,
                    newValue: `${selectedPhotos.length} ảnh (Phí thêm: ${formatCurrency(extraFee)})`
                });

                // Notify Staff
                notify(
                    'Khách hàng cập nhật chọn ảnh',
                    `Hợp đồng ${contract.id}: Khách hàng đã chọn ${selectedPhotos.length} ảnh sửa.`,
                    'Hợp đồng',
                    'success',
                    `/contracts?id=${contract.id}&tab=history`
                );
            }

            onSave(updatedContract);

            // ★ FIRE-AND-FORGET: Copy selected photos from Raw → chon raw
            if (selectedPhotos.length > 0 && contract.driveFolderId) {
                const photoNames = selectedPhotos.map(p => p.name);
                const useServiceAccount = !!googleDriveInfo?.serviceAccountKey;

                if (useServiceAccount) {
                    driveBackendProxy.copyToChonRaw(contract.driveFolderId, photoNames)
                        .then(result => { if (result.copied > 0) console.log(`[Drive SA] Copied ${result.copied} file(s) to chon raw`); })
                        .catch(err => console.error('[Drive SA] Copy to chon raw failed:', err));
                } else if (googleDriveInfo?.integration?.apiKey && googleDriveInfo?.integration?.clientId) {
                    googleDriveService.copyPhotosFromRawToChonRaw(
                        contract.driveFolderId,
                        photoNames,
                        googleDriveInfo.integration.apiKey,
                        googleDriveInfo.integration.clientId
                    ).then(result => {
                        if (result.copied > 0) console.log(`[Drive] Copied ${result.copied} file(s) to chon raw`);
                    }).catch(err => console.error('[Drive] Copy to chon raw failed:', err));
                }
            }

            onClose();
        }
    };

    // State for Original Tab
    const [originalTabPhotos, setOriginalTabPhotos] = useState<any[]>([]); // To support fast selection
    const [isFastSelectOpen, setIsFastSelectOpen] = useState(false);
    const [showSelectedList, setShowSelectedList] = useState(false);

    // Filter & Like State
    const [likedPhotos, setLikedPhotos] = useState<string[]>(
        handoverInfo.editedPhotoInfo.likedPhotoIds || []
    );
    const [downloadedPhotos, setDownloadedPhotos] = useState<string[]>(
        handoverInfo.editedPhotoInfo.downloadedPhotoIds || []
    );
    const [savingToAlbum, setSavingToAlbum] = useState<{
        phase: 'idle' | 'loading' | 'ready';
        current: number;
        total: number;
        cachedFiles: File[];
    }>({ phase: 'idle', current: 0, total: 0, cachedFiles: [] });
    const [zipProgress, setZipProgress] = useState<{ active: boolean; text: string }>({ active: false, text: '' });
    const [filterMode, setFilterMode] = useState<'all' | 'liked' | 'selected' | 'downloaded'>('all');

    // --- ADVANCED SMART PARSER LOGIC ---
    const parseSmartInput = (input: string) => {
        const rawTokens = input.split(/[\s,./\n]+/).filter(s => s.trim().length > 0);
        const parsedCodes: { original: string; code: string; index: number }[] = [];

        rawTokens.forEach((token, idx) => {
            const digits = token.replace(/\D/g, '');
            if (digits.length >= 4) {
                parsedCodes.push({ original: token, code: digits.slice(-4), index: idx });
            }
        });
        return parsedCodes;
    };

    // Sub-component for Fast Select (Inline for access to handleFastSelect & state)
    const FastSelectModalInternal = () => {
        const [input, setInput] = useState('');
        const [analysis, setAnalysis] = useState<{
            validCodes: string[];
            duplicates: Record<string, number>; // code -> count
            duplicateGroups: string[][]; // Array of [code, code] for UI
            foundPhotos: any[];
            notFoundCodes: string[];
            totalSelected: number;
            status: 'ok' | 'missing' | 'excess';
            diff: number;
            estimatedExtraFee: number;
        } | null>(null);

        // Calculate visual colors for duplicates
        const getDupColor = (code: string) => {
            if (!analysis?.duplicates[code] || analysis.duplicates[code] < 2) return '';
            // Generate a consistent color based on code
            const colors = ['bg-red-100 text-red-700', 'bg-yellow-100 text-yellow-700', 'bg-purple-100 text-purple-700', 'bg-indigo-100 text-indigo-700', 'bg-pink-100 text-pink-700'];
            const hash = code.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
            return colors[hash % colors.length];
        };

        useEffect(() => {
            if (!input.trim()) {
                setAnalysis(null);
                return;
            }

            const parsed = parseSmartInput(input);
            const codes = parsed.map(p => p.code);

            // Check Duplicates in Input
            const duplicates: Record<string, number> = {};
            codes.forEach(c => { duplicates[c] = (duplicates[c] || 0) + 1; });

            // Removing duplicates from the SELECTION list (User selects distinct photos)
            const distinctCodes = Array.from(new Set(codes));

            // Match against Database (originalTabPhotos)
            const foundPhotos: any[] = [];
            const notFoundCodes: string[] = [];

            distinctCodes.forEach(code => {
                // Match Logic: Last 4 digits match
                const match = originalTabPhotos.find(p => {
                    const pDigits = p.name.replace(/\D/g, '');
                    return pDigits.endsWith(code);
                });

                if (match) {
                    foundPhotos.push(match);
                } else {
                    notFoundCodes.push(code);
                }
            });

            // Financial & Limit Logic
            const totalSelected = foundPhotos.length;
            const limit = freeEditedCount;
            const diff = totalSelected - limit;

            let status: 'ok' | 'missing' | 'excess' = 'ok';
            if (diff > 0) status = 'excess';
            else if (diff < 0) status = 'missing';

            // Extra Fee
            let extraFeeEst = 0;
            if (diff > 0) {
                let rate = surchargeRates.edit.extraPerPhoto;
                const category = (packageData as any)?.category;
                if (category && surchargeRates.edit.byCategory?.[category]) {
                    rate = surchargeRates.edit.byCategory[category]!.price;
                }
                extraFeeEst = diff * rate;
            }

            setAnalysis({
                validCodes: distinctCodes,
                duplicates,
                duplicateGroups: [], // Simplify
                foundPhotos,
                notFoundCodes,
                totalSelected,
                status,
                diff,
                estimatedExtraFee: extraFeeEst
            });

        }, [input, originalTabPhotos, freeEditedCount, surchargeRates, packageData]);

        const handleConfirm = () => {
            if (!analysis) return;
            const selectedApiPhotos = analysis.foundPhotos.map(p => ({
                id: p.id, name: p.name, url: p.thumbnailLink || p.url, downloadUrl: p.webContentLink
            }));

            // Trigger simulation with analysis data
            setSimulationConfig({
                isOpen: true,
                contractId: contract.id,
                photoCount: selectedApiPhotos.length,
                foundPhotos: analysis.foundPhotos.map(p => ({ name: p.name })),
                notFoundCodes: analysis.notFoundCodes,
                status: analysis.status,
                diff: analysis.diff,
                estimatedExtraFee: analysis.estimatedExtraFee,
                freeEditedCount: freeEditedCount,
                customerName: contract.customerInfo.name,
                zaloGroupName: contract.zaloGroup?.name,
                onComplete: () => {
                    setSelectedPhotos(selectedApiPhotos);
                    setIsFastSelectOpen(false);

                    // Update contract and save
                    const updatedContract = { ...contract };
                    const targetItem = updatedContract.items.find(i => i.type === 'Gói Combo');
                    if (targetItem && targetItem.productHandoverInfo) {
                        // Only auto-advance status if Drive integration is enabled
                        if (isDriveEnabled) {
                            targetItem.productHandoverInfo.productHandoverStatus = 'Đã chọn ảnh sửa (Chờ sửa)';
                        }
                        targetItem.productHandoverInfo.editedPhotoInfo.selectedPhotos = selectedApiPhotos;
                    }

                    onSave(updatedContract);
                    const statusMsg = isDriveEnabled ? ' và cập nhật trạng thái "Chờ sửa"' : ' (Tiến trình cần cập nhật thủ công)';
                    notify(`[${contract.id}] Cập nhật chọn ảnh`, `Đã chọn ${selectedApiPhotos.length} ảnh${statusMsg}.`, 'Hợp đồng', 'success');
                    onClose(); // Close modal
                }
            });
        };

        return (
            <div className="fixed inset-0 z-[1200] bg-black/50 flex items-center justify-center p-4">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl p-6 flex flex-col max-h-[90vh]">
                    <div className="flex justify-between items-start mb-4">
                        <div>
                            <h3 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                                Phân tích & Chọn ảnh thông minh (AI)
                            </h3>
                            <p className="text-xs text-gray-500 mt-1">
                                Hỗ trợ nhập liệu tự do: <code>SSt4751.JPG, 854124, /45151...</code> (Tự lọc 4 số cuối)
                            </p>
                        </div>
                        <button onClick={() => setIsFastSelectOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
                    </div>

                    <div className="flex gap-4 flex-1 min-h-0">
                        {/* INPUT COLUMN */}
                        <div className="w-1/2 flex flex-col">
                            <label className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Dán danh sách mã / Tên file:</label>
                            <textarea
                                className="flex-1 w-full border rounded p-3 font-mono text-sm bg-gray-50 dark:bg-gray-900 border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 leading-relaxed resize-none"
                                placeholder={`Ví dụ:\nDSC_9821.jpg\nSST854124\n/45151\n...`}
                                value={input}
                                onChange={e => setInput(e.target.value)}
                            />
                        </div>

                        {/* ANALYSIS COLUMN */}
                        <div className="w-1/2 flex flex-col overflow-y-auto pr-2 custom-scrollbar">
                            {!analysis ? (
                                <div className="flex-1 flex flex-col items-center justify-center text-gray-400 text-center border-2 border-dashed border-gray-100 rounded-lg">
                                    <CloudArrowDownIcon className="w-12 h-12 mb-2 opacity-50" />
                                    <p className="text-sm">Đang chờ dữ liệu...</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {/* STATUS CARD */}
                                    <div className={`p-4 rounded-lg border-l-4 shadow-sm ${analysis.status === 'ok' ? 'bg-green-50 border-green-500 text-green-800' :
                                        analysis.status === 'missing' ? 'bg-orange-50 border-orange-500 text-orange-800' :
                                            'bg-purple-50 border-purple-500 text-purple-800'
                                        }`}>
                                        <div className="flex justify-between items-center mb-1">
                                            <span className="font-bold text-lg uppercase">
                                                {analysis.status === 'ok' ? '✅ Đủ số lượng' :
                                                    analysis.status === 'missing' ? '⚠️ Chọn Thiếu' :
                                                        '⚡ Chọn Thừa (Sẽ tính phí)'}
                                            </span>
                                            <span className="font-mono text-xl font-bold">{analysis.totalSelected}/{freeEditedCount}</span>
                                        </div>
                                        <p className="text-sm opacity-90">
                                            {analysis.status === 'ok' ? `Đã khớp hoàn toàn với gói (${freeEditedCount} ảnh).` :
                                                analysis.status === 'missing' ? `Đang chọn thiếu ${Math.abs(analysis.diff)} ảnh so với gói.` :
                                                    `Vượt quá ${analysis.diff} ảnh. Phí dự kiến: +${formatCurrency(analysis.estimatedExtraFee)}`}
                                        </p>
                                    </div>

                                    {/* DUPLICATES ALERT */}
                                    {(Object.values(analysis.duplicates) as number[]).some(c => c > 1) && (
                                        <div className="bg-yellow-50 border border-yellow-200 rounded p-3 text-xs">
                                            <strong className="text-yellow-700 block mb-1">Phát hiện mã trùng lặp:</strong>
                                            <div className="flex flex-wrap gap-1">
                                                {(Object.entries(analysis.duplicates) as [string, number][]).filter(([, c]) => c > 1).map(([code, count]) => (
                                                    <span key={code} className={`px-1.5 py-0.5 rounded font-mono font-bold border ${getDupColor(code)}`}>
                                                        {code} (x{count})
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* NOT FOUND ALERT */}
                                    {analysis.notFoundCodes.length > 0 && (
                                        <div className="bg-red-50 border border-red-200 rounded p-3 text-xs">
                                            <strong className="text-red-700 block mb-1">Không tìm thấy mã ({analysis.notFoundCodes.length}):</strong>
                                            <p className="font-mono text-red-600 break-all leading-normal">{analysis.notFoundCodes.join(', ')}</p>
                                        </div>
                                    )}

                                    {/* RESULT LIST PREVIEW (Compact) */}
                                    <div>
                                        <h5 className="text-xs font-bold text-gray-500 uppercase mb-2">Danh sách tìm thấy ({analysis.foundPhotos.length})</h5>
                                        <div className="grid grid-cols-4 gap-2">
                                            {analysis.foundPhotos.map(p => (
                                                <div key={p.id} className="relative group aspect-square bg-gray-100 rounded overflow-hidden border border-gray-200">
                                                    <img src={p.thumbnailLink} alt="" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                                                    <div className="absolute inset-x-0 bottom-0 bg-black/60 text-white text-[10px] text-center py-0.5 truncate px-1">
                                                        {p.name}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* FOOTER ACTIONS */}
                    <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center bg-white dark:bg-gray-800">
                        <button onClick={() => setIsFastSelectOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium">
                            Hủy / Chọn lại
                        </button>

                        <div className="flex gap-3 items-center">
                            {analysis && analysis.status === 'missing' && (
                                <span className="text-xs text-orange-600 italic mr-2">
                                    Xác nhận sẽ chọn ít hơn gói?
                                </span>
                            )}
                            <button
                                onClick={handleConfirm}
                                disabled={!analysis || analysis.totalSelected === 0}
                                className={`px-6 py-2 rounded-lg font-bold text-white shadow-md transition-all flex items-center gap-2
                                    ${!analysis || analysis.totalSelected === 0 ? 'bg-gray-300 cursor-not-allowed' :
                                        analysis.status === 'excess' ? 'bg-purple-600 hover:bg-purple-700' :
                                            'bg-blue-600 hover:bg-blue-700'}
                                `}
                            >
                                <CheckCircleIcon className="w-5 h-5" />
                                {analysis?.status === 'excess' ? 'Xác nhận & Tính phí' : 'Xác nhận chọn'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    // Handler for Edited Tab Selection (Just for local download state)
    const handleEditedPhotoSelect = (photo: { id: string }) => {
        setSelectedEditedPhotos(prev => {
            if (prev.includes(photo.id)) {
                return prev.filter(id => id !== photo.id);
            } else {
                return [...prev, photo.id];
            }
        });
    };

    // Print Selection Handlers
    const handlePrintIncrement = (productId: string, photoId: string) => {
        setPrintSelections(prev => {
            const current = prev[productId] || [];
            return {
                ...prev,
                [productId]: [...current, photoId]
            };
        });
    };

    const handlePrintDecrement = (productId: string, photoId: string) => {
        setPrintSelections(prev => {
            const current = prev[productId] || [];
            const idx = current.indexOf(photoId);
            if (idx === -1) return prev;

            const newSelection = [...current];
            newSelection.splice(idx, 1);

            return {
                ...prev,
                [productId]: newSelection
            };
        });
    };

    const handleGroupPrintIncrement = (groupKey: string, photoId: string) => {
        const group = groupedPrintProducts.find(g => g.key === groupKey);
        if (!group) return;
        const targetPid = group.productIds.find(pid => {
            const currentCount = (printSelections[pid] || []).length;
            const pDetail = printProducts.find(p => p.id === pid);
            return currentCount < (pDetail?.quantity || 1);
        });
        if (targetPid) handlePrintIncrement(targetPid, photoId);
    };

    const handleGroupPrintDecrement = (groupKey: string, photoId: string) => {
        const group = groupedPrintProducts.find(g => g.key === groupKey);
        if (!group) return;
        for (const pid of group.productIds) {
            if ((printSelections[pid] || []).includes(photoId)) {
                handlePrintDecrement(pid, photoId);
                return;
            }
        }
    };

    const handleLikeToggle = (photo: { id: string }) => {
        // PERMISSION CHECK: Only customers can toggle likes
        if (!isCustomer) return;

        setLikedPhotos(prev => {
            if (prev.includes(photo.id)) return prev.filter(id => id !== photo.id);
            return [...prev, photo.id];
        });
    };

    // Render Helpers
    const renderTabButton = (index: number, label: string, icon: React.ReactNode) => (
        <button
            onClick={() => setActiveTab(index)}
            className={`
                flex items-center gap-2 px-6 py-3 border-b-2 font-medium transition-colors
                ${activeTab === index
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                }
            `}
        >
            {icon}
            {label}
        </button>
    );

    if (!isOpen) return null;

    return ReactDOM.createPortal(
        <div className="fixed inset-0 z-[9999] bg-black flex items-center justify-center">
            {simulationConfig && simulationConfig.isOpen && (
                <DriverSimulationOverlay
                    config={simulationConfig}
                    onClose={() => setSimulationConfig(null)}
                />
            )}
            {isFastSelectOpen && <FastSelectModalInternal />}
            <div className="bg-white dark:bg-gray-900 w-full h-full rounded-none shadow-2xl flex flex-col overflow-hidden">
                {/* Header */}
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-white dark:bg-gray-900">
                    <div>
                        <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                            Xem Sản Phẩm
                        </h2>
                        <p className="text-sm text-gray-500">{contract.id} - {contract.customerInfo.name}</p>
                    </div>
                    <div className="flex gap-3">
                        <button onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 rounded-lg">
                            Đóng
                        </button>
                        <button
                            onClick={handleSave}
                            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-lg shadow-blue-500/30 transition-all"
                        >
                            Lưu & Đồng bộ
                        </button>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
                    {renderTabButton(0, 'Ảnh Gốc & Chọn Sửa', <PhotoIcon className="w-5 h-5" />)}
                    {renderTabButton(1, 'Ảnh Đã Sửa', <PencilSquareIcon className="w-5 h-5" />)}
                    {printProducts.length > 0 && renderTabButton(2, 'Ảnh In', <PrinterIcon className="w-5 h-5" />)}
                    {isCustomer && renderTabButton(3, 'Kho Trang Phục', <span className="text-xl">👗</span>)}
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto pt-0 px-4 pb-4 bg-gray-100 dark:bg-gray-800/50">
                    {/* TAB 0: ORIGINAL */}
                    {activeTab === 0 && (
                        <div className="space-y-3">
                            {/* Actions Toolbar - MOVED UP for visibility */}
                            <div className="flex justify-between items-center bg-white dark:bg-gray-800 p-2 rounded-lg border border-gray-200 shadow-sm">
                                <span className="text-sm font-bold text-gray-500 ml-2">Công cụ:</span>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => setIsFastSelectOpen(true)}
                                        className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md hover:bg-indigo-100 text-sm font-bold transition-colors"
                                    >
                                        <PencilSquareIcon className="w-4 h-4" />
                                        Nhập mã ảnh nhanh
                                    </button>
                                </div>
                            </div>

                            {/* Sticky Header Group: Summary + Filters */}
                            <div className="sticky top-0 z-30 bg-gray-100 dark:bg-gray-800/95 backdrop-blur-sm pb-2 space-y-4 transition-all -mx-2 px-2 pt-2">
                                {/* Summary Card */}
                                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 flex flex-wrap gap-6 items-center">
                                    <div>
                                        <div className="text-xs text-gray-500 uppercase font-bold">Gói chụp</div>
                                        <div className="font-medium">{packageData?.name || 'Tùy chọn'}</div>
                                    </div>
                                    <div className="h-8 w-px bg-gray-200 dark:bg-gray-700"></div>
                                    <div>
                                        <div className="text-xs text-gray-500 uppercase font-bold">Miễn phí sửa</div>
                                        <div className="font-mono text-green-600 font-bold text-lg">{freeEditedCount}</div>
                                    </div>
                                    <div className="h-8 w-px bg-gray-200 dark:bg-gray-700"></div>
                                    <div>
                                        <div className="text-xs text-gray-500 uppercase font-bold">Đã chọn</div>
                                        <div className={`font-mono font-bold text-lg ${selectedPhotos.length > freeEditedCount ? 'text-orange-500' : 'text-blue-600'}`}>
                                            {selectedPhotos.length}
                                        </div>
                                    </div>

                                    {diff > 0 && (
                                        <>
                                            <div className="h-8 w-px bg-gray-200 dark:bg-gray-700"></div>
                                            <div>
                                                <div className="text-xs text-rose-500 uppercase font-bold">Phí phát sinh</div>
                                                <div className={`font-mono font-bold text-lg ${isExtraFeeWaived ? 'text-gray-400 line-through' : 'text-rose-600 animate-pulse'}`}>
                                                    +{formatCurrency(calculatedFee)}
                                                </div>

                                                {/* Staff Toggle for Fee Waiver */}
                                                {(user?.role !== 'Khách hàng' && user?.role !== 'customer') && (
                                                    <div className="mt-1 flex items-center gap-2">
                                                        <input
                                                            type="checkbox"
                                                            id="feeWaive"
                                                            checked={!isExtraFeeWaived}
                                                            onChange={(e) => setIsExtraFeeWaived(!e.target.checked)}
                                                            className="rounded border-gray-300 text-rose-600 focus:ring-rose-500 w-4 h-4"
                                                        />
                                                        <label htmlFor="feeWaive" className="text-[10px] text-gray-600 dark:text-gray-400 font-medium cursor-pointer select-none">
                                                            Tính phí & Lương
                                                        </label>
                                                    </div>
                                                )}
                                            </div>
                                        </>
                                    )}

                                    {selectedPhotos.length > 0 && (
                                        <div className="flex-1 flex justify-end items-center gap-2 flex-wrap">
                                            <button
                                                disabled={zipProgress.active}
                                                onClick={async () => {
                                                    const filesToDownload = selectedPhotos.map(p => ({
                                                        url: p.downloadUrl || p.url,
                                                        name: p.name
                                                    }));
                                                    setZipProgress({ active: true, text: 'Đang chuẩn bị...' });
                                                    await downloadMultipleFiles(filesToDownload, (status, detail) => {
                                                        if (status === 'done') {
                                                            setZipProgress({ active: false, text: '' });
                                                            const newDownloaded = selectedPhotos.map(p => p.id);
                                                            setDownloadedPhotos(prev => Array.from(new Set([...prev, ...newDownloaded])));
                                                        } else if (status === 'error') {
                                                            setZipProgress({ active: true, text: detail || 'Lỗi...' });
                                                        } else {
                                                            setZipProgress({ active: true, text: detail || 'Đang xử lý...' });
                                                        }
                                                    });
                                                    setZipProgress({ active: false, text: '' });
                                                }}
                                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md shadow-sm text-xs font-medium transition-all ${zipProgress.active
                                                    ? 'bg-gradient-to-r from-green-500 via-emerald-500 to-green-500 bg-[length:200%_100%] animate-pulse text-white cursor-wait'
                                                    : 'bg-green-600 hover:bg-green-700 text-white'
                                                    }`}
                                            >
                                                {zipProgress.active ? (
                                                    <>
                                                        <svg className="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                        </svg>
                                                        {zipProgress.text}
                                                    </>
                                                ) : (
                                                    <>
                                                        <CloudArrowDownIcon className="w-4 h-4" />
                                                        Tải {selectedPhotos.length} ảnh
                                                    </>
                                                )}
                                            </button>
                                            {canShareFiles() && (
                                                <button
                                                    disabled={savingToAlbum.phase === 'loading'}
                                                    onClick={async () => {
                                                        if (savingToAlbum.phase === 'loading') return;

                                                        // Phase: READY → share now (fresh user gesture!)
                                                        if (savingToAlbum.phase === 'ready' && savingToAlbum.cachedFiles.length > 0) {
                                                            const success = await shareFilesToAlbum(savingToAlbum.cachedFiles);
                                                            setSavingToAlbum({ phase: 'idle', current: 0, total: 0, cachedFiles: [] });
                                                            if (success) {
                                                                notify(
                                                                    '✅ Tải ảnh hoàn tất!',
                                                                    'Ảnh đã được lưu. Mời bạn vào Thư viện Album ảnh trên điện thoại để kiểm tra.',
                                                                    'Download', 'success'
                                                                );
                                                                const newDownloaded = selectedPhotos.map(p => p.id);
                                                                setDownloadedPhotos(prev => Array.from(new Set([...prev, ...newDownloaded])));
                                                            } else {
                                                                notify('Lỗi', 'Không thể chia sẻ ảnh. Hãy dùng nút Tải ZIP.', 'Download', 'error');
                                                            }
                                                            return;
                                                        }

                                                        // Phase: IDLE → fetch photos then auto-try share
                                                        const photosToSave = selectedPhotos.map(p => ({
                                                            url: p.downloadUrl || p.url,
                                                            name: p.name
                                                        }));
                                                        setSavingToAlbum({ phase: 'loading', current: 0, total: photosToSave.length, cachedFiles: [] });
                                                        notify('Đang tải ảnh...', `Vui lòng chờ, đang tải ${photosToSave.length} ảnh gốc từ Drive...`, 'Download', 'info');
                                                        const files = await preparePhotosForShare(photosToSave, (current, total) => {
                                                            setSavingToAlbum(prev => ({ ...prev, current, total }));
                                                        });

                                                        if (files.length === 0) {
                                                            setSavingToAlbum({ phase: 'idle', current: 0, total: 0, cachedFiles: [] });
                                                            notify('Lỗi', 'Không thể tải ảnh. Hãy dùng nút Tải ZIP.', 'Download', 'error');
                                                            return;
                                                        }

                                                        // Auto-attempt share immediately (works if gesture still valid)
                                                        try {
                                                            const shareData = { files };
                                                            if (navigator.canShare(shareData)) {
                                                                await navigator.share(shareData);
                                                                // Share sheet opened & completed!
                                                                setSavingToAlbum({ phase: 'idle', current: 0, total: 0, cachedFiles: [] });
                                                                notify(
                                                                    '✅ Tải ảnh hoàn tất!',
                                                                    'Ảnh đã được lưu. Mời bạn vào Thư viện Album ảnh trên điện thoại để kiểm tra.',
                                                                    'Download', 'success'
                                                                );
                                                                const newDownloaded = selectedPhotos.map(p => p.id);
                                                                setDownloadedPhotos(prev => Array.from(new Set([...prev, ...newDownloaded])));
                                                                return;
                                                            }
                                                        } catch (error: any) {
                                                            if (error?.name === 'AbortError') {
                                                                // User dismissed share sheet - still counts as success
                                                                setSavingToAlbum({ phase: 'idle', current: 0, total: 0, cachedFiles: [] });
                                                                notify('✅ Tải ảnh hoàn tất!', 'Mời bạn kiểm tra Thư viện Album ảnh.', 'Download', 'success');
                                                                return;
                                                            }
                                                            // NotAllowedError or other → gesture expired, fall through to green button
                                                            console.warn('Auto-share failed (gesture expired), showing manual button:', error);
                                                        }

                                                        // Fallback: show green button for manual tap
                                                        setSavingToAlbum({ phase: 'ready', current: 0, total: files.length, cachedFiles: files });
                                                        notify('Ảnh đã sẵn sàng!', `Bấm nút xanh lá nhấp nháy để lưu ${files.length} ảnh vào Album.`, 'Download', 'info');
                                                    }}
                                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md shadow-sm text-xs font-medium transition-all ${savingToAlbum.phase === 'loading'
                                                        ? 'bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 bg-[length:200%_100%] animate-pulse text-white cursor-wait'
                                                        : savingToAlbum.phase === 'ready'
                                                            ? 'bg-green-500 hover:bg-green-600 text-white animate-bounce shadow-lg shadow-green-500/50 ring-2 ring-green-300'
                                                            : 'bg-blue-600 hover:bg-blue-700 text-white'
                                                        }`}
                                                >
                                                    {savingToAlbum.phase === 'loading' ? (
                                                        <>
                                                            <svg className="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                            </svg>
                                                            Đang tải {savingToAlbum.current}/{savingToAlbum.total}...
                                                        </>
                                                    ) : savingToAlbum.phase === 'ready' ? (
                                                        <>
                                                            📷 Bấm để lưu {savingToAlbum.cachedFiles.length} ảnh vào Album
                                                        </>
                                                    ) : (
                                                        <>
                                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                                                <path fillRule="evenodd" d="M1 8a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 018.07 3h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0016.07 6H17a2 2 0 012 2v7a2 2 0 01-2 2H3a2 2 0 01-2-2V8zm13.5 3a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM10 14a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                                                            </svg>
                                                            Lưu vào Album
                                                        </>
                                                    )}
                                                </button>
                                            )}
                                            <button
                                                onClick={() => {
                                                    const selectedCodes = selectedPhotos.map(p => {
                                                        const match = p.name.match(/(\d{4})/);
                                                        return match ? match[1] : p.name;
                                                    });
                                                    setSimulationConfig({
                                                        isOpen: true,
                                                        contractId: contract.id,
                                                        photoCount: selectedPhotos.length,
                                                        foundPhotos: selectedPhotos.map(p => ({ name: p.name })),
                                                        notFoundCodes: [],
                                                        status: diff > 0 ? 'excess' : diff < 0 ? 'missing' : 'ok',
                                                        diff,
                                                        estimatedExtraFee: finalExtraFee,
                                                        freeEditedCount,
                                                        customerName: contract.customerInfo.name,
                                                        zaloGroupName: contract.zaloGroup?.name,
                                                        onComplete: () => {
                                                            const updatedContract = { ...contract };
                                                            const targetItem = updatedContract.items.find(i => i.type === 'Gói Combo');
                                                            if (targetItem && targetItem.productHandoverInfo) {
                                                                targetItem.productHandoverInfo.productHandoverStatus = 'Đã chọn ảnh sửa (Chờ sửa)';
                                                                targetItem.productHandoverInfo.editedPhotoInfo.selectedPhotos = selectedPhotos;
                                                                targetItem.productHandoverInfo.editedPhotoInfo.extraFee = finalExtraFee;
                                                                if (!targetItem.priceAdjustments) targetItem.priceAdjustments = [];
                                                                targetItem.priceAdjustments = targetItem.priceAdjustments.filter(adj => adj.reason !== 'Phí chọn thêm ảnh sửa');
                                                                if (finalExtraFee > 0) {
                                                                    targetItem.priceAdjustments.push({ amount: finalExtraFee, reason: 'Phí chọn thêm ảnh sửa' });
                                                                }
                                                            }
                                                            onSave(updatedContract);
                                                            const timeNow = new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
                                                            notifyDepartment({
                                                                title: `[${contract.id}] Đã chọn ảnh sửa`,
                                                                message: `Người chọn: ${user?.name || 'Khách hàng'} | ${timeNow}`,
                                                                department: 'Photo',
                                                                action: 'progress_updated',
                                                                type: 'success',
                                                                link: `hop-dong#id=${contract.id}&focus=productHandoverInfo`
                                                            });
                                                            onClose();
                                                        }
                                                    });
                                                }}
                                                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md shadow-sm text-xs font-medium transition-all"
                                            >
                                                <CheckCircleIcon className="w-4 h-4" />
                                                Thêm vào sửa ({selectedPhotos.length})
                                            </button>
                                            <button
                                                onClick={() => setShowSelectedList(!showSelectedList)}
                                                className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 px-3 py-1.5 rounded-md transition-colors flex items-center gap-1"
                                            >
                                                {showSelectedList ? 'Ẩn danh sách' : 'Xem danh sách đã chọn'}
                                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className={`w-4 h-4 transition-transform ${showSelectedList ? 'rotate-180' : ''}`}>
                                                    <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                                                </svg>
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Filter Tabs */}
                                <div className="flex bg-gray-100 dark:bg-gray-700 p-1 rounded-lg w-fit">
                                    <button
                                        onClick={() => setFilterMode('all')}
                                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${filterMode === 'all' ? 'bg-white dark:bg-gray-600 text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}
                                    >
                                        Tất cả ({originalTabPhotos.length})
                                    </button>
                                    <button
                                        onClick={() => setFilterMode('liked')}
                                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all flex items-center gap-1 ${filterMode === 'liked' ? 'bg-white dark:bg-gray-600 text-rose-500 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}
                                    >
                                        <HeartIcon className="w-3.5 h-3.5" />
                                        Yêu thích ({likedPhotos.length})
                                    </button>
                                    <button
                                        onClick={() => setFilterMode('selected')}
                                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all flex items-center gap-1 ${filterMode === 'selected' ? 'bg-white dark:bg-gray-600 text-green-600 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}
                                    >
                                        <CheckCircleIcon className="w-3.5 h-3.5" />
                                        Đã chọn ({selectedPhotos.length})
                                    </button>
                                    {downloadedPhotos.length > 0 && (
                                        <button
                                            onClick={() => setFilterMode('downloaded')}
                                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all flex items-center gap-1 ${filterMode === 'downloaded' ? 'bg-white dark:bg-gray-600 text-purple-600 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}
                                        >
                                            <CloudArrowDownIcon className="w-3.5 h-3.5" />
                                            Đã tải ({downloadedPhotos.length})
                                        </button>
                                    )}
                                </div>

                                {/* Select All / Deselect All */}
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => {
                                            if (selectedPhotos.length >= originalTabPhotos.length && originalTabPhotos.length > 0) {
                                                // Deselect all
                                                setSelectedPhotos([]);
                                            } else {
                                                // Select all photos from gallery, preserving existing notes
                                                const existingNotes: Record<string, string> = {};
                                                selectedPhotos.forEach(p => { if (p.notes) existingNotes[p.id] = p.notes; });
                                                const allPhotos = originalTabPhotos.map((p: any) => ({
                                                    id: p.id,
                                                    name: p.name,
                                                    url: p.url,
                                                    downloadUrl: p.downloadUrl,
                                                    notes: existingNotes[p.id] || ''
                                                }));
                                                setSelectedPhotos(allPhotos);
                                            }
                                        }}
                                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all flex items-center gap-1 ${selectedPhotos.length >= originalTabPhotos.length && originalTabPhotos.length > 0
                                            ? 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200'
                                            : 'bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200'
                                            }`}
                                    >
                                        {selectedPhotos.length >= originalTabPhotos.length && originalTabPhotos.length > 0 ? (
                                            <>
                                                <XMarkIcon className="w-3.5 h-3.5" />
                                                Bỏ chọn tất cả
                                            </>
                                        ) : (
                                            <>
                                                <CheckIcon className="w-3.5 h-3.5" />
                                                Chọn tất cả ({originalTabPhotos.length})
                                            </>
                                        )}
                                    </button>
                                    {selectedPhotos.length > 0 && selectedPhotos.length < originalTabPhotos.length && (
                                        <button
                                            onClick={() => setSelectedPhotos([])}
                                            className="px-3 py-1.5 text-xs font-medium rounded-md transition-all flex items-center gap-1 bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200"
                                        >
                                            <XMarkIcon className="w-3.5 h-3.5" />
                                            Bỏ chọn ({selectedPhotos.length})
                                        </button>
                                    )}
                                </div>
                            </div>{/* end sticky header */}

                            {/* Collapsible Selected List */}
                            {showSelectedList && selectedPhotos.length > 0 && (
                                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-inner border border-gray-200 dark:border-gray-700 p-3 animate-fade-in-down mb-4">
                                    <div className="flex justify-between items-center mb-2 border-b border-gray-100 dark:border-gray-700 pb-2">
                                        <h4 className="text-xs font-bold uppercase text-gray-500">Mã ảnh đã chọn:</h4>
                                        <button
                                            onClick={() => {
                                                const text = selectedPhotos.map(p => p.name.replace(/\D/g, '')).filter(n => n).join('\n');
                                                navigator.clipboard.writeText(text);
                                                notify('Đã sao chép', 'Đã copy danh sách mã ảnh vào clipboard', 'Clipboard', 'success');
                                            }}
                                            className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
                                                <path d="M7 3.5A1.5 1.5 0 018.5 2h3.879a1.5 1.5 0 011.06.44l3.122 3.12A1.5 1.5 0 0116.5 6.622V11.5A1.5 1.5 0 0115 13h-1.38l-.638-4.048a1.5 1.5 0 00-1.282-1.27l-5.322-.84L7 3.5z" />
                                                <path fillRule="evenodd" d="M4 5.5A1.5 1.5 0 015.5 4h9A1.5 1.5 0 0116 5.5v11a1.5 1.5 0 01-1.5 1.5h-9A1.5 1.5 0 014 16.5v-11z" clipRule="evenodd" />
                                            </svg>
                                            Copy tất cả (Dọc)
                                        </button>
                                    </div>
                                    <div className="max-h-40 overflow-y-auto custom-scrollbar">
                                        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                                            {selectedPhotos.map((p, idx) => (
                                                <div key={p.id} className="text-xs font-mono bg-gray-50 dark:bg-gray-900 border border-gray-200 rounded px-2 py-1 text-center truncate" title={p.name}>
                                                    {idx + 1}. {p.name.replace(/\D/g, '') || p.name}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Gallery */}
                            <MockDriveGallery
                                link={handoverInfo.editedPhotoInfo.originalPhotoLink}
                                selectedIds={selectedPhotos.map(p => p.id)}
                                onToggleSelect={handlePhotoSelect}
                                seed="original"
                                showNotesInput={true}
                                notes={selectedPhotos.reduce((acc, p) => ({ ...acc, [p.id]: p.notes || '' }), {})}
                                onNoteChange={handleNoteChange}
                                onImagesLoaded={setOriginalTabPhotos}
                                likedIds={likedPhotos}
                                onToggleLike={handleLikeToggle}
                                downloadedIds={downloadedPhotos}
                                filterMode={filterMode}
                                readOnlyLikes={!(user?.role === 'Khách hàng' || contract.customerInfo.email === user?.email)}
                                useServiceAccount={!!googleDriveInfo?.serviceAccountKey}
                            />

                            {/* Footer */}
                            <div className="bg-white dark:bg-gray-800 p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end">
                                <button
                                    onClick={() => setIsFastSelectOpen(true)}
                                    className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center gap-1"
                                >
                                    <CheckCircleIcon className="w-4 h-4" />
                                    Chọn nhanh bằng mã
                                </button>
                            </div>
                        </div>
                    )}

                    {/* TAB 1: EDITED */}
                    {activeTab === 1 && (
                        <div>
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-bold text-lg">Kho ảnh đã chỉnh sửa hoàn thiện</h3>
                                <button
                                    onClick={() => {
                                        if (editedTabPhotos.length === 0) return;
                                        // Download All
                                        const filesToDownload = editedTabPhotos.map(p => ({
                                            url: p.downloadUrl || p.url,
                                            name: p.name
                                        }));
                                        downloadMultipleFiles(filesToDownload);
                                    }}
                                    disabled={editedTabPhotos.length === 0}
                                    className="flex items-center gap-2 text-blue-600 hover:text-blue-800 hover:underline text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <CloudArrowDownIcon className="w-5 h-5" />
                                    Tải toàn bộ album ({editedTabPhotos.length} ảnh)
                                </button>
                            </div>

                            {/* Download Selected Toolbar */}
                            {selectedEditedPhotos.length > 0 && (
                                <div className="flex justify-end gap-2 my-2 animate-fade-in">
                                    <button
                                        onClick={() => {
                                            const photosMap = new Map(editedTabPhotos.map(p => [p.id, p]));
                                            const filesToDownload = selectedEditedPhotos
                                                .map(id => photosMap.get(id))
                                                .filter(p => !!p)
                                                .map(p => ({
                                                    url: p!.downloadUrl || p!.url,
                                                    name: p!.name
                                                }));
                                            downloadMultipleFiles(filesToDownload);
                                        }}
                                        className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg shadow-sm text-sm font-medium transition-all"
                                    >
                                        <CloudArrowDownIcon className="w-5 h-5" />
                                        Tải {selectedEditedPhotos.length} ảnh đã chọn
                                    </button>
                                </div>
                            )}

                            <MockDriveGallery
                                link={handoverInfo.editedPhotoInfo.editedPhotoLink} // Point to edited folder
                                selectedIds={selectedEditedPhotos}
                                onToggleSelect={handleEditedPhotoSelect} // Use different handler
                                seed="edited"
                                showNotesInput={false}
                                onImagesLoaded={setEditedTabPhotos} // Capture edited photos
                                useServiceAccount={!!googleDriveInfo?.serviceAccountKey}
                            />
                        </div>
                    )}

                    {/* TAB 2: PRINT */}
                    {printProducts.length > 0 && activeTab === 2 && (
                        <div className="space-y-8">
                            <div className="bg-purple-50 p-4 rounded-lg border border-purple-100 flex items-start gap-4">
                                <PrinterIcon className="w-10 h-10 text-purple-600" />
                                <div>
                                    <h3 className="font-bold text-purple-900 text-lg">Chọn ảnh in ấn</h3>
                                    <p className="text-sm text-purple-700">
                                        Vui lòng chọn ảnh cho từng sản phẩm in bên dưới. Hệ thống sẽ tự động đồng bộ khi bạn lưu.
                                    </p>
                                </div>
                            </div>

                            {['Ảnh phóng', 'Ảnh để bàn', 'Ảnh treo tường', 'Ảnh in thường', 'Khác'].map(category => {
                                const categoryGroups = groupedPrintProducts.filter(g => g.category === category);
                                if (categoryGroups.length === 0) return null;

                                return (
                                    <div key={category} className="mb-8 last:mb-0">
                                        <h5 className="font-bold text-gray-500 uppercase mb-4 text-sm tracking-wider flex items-center gap-2">
                                            <span className="w-1 h-4 bg-purple-600 rounded-full"></span>
                                            {category}
                                        </h5>
                                        <div className="space-y-6">
                                            {categoryGroups.map((group) => {
                                                const activeKey = group.key;
                                                // Aggregate Selected IDs from all products in this group
                                                const selectedIds = group.productIds.reduce((acc: string[], pid: string) => {
                                                    return [...acc, ...(printSelections[pid] || [])];
                                                }, []);

                                                const required = group.totalQuantity;
                                                const isFulfilled = selectedIds.length >= required;
                                                const folderName = generatePrintFolderName(group.name, group.totalQuantity, group.category);

                                                return (
                                                    <div key={activeKey} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                                                        <div className="p-4 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                                                            <div>
                                                                <h4 className="font-bold text-lg text-gray-800 dark:text-gray-200">{group.name}</h4>
                                                                <div className="text-xs text-gray-500 mt-1 flex gap-4">
                                                                    <span>Kích thước: {group.size}</span>
                                                                    <span>Chất liệu: {group.material}</span>
                                                                    <span className={`font-bold ${isFulfilled ? 'text-green-600' : 'text-orange-500'}`}>
                                                                        Đã chọn: {selectedIds.length}/{required}
                                                                    </span>
                                                                </div>
                                                                <div className="mt-1 text-xs text-gray-500 font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded inline-block">
                                                                    Folder: {folderName}
                                                                </div>
                                                            </div>
                                                            <button
                                                                onClick={() => {
                                                                    if (activeGroupKey === activeKey) {
                                                                        if (selectedIds.length === required) {
                                                                            setActiveGroupKey(null);
                                                                        }
                                                                    } else {
                                                                        setActiveGroupKey(activeKey);
                                                                    }
                                                                }}
                                                                disabled={activeGroupKey === activeKey && selectedIds.length !== required}
                                                                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeGroupKey === activeKey
                                                                    ? selectedIds.length === required
                                                                        ? 'bg-blue-600 text-white shadow-md hover:bg-blue-700'
                                                                        : 'bg-gray-400 text-white cursor-not-allowed'
                                                                    : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                                                                    }`}
                                                            >
                                                                {activeGroupKey === activeKey ? `Chọn ${selectedIds.length} ảnh in` : 'Mở kho ảnh để chọn'}
                                                            </button>
                                                        </div>

                                                        {activeGroupKey === activeKey && (
                                                            <div className="p-4 border-t border-gray-200 animate-slide-in">
                                                                <div className="mb-2 text-sm text-gray-500 italic">
                                                                    * Click vào ảnh hoặc số để <strong>tăng</strong> số lượng. Click nút <span className="text-red-500">➖</span> để <strong>giảm</strong>.
                                                                </div>
                                                                <MockDriveGallery
                                                                    link={handoverInfo.editedPhotoInfo.editedPhotoLink}
                                                                    selectedIds={selectedIds}
                                                                    onIncrement={(photo) => handleGroupPrintIncrement(activeKey, photo.id)}
                                                                    onDecrement={(photo) => handleGroupPrintDecrement(activeKey, photo.id)}
                                                                    mode="print_count"
                                                                    printCounts={selectedIds.reduce((acc, id) => { acc[id] = (acc[id] || 0) + 1; return acc; }, {} as Record<string, number>)}
                                                                    seed={`print-${activeKey}`}
                                                                    showNotesInput={false}
                                                                    onImagesLoaded={setEditedTabPhotos}
                                                                    useServiceAccount={!!googleDriveInfo?.serviceAccountKey}
                                                                />
                                                            </div>
                                                        )}

                                                        {selectedIds.length > 0 && activeGroupKey !== activeKey && (
                                                            <div className="p-4 flex gap-4 overflow-x-auto">
                                                                {selectedIds.map((photoId, idx) => {
                                                                    const photo = editedTabPhotos.find(p => p.id === photoId);
                                                                    if (!photo) return null;
                                                                    return (
                                                                        <div key={`${photoId}-${idx}`} className="relative w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden border border-gray-200">
                                                                            <img src={photo.thumbnailLink} alt="" className="w-full h-full object-cover" />
                                                                            <button
                                                                                onClick={() => handleGroupPrintDecrement(activeKey, photoId)}
                                                                                className="absolute top-1 right-1 p-1 bg-red-500/80 text-white rounded-full hover:bg-red-600"
                                                                            >
                                                                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
                                                                                    <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                                                                                </svg>
                                                                            </button>
                                                                            <div className="absolute bottom-0 w-full bg-black/50 text-white text-[10px] truncate px-1 text-center">
                                                                                {photo.name}
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* TAB 3: COSTUME GALLERY */}
                    {isCustomer && activeTab === 3 && (
                        <div className="animate-fade-in">
                            <CostumeGallery
                                items={costumeItems}
                                contractId={contract.id}
                                zaloGroup={contract.zaloGroup?.name || ''}
                                userRole={user?.role === 'Khách hàng' || contract.customerInfo.email === user?.email ? 'customer' : 'staff'}
                                onToggleLike={handleCostumeLike}
                                likedItemIds={costumeItems
                                    .filter(i => i.likes?.some(l => l.contractId === contract.id))
                                    .map(i => i.id)
                                }
                            />
                        </div>
                    )}
                </div>
            </div>
        </div >,
        document.body
    );
};

// --- DRIVER SIMULATION OVERLAY ---
const DriverSimulationOverlay = ({ config, onClose }: { config: any, onClose: () => void }) => {
    const [currentStep, setCurrentStep] = useState(0);
    const [isComplete, setIsComplete] = useState(false);
    const [currentFile, setCurrentFile] = useState<string>('');
    const [copiedCount, setCopiedCount] = useState(0);

    const totalFiles = config.photoCount || 0;
    const hasErrors = config.notFoundCodes && config.notFoundCodes.length > 0;
    const finalSuccess = !hasErrors;

    // Generate folder name using helper
    const folderName = useMemo(() => {
        return generateDriveFolderName(config.contractId, config.zaloGroupName || config.customerName || '');
    }, [config.contractId, config.zaloGroupName, config.customerName]);

    // Paths with new structure (includes date hierarchy: yyyy/mm.yyyy/dd.mm/)
    const sourcePath = useMemo(() => {
        // For print_copy, source is 'EDITED' folder
        if (config.simulationType === 'print_copy') {
            return buildDrivePath(config.contractId, folderName, 'EDITED');
        }
        return buildDrivePath(config.contractId, folderName, 'RAW');
    }, [config.contractId, folderName, config.simulationType]);

    const destPath = useMemo(() => {
        if (config.simulationType === 'print_copy') {
            // Show full path to Print folder
            return buildDrivePath(config.contractId, folderName, 'PRINT');
        }
        return buildDrivePath(config.contractId, folderName, 'SELECTED_RAW');
    }, [config.contractId, folderName, config.simulationType]);

    useEffect(() => {
        let mounted = true;

        // Simulate step-by-step file copy
        const runSimulation = async () => {
            // Step 1: Init
            if (!mounted) return;
            setCurrentStep(1);
            await new Promise(r => setTimeout(r, 600));

            // Step 2: Auth or Cleanup
            if (!mounted) return;
            setCurrentStep(2);
            await new Promise(r => setTimeout(r, 800));

            // Step 3: Connect
            if (!mounted) return;
            setCurrentStep(3);
            await new Promise(r => setTimeout(r, 500));

            // Step 4: Copy files one by one
            if (!mounted) return;
            setCurrentStep(4);
            const photos = config.foundPhotos || [];
            // If Print Copy -> Use targetFolders count or just mock
            const isPrintCopy = config.simulationType === 'print_copy';
            const copyLoopCount = isPrintCopy ? (config.targetFolders?.length || 1) : photos.length;

            for (let i = 0; i < copyLoopCount; i++) {
                if (!mounted) return;
                // Update file name display
                if (isPrintCopy) {
                    setCurrentFile(config.targetFolders?.[i] || `File ${i + 1}`);
                } else {
                    setCurrentFile(photos[i]?.name || 'checking...');
                }

                setCopiedCount(i + 1);
                // Print copy is faster per item (folder creation)
                await new Promise(r => setTimeout(r, isPrintCopy ? 400 : (300 + Math.random() * 200)));
            }

            // Step 5: Finalize
            if (!mounted) return;
            setCurrentStep(5);
            await new Promise(r => setTimeout(r, 400));

            // Complete
            if (!mounted) return;
            setIsComplete(true);
        };

        runSimulation();
        return () => { mounted = false; };
    }, []);

    const progressPercent = totalFiles > 0 ? Math.round((copiedCount / totalFiles) * 100) : 0;

    const handleConfirm = () => {
        config.onComplete();
        onClose(); // Close the simulation overlay
    };

    return (
        <div className="fixed inset-0 z-[1300] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-2xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden">
                {/* Header with Gradient */}
                <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 p-5 text-white">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                            <CloudArrowDownIcon className="w-7 h-7" />
                        </div>
                        <div className="flex-1">
                            <h2 className="text-lg font-bold">Google Drive API</h2>
                            <p className="text-blue-100 text-sm">{config.contractId} • {config.photoCount} ảnh</p>
                        </div>
                        {!isComplete && (
                            <div className="w-8 h-8 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
                        )}
                    </div>
                </div>

                {/* Progress Section */}
                <div className="p-6 space-y-4">
                    {/* Steps Indicator */}
                    <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                        <span className={currentStep >= 1 ? 'text-blue-600 font-medium' : ''}>Khởi tạo</span>
                        <span className={currentStep >= 2 ? 'text-blue-600 font-medium' : ''}>
                            {config.simulationType === 'print_copy' ? 'Dọn dẹp' : 'Xác thực'}
                        </span>
                        <span className={currentStep >= 3 ? 'text-blue-600 font-medium' : ''}>Kết nối</span>
                        <span className={currentStep >= 4 ? 'text-blue-600 font-medium' : ''}>
                            {config.simulationType === 'print_copy' ? 'Tạo & Copy' : 'Copy'}
                        </span>
                        <span className={currentStep >= 5 ? 'text-green-600 font-medium' : ''}>Hoàn tất</span>
                    </div>
                    <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map(step => (
                            <div
                                key={step}
                                className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${currentStep >= step
                                    ? step === 5 ? 'bg-green-500' : 'bg-blue-500'
                                    : 'bg-gray-200 dark:bg-gray-700'
                                    }`}
                            />
                        ))}
                    </div>

                    {/* File Copy Progress */}
                    {currentStep >= 4 && (
                        <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 space-y-3">
                            {/* Copy Info Header */}
                            <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200">
                                <span className="w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs">
                                    {isComplete ? '✓' : '→'}
                                </span>
                                <span>{isComplete ? 'Đã copy hoàn tất' : 'Đang copy file:'}</span>
                                {!isComplete && <span className="font-mono text-blue-600">{currentFile}</span>}
                            </div>

                            {/* Paths - Always visible */}
                            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-3 space-y-2">
                                <div className="flex items-center gap-3">
                                    <div className="flex-1">
                                        <div className="text-[10px] uppercase tracking-wider text-gray-400 mb-1">
                                            {config.simulationType === 'print_copy' ? '📁 Folder Sửa OK (Nguồn)' : '📁 Folder Raw (So sánh & Chọn)'}
                                        </div>
                                        <code className="block bg-amber-50 dark:bg-amber-900/30 px-3 py-1.5 rounded-lg text-amber-700 dark:text-amber-300 font-mono text-xs border border-amber-200 dark:border-amber-700 break-all">
                                            {sourcePath}
                                        </code>
                                    </div>
                                </div>
                                <div className="flex items-center justify-center text-gray-400">
                                    <span className="text-lg">
                                        {currentStep === 2 && config.simulationType === 'print_copy' ? '♻️ Đang dọn dẹp folder cũ...' : `↓ Copy ${totalFiles} ảnh ↓`}
                                    </span>
                                </div>
                                <div className="flex-1">
                                    <div className="text-[10px] uppercase tracking-wider text-gray-400 mb-1">
                                        {config.simulationType === 'print_copy' ? '📁 Folder In (Đích)' : '📁 Folder Chọn (Đích)'}
                                    </div>

                                    {config.simulationType === 'print_copy' && config.targetFolders ? (
                                        <div className="space-y-2">
                                            {/* Main Print Folder Path */}
                                            <code className="block bg-green-50 dark:bg-green-900/30 px-3 py-2 rounded-lg text-green-700 dark:text-green-300 font-mono text-xs border border-green-200 dark:border-green-700 break-all">
                                                📂 {destPath}
                                            </code>
                                            {/* Product Subfolders */}
                                            <div className="ml-4 space-y-1">
                                                <span className="text-[10px] text-gray-400 uppercase">Các folder sản phẩm:</span>
                                                {config.targetFolders.map((f: string, i: number) => (
                                                    <code key={i} className="block bg-blue-50 dark:bg-blue-900/30 px-3 py-1.5 rounded-lg text-blue-700 dark:text-blue-300 font-mono text-xs border border-blue-200 dark:border-blue-700">
                                                        └── {f}/
                                                    </code>
                                                ))}
                                            </div>
                                        </div>
                                    ) : (
                                        <code className="block bg-blue-50 dark:bg-blue-900/30 px-3 py-1.5 rounded-lg text-blue-700 dark:text-blue-300 font-mono text-xs border border-blue-200 dark:border-blue-700 break-all">
                                            {destPath}
                                        </code>
                                    )}
                                </div>

                            </div>

                            {/* Progress Bar - Only when not complete */}
                            {!isComplete && (
                                <div className="space-y-1">
                                    <div className="flex justify-between text-xs">
                                        <span className="text-gray-500">Tiến trình</span>
                                        <span className="font-mono font-bold text-blue-600">{progressPercent}% ({copiedCount}/{totalFiles})</span>
                                    </div>
                                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all duration-300"
                                            style={{ width: `${progressPercent}%` }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Errors if any */}
                    {hasErrors && isComplete && (
                        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl p-4">
                            <div className="flex items-center gap-2 text-red-600 dark:text-red-400 font-medium mb-2">
                                <XMarkIcon className="w-5 h-5" />
                                <span>Không tìm thấy {config.notFoundCodes.length} mã ảnh:</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {config.notFoundCodes.map((code: string) => (
                                    <span key={code} className="bg-red-100 dark:bg-red-800 text-red-700 dark:text-red-200 px-2 py-1 rounded-lg text-sm font-mono">
                                        {code}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Result Section */}
                {isComplete && (
                    <div className={`p-6 border-t ${finalSuccess ? 'bg-gradient-to-r from-green-500 to-emerald-600' : 'bg-gradient-to-r from-red-500 to-rose-600'}`}>
                        <div className="flex items-center justify-center gap-4 text-white mb-4">
                            <div className="w-14 h-14 rounded-full flex items-center justify-center bg-white/20">
                                {finalSuccess ? (
                                    <CheckIcon className="w-8 h-8" />
                                ) : (
                                    <XMarkIcon className="w-8 h-8" />
                                )}
                            </div>
                            <div className="text-left">
                                <div className="text-2xl font-black tracking-wider">
                                    {finalSuccess ? 'HOÀN TẤT ✓' : 'CHƯA HOÀN TẤT ✕'}
                                </div>
                                <p className="text-white/80 text-sm">
                                    {finalSuccess
                                        ? `Đã đồng bộ ${config.photoCount} ảnh vào folder In`
                                        : `Thiếu ${config.notFoundCodes?.length} mã ảnh - Cần nhập thủ công`
                                    }
                                </p>
                            </div>
                        </div>

                        {/* Show folder paths on success for Print Copy */}
                        {finalSuccess && config.simulationType === 'print_copy' && (
                            <div className="bg-white/20 rounded-xl p-3 mb-4 text-white">
                                <div className="text-xs uppercase font-bold mb-2 opacity-80">📁 Đường dẫn folder In:</div>
                                <code className="block bg-white/10 px-3 py-2 rounded-lg font-mono text-xs break-all mb-2">
                                    {destPath}
                                </code>
                                {config.targetFolders && config.targetFolders.length > 0 && (
                                    <div className="text-xs opacity-80 mt-2">
                                        <span className="font-bold">Các folder sản phẩm:</span> {config.targetFolders.join(' | ')}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Confirm Button */}
                        <button
                            onClick={handleConfirm}
                            className={`w-full py-3 rounded-xl font-bold text-lg transition-all ${finalSuccess
                                ? 'bg-white text-green-600 hover:bg-green-50'
                                : 'bg-white text-red-600 hover:bg-red-50'
                                }`}
                        >
                            {finalSuccess ? '✓ Xác nhận & Đóng' : '✕ Đóng (Cần nhập thủ công)'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ProductViewModal;
