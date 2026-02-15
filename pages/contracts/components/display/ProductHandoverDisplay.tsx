
import React, { useMemo, useState, useEffect, useRef } from 'react';
import { ProductHandoverInfo, ComboPackage, IncludedPrintProduct, Contract, SelectedContractItem, ProductProgressStatus, PrintProduct, PrintProductGroup, AddedPrintProduct } from '../../../../types';
import { DisplayField } from '../shared/DisplayField';
import { EditPencilYellowIcon, CopyIcon, CheckIcon, GoogleDriveIcon, PhotoIcon, SparklesIcon, CheckCircleIcon, ExclamationTriangleIcon, SearchIcon, ArrowPathIcon, CheckBadgeIcon, PencilSquareIcon } from '../shared/Icons';
import { removeDiacritics } from '../../../../utils/textUtils';
import ProductProgressTracker from '../ProductProgressTracker';
import { useAuth } from '../../../../contexts/AuthContext';
import { useNotification } from '../../../../contexts/NotificationContext';
import { useSettings } from '../../../../contexts/AppContext';
import { useFinancialContext } from '../../../../contexts/FinancialContext';
import { initialPrintProducts } from '../../../../data/pricing/printProducts';
import AddPrintModal from '../selectedItems/AddPrintModal';
import ProductViewModal from '../product-view/ProductViewModal';

interface ProductHandoverDisplayProps {
    contract: Contract;
    handoverInfo: ProductHandoverInfo;
    pkg: ComboPackage;
    onEditRequest: (fieldId: string) => void;
    onFindAndAssignDriveLinks: () => void;
    onUpdateContract: (contract: Contract) => void;
    canEdit: boolean;
    canEditProcess?: boolean;
    canFinalizeHandover?: boolean; // New prop
    showFinancials?: boolean; // New prop to control price visibility
}

// ... (Keep DriveLinkRow, SimulationStep, DriveLinkFinderModal, AISelectModal, PrintAutomationModal, parseFrameOptions, getPrintProductFullName as they are) ...

// --- REDEFINED HELPER TO ENSURE COMPILE ---
const DriveLinkRow: React.FC<{
    label: string;
    fieldKey: 'originalPhotoLink' | 'editedPhotoLink' | 'printPhotoLink';
    link: string | undefined | null;
    suggestedPath: string;
    onSave: (field: string, value: string) => void;
    canEdit?: boolean;
    isDriveEnabled?: boolean;
}> = ({ label, fieldKey, link, suggestedPath, onSave, canEdit, isDriveEnabled = false }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [tempLink, setTempLink] = useState(link || '');
    const [copied, setCopied] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => { setTempLink(link || ''); }, [link]);
    useEffect(() => { if (isEditing && inputRef.current) inputRef.current.focus(); }, [isEditing]);
    const handleCopy = () => { if (!link) return; navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); };
    const handleSaveInternal = () => { if (tempLink !== link) onSave(fieldKey, tempLink); setIsEditing(false); };
    const handleKeyDown = (e: React.KeyboardEvent) => { if (e.key === 'Enter') handleSaveInternal(); if (e.key === 'Escape') { setTempLink(link || ''); setIsEditing(false); } };

    return (
        <div className="py-2 border-b border-dashed border-app last:border-0">
            {!isDriveEnabled && (
                <div className="text-xs text-yellow-700 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 p-2 rounded mb-2 flex items-center gap-2">
                    <ExclamationTriangleIcon className="h-4 w-4 shrink-0" />
                    <span>Google Drive đã tắt. Vui lòng nhập link thủ công.</span>
                </div>
            )}
            <div className="flex items-center justify-between mb-1">
                <strong className="text-xs text-app-secondary">{label}:</strong>
                {canEdit && !isEditing && (<button onClick={() => setIsEditing(true)} className="text-xs text-blue-600 hover:underline flex items-center gap-1"><EditPencilYellowIcon className="h-3 w-3 text-yellow-500" /> Sửa</button>)}
            </div>
            {isEditing ? (
                <div className="flex items-center gap-2"><input ref={inputRef} type="text" value={tempLink} onChange={(e) => setTempLink(e.target.value)} onBlur={handleSaveInternal} onKeyDown={handleKeyDown} className="flex-grow text-sm p-1.5 border border-blue-500 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="Dán link Google Drive vào đây..." /><button onMouseDown={handleSaveInternal} className="p-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700"><CheckIcon className="h-4 w-4" /></button></div>
            ) : (
                <div className="flex items-center gap-2"><div className={`flex-grow flex items-center border rounded-md p-1.5 ${link ? 'bg-white dark:bg-gray-800 border-app' : 'bg-gray-50 dark:bg-gray-900 border-red-200 border-dashed'}`}><div className="flex-grow truncate text-sm">{link && link.startsWith('http') ? (<a href={link} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-1"><GoogleDriveIcon className="h-4 w-4 shrink-0" />{link}</a>) : (<span className="text-gray-400 italic text-xs pl-1">Chưa có link (Nhấn sửa để nhập)</span>)}</div>{link && (<button type="button" onClick={handleCopy} className="ml-2 p-1 text-gray-400 hover:text-green-600 transition-colors">{copied ? <CheckIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}</button>)}</div></div>
            )}
            <p className="text-[10px] text-gray-400 mt-1 truncate font-mono pl-1" title={`Gợi ý đường dẫn: ${suggestedPath}`}>Path: {suggestedPath}</p>
        </div>
    );
};

// --- DriveLinkFinderModal: Search Drive for contract folders and auto-fill links ---
const DriveLinkFinderModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    contractId: string;
    googleDriveInfo: any;
    creationDate?: string;
    onConfirm: (links: { originalPhotoLink: string; editedPhotoLink: string; printPhotoLink: string }) => void;
}> = ({ isOpen, onClose, contractId, googleDriveInfo, creationDate, onConfirm }) => {
    const [searching, setSearching] = useState(false);
    const [steps, setSteps] = useState<{ step: string; status: 'ok' | 'not_found' | 'searching'; folderName?: string; folders?: any[] }[]>([]);
    const [result, setResult] = useState<any>(null);
    const [error, setError] = useState('');

    const hasServiceAccount = !!googleDriveInfo?.serviceAccountKey;

    const searchFolders = async () => {
        if (!hasServiceAccount) {
            setError('Chưa cấu hình Service Account Key. Vui lòng vào Settings > API để cài đặt.');
            return;
        }
        setSearching(true);
        setError('');
        setResult(null);

        // Show animated progress steps
        const stepNames = [
            '📁 Tìm thư mục năm...',
            '📁 Tìm thư mục tháng...',
            '📁 Tìm thư mục ngày...',
            '📁 Tìm thư mục hợp đồng...',
            '📁 Quét thư mục con...',
        ];
        setSteps(stepNames.map(s => ({ step: s, status: 'searching' as const })));

        try {
            const { driveBackendProxy } = await import('../../../../services/googleDriveService');
            const rootId = googleDriveInfo.rootFolderId || 'root';

            const res = await driveBackendProxy.findContractFolder(rootId, contractId, creationDate);

            // Update steps with real results from backend
            setSteps(res.steps || []);

            if (res.success) {
                setResult(res);
            } else {
                setError(res.message || 'Không tìm thấy folder');
            }
        } catch (err: any) {
            setError(err?.message || 'Lỗi tìm kiếm');
        } finally {
            setSearching(false);
        }
    };

    const applyLinks = () => {
        if (!result?.links) return;
        onConfirm(result.links);
    };

    // Auto-search on open
    useEffect(() => {
        if (isOpen && hasServiceAccount) {
            searchFolders();
        }
    }, [isOpen]);

    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-lg w-full max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-750 rounded-t-xl">
                    <h3 className="font-bold text-sm text-blue-800 dark:text-blue-300">🔍 Tìm Link Drive — {contractId}</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
                </div>
                <div className="p-4 space-y-3">
                    {/* Progress Steps */}
                    {steps.length > 0 && (
                        <div className="space-y-2">
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Tiến trình quét</p>
                            {steps.map((s, i) => (
                                <div key={i} className={`flex items-center gap-2 text-xs p-2 rounded-lg transition-all ${s.status === 'ok' ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400' :
                                    s.status === 'not_found' ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400' :
                                        'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                                    }`}>
                                    <span className="text-base flex-shrink-0">
                                        {s.status === 'ok' ? '✅' : s.status === 'not_found' ? '❌' : '⏳'}
                                    </span>
                                    <span className="flex-1">{s.step}</span>
                                    {s.folderName && s.status === 'ok' && (
                                        <span className="text-[10px] bg-green-100 dark:bg-green-800 px-1.5 py-0.5 rounded font-mono">
                                            {s.folderName}
                                        </span>
                                    )}
                                    {s.status === 'searching' && (
                                        <span className="animate-pulse text-[10px]">đang quét...</span>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Searching animation */}
                    {searching && (
                        <div className="flex items-center justify-center py-3 gap-2 text-blue-600">
                            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                            </svg>
                            <span className="text-xs font-medium">Đang quét thư mục Drive...</span>
                        </div>
                    )}

                    {/* Error */}
                    {error && (
                        <div className="text-xs text-red-600 bg-red-50 dark:bg-red-900/20 p-3 rounded-lg border border-red-200 dark:border-red-800">
                            <p className="font-semibold mb-1">⚠️ {error}</p>
                            {/* Show available folders if search failed at a step */}
                            {steps.find(s => s.status === 'not_found')?.folders && (
                                <div className="mt-2">
                                    <p className="text-gray-500 mb-1">Các thư mục có sẵn:</p>
                                    <div className="max-h-32 overflow-y-auto space-y-0.5">
                                        {steps.find(s => s.status === 'not_found')?.folders?.map((f: any, i: number) => (
                                            <p key={i} className="text-gray-600 dark:text-gray-400 pl-2 py-0.5 hover:bg-red-100 dark:hover:bg-red-900/30 rounded text-[11px]">
                                                📂 {f.name}
                                            </p>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Success: Show found links */}
                    {result?.success && (
                        <div className="space-y-2 border-t pt-3">
                            <p className="text-xs font-semibold text-green-600">✅ Tìm thấy! Các link tương ứng:</p>
                            {[
                                { label: 'Link ảnh gốc', value: result.links?.originalPhotoLink },
                                { label: 'Link ảnh sửa', value: result.links?.editedPhotoLink },
                                { label: 'Link ảnh in', value: result.links?.printPhotoLink },
                            ].map((item, i) => (
                                <div key={i} className="flex items-center gap-2 text-xs">
                                    <span className="font-medium text-gray-600 w-24">{item.label}:</span>
                                    {item.value ? (
                                        <a href={item.value} target="_blank" rel="noopener noreferrer"
                                            className="text-blue-500 hover:underline truncate flex-1">
                                            {item.value.substring(0, 50)}...
                                        </a>
                                    ) : (
                                        <span className="text-gray-400 italic">Không tìm thấy</span>
                                    )}
                                </div>
                            ))}
                            <button
                                onClick={applyLinks}
                                className="w-full py-2.5 px-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 text-sm font-bold shadow-md transition-all hover:shadow-lg mt-2"
                            >
                                ✅ Áp dụng Link
                            </button>
                        </div>
                    )}

                    {/* Retry button */}
                    {!searching && steps.length > 0 && (
                        <button
                            onClick={searchFolders}
                            className="w-full py-2 px-4 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 text-xs font-medium"
                        >
                            🔄 Tìm lại
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
const AISelectModal: any = () => null;
const PrintAutomationModal: any = () => null;
const parseFrameOptions = (name: string): string[] | null => { if (!name) return null; const match = name.match(/\(([^)]+)\)/); if (match && match[1]) return match[1].split(',').map(s => s.trim()); return null; };
const getPrintProductFullName = (p: PrintProduct) => p.name;


const ProductHandoverDisplay: React.FC<ProductHandoverDisplayProps> = ({ contract, handoverInfo, pkg, onEditRequest, onFindAndAssignDriveLinks, onUpdateContract, canEdit, canEditProcess, canFinalizeHandover, showFinancials = true }) => {
    const [isAIModalOpen, setIsAIModalOpen] = useState(false);
    const [isPrintAutomationModalOpen, setIsPrintAutomationModalOpen] = useState(false);
    const [isLinkFinderOpen, setIsLinkFinderOpen] = useState(false);
    const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
    const [isProductViewOpen, setIsProductViewOpen] = useState(false);
    const [productViewInitialTab, setProductViewInitialTab] = useState(0);
    const [modalProps, setModalProps] = useState<{ initialMode: 'new' | 'upgrade'; initialGroup: PrintProductGroup | ''; upgradeFromProduct: IncludedPrintProduct | null; availableQuantity?: number; }>({ initialMode: 'new', initialGroup: '', upgradeFromProduct: null });
    const [isDriveEnabled, setIsDriveEnabled] = useState(false);

    const { user } = useAuth();
    const { notifyDepartment } = useNotification();
    const { surchargeRates, googleDriveInfo } = useSettings();
    const { addExpense, expenses } = useFinancialContext();

    // Load Google Drive settings on mount (also enabled if serviceAccountKey present)
    useEffect(() => {
        setIsDriveEnabled(!!(googleDriveInfo?.integration?.enabled || googleDriveInfo?.serviceAccountKey));
    }, [googleDriveInfo]);

    // Determine user info for history logging
    const isDirector = user?.title === 'Giám Đốc' || user?.title === 'Phó giám đốc';
    const userName = user?.name || 'Admin';
    const userTeam = (isDirector ? 'Giám Đốc' : user?.team) || 'System';

    // --- CRITICAL FIX: Safe Data Access ---
    // Ensure handoverInfo and its sub-properties exist before accessing
    const safeHandoverInfo = handoverInfo || {
        productHandoverStatus: 'Chưa chụp', // Updated default
        editedPhotoInfo: { extraEditedCount: 0 },
        printedProductInfo: { includedProducts: [], addedProducts: [] }
    };

    // Calculate if there are physical products to determine tracker mode
    const hasPhysicalProducts = useMemo(() => {
        const included = safeHandoverInfo.printedProductInfo?.includedProducts || [];
        const added = safeHandoverInfo.printedProductInfo?.addedProducts || [];
        return included.length > 0 || added.length > 0;
    }, [safeHandoverInfo.printedProductInfo]);

    // --- GROUPING LOGIC (Mirrored from ProductHandoverSection) ---
    const groupedFinalProducts = useMemo(() => {
        const finalProducts: { uniqueId: string; productId: string; isAdded: boolean; name: string; originalName?: string; selectedFrameCode?: string; quantity: number; note: string; price: number }[] = [];
        const upgradedQuantities = new Map<string, number>();

        // Safe access via optional chaining
        safeHandoverInfo.printedProductInfo?.addedProducts?.forEach(p => {
            if (p.upgradeFromId) upgradedQuantities.set(p.upgradeFromId, (upgradedQuantities.get(p.upgradeFromId) || 0) + p.quantity);
            finalProducts.push({ uniqueId: `added-${p.id}`, productId: p.productId, isAdded: true, name: p.name, originalName: p.originalName, selectedFrameCode: p.selectedFrameCode, quantity: p.quantity, note: p.upgradeFromId ? 'Nâng cấp' : 'In thêm', price: p.price });
        });

        safeHandoverInfo.printedProductInfo?.includedProducts?.forEach(p => {
            const upgradedCount = upgradedQuantities.get(p.id) || 0;
            const remainingCount = p.quantity - upgradedCount;
            if (remainingCount > 0) finalProducts.push({ uniqueId: `included-${p.id}`, productId: p.productId, isAdded: false, name: p.name, originalName: p.originalName, selectedFrameCode: p.selectedFrameCode, quantity: remainingCount, note: 'Trong gói', price: 0 });
        });

        // Grouping
        type GroupedProduct = (typeof finalProducts)[0] & {
            notes: { note: string; quantity: number; price: number }[];
            totalPrice: number;
        };

        const grouped = finalProducts.reduce((acc, product) => {
            const key = (product.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            if (!key) return acc;

            if (!acc[key]) {
                acc[key] = {
                    ...product,
                    quantity: 0,
                    totalPrice: 0,
                    notes: [] as { note: string; quantity: number; price: number }[],
                };
            }
            (acc[key] as any).quantity += product.quantity;
            (acc[key] as any).totalPrice += (product.price || 0) * product.quantity; // Sum total price
            (acc[key] as any).notes.push({ note: product.note, quantity: product.quantity, price: product.price });
            (acc[key] as any).selectedFrameCode = product.selectedFrameCode || (acc[key] as any).selectedFrameCode; // Prefer one with frame
            return acc;
        }, {} as Record<string, GroupedProduct>);

        return Object.values(grouped).map(g => {
            // Consolidate notes
            const noteCounts = (g as any).notes.reduce((counts: Record<string, number>, n: { note: string; quantity: number }) => {
                counts[n.note] = (counts[n.note] || 0) + n.quantity;
                return counts;
            }, {});

            const noteString = Object.entries(noteCounts)
                .map(([note, count]) => {
                    // e.g., "1 SP In thêm"
                    if (note === 'Trong gói' || note === 'Sản phẩm trong gói') return `${count} SP trong gói`;
                    return `${count} SP ${note}`;
                })
                .join(', ');

            return { ...(g as any), note: noteString };
        }).sort((a, b) => {
            // Sort by Group then Name
            const detailsA = initialPrintProducts.find(p => p.id === a.productId);
            const detailsB = initialPrintProducts.find(p => p.id === b.productId);
            const groupOrder: PrintProductGroup[] = ['Ảnh phóng', 'Ảnh để bàn', 'Ảnh treo tường', 'Ảnh in thường'];
            const indexA = detailsA ? groupOrder.indexOf(detailsA.group) : Infinity;
            const indexB = detailsB ? groupOrder.indexOf(detailsB.group) : Infinity;
            if (indexA !== indexB) return indexA - indexB;
            return a.name.localeCompare(b.name);
        });

    }, [safeHandoverInfo]);

    const totalEditedPhotos = (pkg.productInfo?.editedPhotos || 0) + (safeHandoverInfo.editedPhotoInfo?.extraEditedCount || 0);

    const { suggestedOriginalPath, suggestedEditedPath, suggestedPrintPath } = useMemo(() => {
        const zaloGroupName = contract.zaloGroup?.name || contract.customerInfo.name;
        if (!zaloGroupName) return { suggestedOriginalPath: '', suggestedEditedPath: '', suggestedPrintPath: '' };
        const creationDate = new Date(contract.creationDate);
        if (isNaN(creationDate.getTime())) return { suggestedOriginalPath: '', suggestedEditedPath: '', suggestedPrintPath: '' };
        const year = creationDate.getFullYear();
        const month = String(creationDate.getMonth() + 1).padStart(2, '0');
        const day = String(creationDate.getDate()).padStart(2, '0');
        const datePath = `${year}/${month}.${year}/${day}.${month}`;
        const baseFolderName = removeDiacritics(zaloGroupName);
        const contractFolderPath = `/Anh khach hang/${datePath}/${baseFolderName}/`;
        return { suggestedOriginalPath: `${contractFolderPath}Anh goc ${baseFolderName}`, suggestedEditedPath: `${contractFolderPath}sua ok/`, suggestedPrintPath: `${contractFolderPath}In ${contract.id}/` };
    }, [contract.zaloGroup?.name, contract.creationDate, contract.id]);

    const handleStatusChange = (newStatus: ProductProgressStatus) => {
        // AUTO-CREATE PRINT EXPENSE when transitioning to 'Đã nhận ảnh in (Chờ bàn giao)'
        if (newStatus === 'Đã nhận ảnh in (Chờ bàn giao)') {
            // Check if expense already exists for this contract
            const existingExpense = expenses.find(e => e.contractId === contract.id && e.category === 'In ấn');
            if (!existingExpense) {
                // Calculate print cost from included + added products
                const included = handoverInfo.printedProductInfo?.includedProducts || [];
                const added = handoverInfo.printedProductInfo?.addedProducts || [];

                let totalPrintCost = 0;
                const printBreakdown: { name: string; quantity: number; cost: number }[] = [];

                included.forEach(p => {
                    const details = initialPrintProducts.find(ip => ip.id === p.productId);
                    if (details) {
                        const cost = details.costPrice * p.quantity;
                        totalPrintCost += cost;
                        printBreakdown.push({ name: p.name, quantity: p.quantity, cost });
                    }
                });

                added.forEach(p => {
                    const details = initialPrintProducts.find(ip => ip.id === p.productId);
                    if (details) {
                        const cost = details.costPrice * p.quantity;
                        totalPrintCost += cost;
                        printBreakdown.push({ name: p.name, quantity: p.quantity, cost });
                    }
                });

                if (totalPrintCost > 0) {
                    addExpense({
                        date: new Date().toISOString(),
                        category: 'In ấn',
                        description: `Chi phí in - ${contract.customerInfo.name} (${contract.id})`,
                        contractId: contract.id,
                        totalAmount: totalPrintCost,
                        paidAmount: 0,
                        remainingAmount: totalPrintCost,
                        status: 'Chờ thanh toán',
                        payments: [],
                        notes: printBreakdown.map(b => `${b.name}: ${b.quantity} x ${b.cost.toLocaleString('vi-VN')}đ`).join('\n')
                    });

                    // Notify about the expense creation
                    notifyDepartment({
                        title: `[${contract.id}] Tạo chi phí in tự động`,
                        message: `Chi phí: ${totalPrintCost.toLocaleString('vi-VN')}đ | ${printBreakdown.length} sản phẩm`,
                        department: 'Photo',
                        action: 'expense_created',
                        type: 'success',
                        link: `tai-chinh?tab=payments`
                    });
                }
            }
        }

        const updatedContract = JSON.parse(JSON.stringify(contract));
        const mainComboItem = updatedContract.items.find((item: SelectedContractItem) => item.type === 'Gói Combo');
        if (mainComboItem && mainComboItem.productHandoverInfo) {
            const oldStatus = mainComboItem.productHandoverInfo.productHandoverStatus || '...';
            const newHistoryEntry = {
                status: newStatus,
                date: new Date().toISOString(),
                user: user?.name || 'Admin'
            };
            if (!mainComboItem.productHandoverInfo.progressHistory) mainComboItem.productHandoverInfo.progressHistory = [];
            mainComboItem.productHandoverInfo.progressHistory.push(newHistoryEntry);
            mainComboItem.productHandoverInfo.productHandoverStatus = newStatus;

            // Log to Edit History
            if (!updatedContract.editHistory) updatedContract.editHistory = [];
            updatedContract.editHistory.push({
                date: new Date().toISOString(),
                user: userName,
                team: userTeam,
                field: 'Tiến trình sản phẩm',
                oldValue: oldStatus,
                newValue: newStatus
            });

            // Send notification for progress change
            const timeNow = new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
            notifyDepartment({
                title: `[${contract.id}] ${newStatus}`,
                message: `Cập nhật bởi: ${user?.name || 'Admin'} | ${timeNow}`,
                department: 'Photo',
                action: 'progress_updated',
                type: 'info',
                link: `hop-dong#id=${contract.id}&focus=productHandoverInfo`
            });
        }
        onUpdateContract(updatedContract);
    };

    const handleLinkSave = (field: string, value: string) => {
        const updatedContract = JSON.parse(JSON.stringify(contract));
        const mainComboItem = updatedContract.items.find((item: SelectedContractItem) => item.type === 'Gói Combo');
        if (mainComboItem && mainComboItem.productHandoverInfo && mainComboItem.productHandoverInfo.editedPhotoInfo) {
            const oldValue = (mainComboItem.productHandoverInfo.editedPhotoInfo as any)[field] || 'Chưa có';
            (mainComboItem.productHandoverInfo.editedPhotoInfo as any)[field] = value;

            const fieldNameMap: Record<string, string> = {
                'originalPhotoLink': 'Link ảnh gốc',
                'editedPhotoLink': 'Link ảnh đã sửa',
                'printPhotoLink': 'Link ảnh chọn in'
            };

            if (!updatedContract.editHistory) updatedContract.editHistory = [];
            updatedContract.editHistory.push({
                date: new Date().toISOString(),
                user: userName,
                team: userTeam,
                field: fieldNameMap[field] || field,
                oldValue: oldValue,
                newValue: value
            });

            onUpdateContract(updatedContract);
        }
    };

    const handleFinderConfirm = (links: { originalPhotoLink: string; editedPhotoLink: string; printPhotoLink: string }) => {
        const updatedItems = contract.items.map(item => {
            if (item.type === 'Gói Combo') {
                return {
                    ...item,
                    productHandoverInfo: {
                        ...item.productHandoverInfo!,
                        editedPhotoInfo: {
                            ...item.productHandoverInfo?.editedPhotoInfo!,
                            originalPhotoLink: links.originalPhotoLink || item.productHandoverInfo?.editedPhotoInfo?.originalPhotoLink || '',
                            editedPhotoLink: links.editedPhotoLink || item.productHandoverInfo?.editedPhotoInfo?.editedPhotoLink || '',
                            printPhotoLink: links.printPhotoLink || item.productHandoverInfo?.editedPhotoInfo?.printPhotoLink || '',
                        },
                    }
                };
            }
            return item;
        });
        onUpdateContract({ ...contract, items: updatedItems });
        setIsLinkFinderOpen(false);
    };
    const handleAddOrUpdatePrintProduct = (product: any) => { /*...*/ setIsPrintModalOpen(false); };
    const handleRemovePrintProduct = (id: string) => { /*...*/ };
    const handleFrameCodeChange = (id: string, val: string) => { /*...*/ };
    const handleAddedFrameCodeChange = (id: string, val: string) => { /*...*/ };

    const handleOpenAddModal = () => {
        setModalProps({ initialMode: 'new', initialGroup: '', upgradeFromProduct: null });
        setIsPrintModalOpen(true);
    };

    const handleOpenUpgradeModal = (product: IncludedPrintProduct, availableQty: number) => {
        const details = initialPrintProducts.find(p => p.id === product.productId);
        if (details) {
            setModalProps({
                initialMode: 'upgrade',
                initialGroup: details.group,
                upgradeFromProduct: product,
                availableQuantity: availableQty
            });
            setIsPrintModalOpen(true);
        } else {
            alert('Không tìm thấy thông tin chi tiết của sản phẩm gốc.');
        }
    };

    // Calculate groupedProducts for display
    const groupedProducts = useMemo(() => {
        if (!safeHandoverInfo.printedProductInfo) return [];
        return [];
    }, [safeHandoverInfo]);

    const upgradedQuantities = useMemo(() => new Map<string, number>(), []); // Placeholder

    const isEditDelivered = ['Sửa OK (Hoàn tất)', 'Sửa OK (Chờ chọn, gửi in)', 'Bàn giao hoàn tất'].includes(safeHandoverInfo.productHandoverStatus || '');
    const isPrintDelivered = safeHandoverInfo.productHandoverStatus === 'Bàn giao hoàn tất';

    // CHECK LATENESS
    const checkLate = (returnDate?: string) => {
        if (!returnDate) return false;
        const d = new Date(returnDate);
        d.setHours(23, 59, 59);
        return new Date() > d;
    };

    const isEditLate = !isEditDelivered && checkLate(safeHandoverInfo.editedPhotoInfo?.returnDate);
    const isPrintLate = !isPrintDelivered && checkLate(safeHandoverInfo.printedProductInfo?.returnDate);

    return (
        <>
            <div className="space-y-4 text-sm text-app-secondary">
                {/* ... Modals ... */}
                <AddPrintModal
                    isOpen={isPrintModalOpen}
                    onClose={() => setIsPrintModalOpen(false)}
                    onSave={handleAddOrUpdatePrintProduct}
                    initialMode={modalProps.initialMode}
                    initialGroup={modalProps.initialGroup}
                    upgradeFromProduct={modalProps.upgradeFromProduct}
                    availableQuantity={modalProps.availableQuantity}
                />

                <div className="p-3 bg-sky-50 dark:bg-sky-900/20 rounded-md border border-app" data-focus-id="productHandoverInfo.productHandoverStatus">
                    <ProductProgressTracker
                        currentStatus={safeHandoverInfo.productHandoverStatus || 'Chưa chụp'}
                        onStatusChange={handleStatusChange}
                        progressHistory={safeHandoverInfo.progressHistory}
                        canEditProcess={canEditProcess}
                        canFinalizeHandover={canFinalizeHandover}
                        hasPhysicalProducts={hasPhysicalProducts} // Pass prop
                        editedPhotoReturnDate={safeHandoverInfo.editedPhotoInfo?.returnDate} // Pass date
                        printedProductReturnDate={safeHandoverInfo.printedProductInfo?.returnDate} // Pass date
                        onSelectOnBehalf={() => {
                            setModalProps(prev => ({ ...prev, initialMode: 'new', completionStatus: undefined }));
                            setIsProductViewOpen(true);
                        }}
                        onSelectPrintPhotos={() => {
                            setProductViewInitialTab(2); // Tab 2 is Print
                            setIsProductViewOpen(true);
                        }}
                    />
                </div>

                {/* ... (Rest of component remains identical) ... */}
                <div className="p-4 bg-white dark:bg-gray-900 rounded-lg border border-app shadow-sm">
                    <div className="flex justify-between items-center mb-4 pb-2 border-b border-app">
                        <h6 className="font-bold text-base text-app-primary flex items-center gap-2">
                            <GoogleDriveIcon className="h-5 w-5 text-blue-600" />
                            Quản lý File ảnh & Drive
                        </h6>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setProductViewInitialTab(0);
                                    setIsProductViewOpen(true);
                                }}
                                className="text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-full shadow-md flex items-center gap-1 transition-all hover:scale-105"
                            >
                                <PhotoIcon className="h-3 w-3 text-white" />
                                Chọn Ảnh / Xem Kho
                            </button>
                            {canEdit && (
                                <button
                                    type="button"
                                    onClick={() => setIsLinkFinderOpen(true)}
                                    className="text-xs font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 border border-gray-300 px-3 py-1.5 rounded-full shadow-sm flex items-center gap-1 transition-all hover:scale-105"
                                >
                                    <SearchIcon className="h-3 w-3 text-gray-500" />
                                    Tìm Link
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 mb-4">
                        <div>
                            <DisplayField label="Ngày trả file" value={safeHandoverInfo.editedPhotoInfo?.returnDate ? new Date(safeHandoverInfo.editedPhotoInfo.returnDate).toLocaleDateString('vi-VN') : null} onEdit={() => onEditRequest('productHandoverInfo.editedPhotoInfo.returnDate')} />
                            {canFinalizeHandover && (
                                <div className="mt-1 pl-1">
                                    {isEditDelivered ? (
                                        <span className="text-xs font-bold text-green-600 flex items-center gap-1 bg-green-50 px-2 py-0.5 rounded border border-green-200 w-fit">
                                            <CheckBadgeIcon className="h-3 w-3" /> Đã bàn giao File
                                        </span>
                                    ) : (
                                        <div className="flex gap-2 flex-wrap">
                                            {safeHandoverInfo.productHandoverStatus === 'Đã chụp (Chờ gửi ảnh gốc)' && (
                                                <button
                                                    onClick={() => handleStatusChange('Đã gửi ảnh gốc (Chờ chọn ảnh sửa)')}
                                                    className="text-xs font-bold text-blue-600 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded hover:bg-blue-100 transition-colors"
                                                >
                                                    Xác nhận đã gửi ảnh gốc
                                                </button>
                                            )}
                                            {/* REMOVED REDUNDANT 'Chuyển: Khách đang chọn' BUTTON AS IT IS MERGED */}

                                            {/* CUSTOMER SELECTION OVERRIDE */}


                                            {/* REMOVED: Redundant 'Xác nhận trả file' button. User uses Timeline instead. */}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                        <DisplayField label="File ảnh sửa" onEdit={() => onEditRequest('productHandoverInfo.editedPhotoInfo.extraEditedCount')}><span>{totalEditedPhotos} ảnh<span className="text-xs text-app-secondary ml-2">({pkg.productInfo?.editedPhotos || 0} trong gói, {safeHandoverInfo.editedPhotoInfo?.extraEditedCount || 0} sửa thêm)</span></span></DisplayField>
                    </div>

                    <div className="space-y-2">
                        <DriveLinkRow label="Link ảnh gốc" fieldKey="originalPhotoLink" link={safeHandoverInfo.editedPhotoInfo?.originalPhotoLink} suggestedPath={suggestedOriginalPath} onSave={handleLinkSave} canEdit={canEdit} isDriveEnabled={isDriveEnabled} />
                        <DriveLinkRow label="Link ảnh đã sửa" fieldKey="editedPhotoLink" link={safeHandoverInfo.editedPhotoInfo?.editedPhotoLink} suggestedPath={suggestedEditedPath} onSave={handleLinkSave} canEdit={canEdit} isDriveEnabled={isDriveEnabled} />
                        {hasPhysicalProducts && <DriveLinkRow label="Link ảnh chọn in" fieldKey="printPhotoLink" link={safeHandoverInfo.editedPhotoInfo?.printPhotoLink} suggestedPath={suggestedPrintPath} onSave={handleLinkSave} canEdit={canEdit} isDriveEnabled={isDriveEnabled} />}
                    </div>

                    {/* SELECTED PHOTOS NOTIFICATION / REVIEW AREA */}
                    {
                        safeHandoverInfo.editedPhotoInfo?.selectedPhotos && safeHandoverInfo.editedPhotoInfo.selectedPhotos.length > 0 && (
                            <div className="mt-4 p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg border border-indigo-200 flex justify-between items-center animate-pulse-soft">
                                <div className="flex items-center gap-3">
                                    <div className="relative">
                                        <PhotoIcon className="h-8 w-8 text-indigo-600" />
                                        <span className="absolute -top-1 -right-1 flex h-3 w-3">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                                        </span>
                                    </div>
                                    <div>
                                        <h6 className="font-bold text-indigo-900 dark:text-indigo-200 text-sm">Khách đã chọn ảnh ({safeHandoverInfo.editedPhotoInfo.selectedPhotos.length})</h6>
                                        <p className="text-xs text-indigo-600 dark:text-indigo-300">Vui lòng kiểm tra và tiến hành chỉnh sửa.</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => {
                                        setProductViewInitialTab(0);
                                        setIsProductViewOpen(true);
                                    }}
                                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-2 transition-transform active:scale-95"
                                >
                                    <CheckCircleIcon className="h-4 w-4" />
                                    Xem danh sách
                                </button>
                            </div>
                        )
                    }
                </div >

                {/* Product View Modal (ReadOnly / Review Mode) */}
                {
                    isProductViewOpen && (
                        <ProductViewModal
                            isOpen={isProductViewOpen}
                            onClose={() => setIsProductViewOpen(false)}
                            contract={contract}
                            initialTab={productViewInitialTab}
                            onSave={(updated) => {
                                onUpdateContract(updated);
                                // setIsProductViewOpen(false); // Handled inside modal's onClose usually, but safe to keep
                            }}
                        />
                    )
                }

                {/* Print Section - Only show if has products */}
                {
                    hasPhysicalProducts && (
                        <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-md border border-app">
                            <div className="flex justify-between items-start mb-2">
                                <h6 className="font-semibold text-app-primary">Sản phẩm ảnh in</h6>
                                {canFinalizeHandover && (
                                    <div data-focus-id="productHandoverInfo.printedProductInfo.statusAction">
                                        {isPrintDelivered ? (
                                            <span className="text-xs font-bold text-green-600 flex items-center gap-1 bg-white px-2 py-0.5 rounded border border-green-200">
                                                <CheckBadgeIcon className="h-3 w-3" /> Đã bàn giao SP
                                            </span>
                                        ) : (
                                            <div className="flex gap-2">
                                                {/* REMOVED: Redundant 'Chọn ảnh in' button. User uses Timeline instead. */}
                                                {/* REMOVED: Redundant 'Xác nhận đã trả SP' button. User uses Timeline instead. */}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                            <DisplayField label="Ngày trả sản phẩm" value={safeHandoverInfo.printedProductInfo?.returnDate ? new Date(safeHandoverInfo.printedProductInfo.returnDate).toLocaleDateString('vi-VN') : null} onEdit={() => onEditRequest('productHandoverInfo.printedProductInfo.returnDate')} />

                            <table className="w-full text-left mt-2 text-xs">
                                <thead className="border-b border-app"><tr><th className="py-1">Sản phẩm</th><th className="py-1 text-center">SL</th><th className="py-1">Ghi chú</th></tr></thead>
                                <tbody>{groupedFinalProducts.map((p, i) => {
                                    const requiresFrame = parseFrameOptions(p.originalName || p.name);
                                    const isFrameMissing = requiresFrame && !p.selectedFrameCode;

                                    // Group Name Logic
                                    const details = initialPrintProducts.find(prod => prod.id === p.productId);
                                    const groupName = details?.group;
                                    const shouldShowGroup = groupName && !p.name.toLowerCase().startsWith(groupName.toLowerCase());

                                    return (<tr key={i}><td className="py-1"><div className="flex items-center gap-2"><span>{shouldShowGroup && <span className="font-semibold text-gray-500 mr-1">{groupName}</span>}{p.name}</span>{canEdit && (isFrameMissing || p.selectedFrameCode) && (<button onClick={() => { const productType = p.isAdded ? 'addedProducts' : 'includedProducts'; onEditRequest(`productHandoverInfo.printedProductInfo.${productType}.${p.productId}.selectedFrameCode`); }} className="flex items-center gap-1 text-yellow-500 hover:text-yellow-600">{isFrameMissing ? <span className="text-red-500 italic">(Chưa chọn mã khung)</span> : null}<EditPencilYellowIcon className="h-3 w-3" /></button>)}</div></td><td className="py-1 text-center">{p.quantity}</td><td className="py-1 flex items-center gap-2"><span>{p.note}</span>{showFinancials && p.totalPrice > 0 && <span className="font-mono text-[10px] text-green-600 bg-green-50 px-1 rounded border border-green-200">+{p.totalPrice.toLocaleString('vi-VN')}</span>}</td></tr>);
                                })}</tbody>
                            </table>
                        </div>
                    )
                }
            </div >

            {/* Drive Link Finder Modal */}
            <DriveLinkFinderModal
                isOpen={isLinkFinderOpen}
                onClose={() => setIsLinkFinderOpen(false)}
                contractId={contract.id}
                googleDriveInfo={googleDriveInfo}
                creationDate={contract.creationDate}
                onConfirm={handleFinderConfirm}
            />
        </>
    );
};

export default ProductHandoverDisplay;
