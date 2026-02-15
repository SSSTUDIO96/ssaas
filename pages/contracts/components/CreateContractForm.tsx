
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Page, Contract, CustomerInfo, Salutation, CustomerSource, SelectedContractItem, ContractServiceItemType, ComboPackage, SingleService, PrintProduct, ComboCategory, StudioEventDayDetails, PaymentInstallment, MakeupServiceSelection, PaymentHistoryEntry, Team, SelectedItemCostume, InventoryItem, CustomerProfile, SelectedItemWithDates } from '../../../types';
import { useContracts, useSettings, useInventory, usePersonnel } from '../../../contexts/AppContext';
import { useAuth } from '../../../contexts/AuthContext';
import { useNotification } from '../../../contexts/NotificationContext';
import CustomerInfoSection from './formSections/CustomerInfoSection';
import ServiceSelectionSection from './formSections/ServiceSelectionSection';
import SelectedServicesList from './selectedItems/SelectedServicesList';
import PaymentBreakdown from './PaymentBreakdown';
import { initialSingleServices } from '../../../data/pricing/singleServices';
import { initialPrintProducts } from '../../../data/pricing/printProducts';
import CurrencyInput from '../../../components/CurrencyInput';
import SmartSearchSelect from '../../../components/SmartSearchSelect';
import { generateZaloGroupNameCore, removeDiacritics } from '../../../utils/textUtils';
import { calculateContractTotals, generatePaymentSchedule } from '../../../utils/financialUtils';
import { getVietnamNowISOString, getVietnamDateString } from '../../../utils/dateUtils';
import CostumeSelectionModal from './selectedItems/CostumeSelectionModal';
import { CameraIcon, CheckBadgeIcon, ExclamationTriangleIcon, FolderIcon } from './shared/Icons';
import { googleDriveService, driveBackendProxy } from '../../../services/googleDriveService'; // Import Service
import { contractsApi } from '../../../services/api';
import { uploadImage } from '../../../services/uploadService';
import PrintableContract from './print/PrintableContract';
import html2canvas from 'html2canvas';

const getPrintProductFullName = (p: PrintProduct) => p.name;

interface CreateContractFormProps {
    onSaveContract: (contract: Contract) => void;
    setActivePage: (page: Page) => void;
    initialCustomerData?: Partial<CustomerInfo>;
    initialServiceCategory?: string; // New Prop
}

const CreateContractForm: React.FC<CreateContractFormProps> = ({ onSaveContract, setActivePage, initialCustomerData, initialServiceCategory }) => {
    const { contracts, customers } = useContracts();
    const { staffList } = usePersonnel();
    const { user } = useAuth();
    const { notifyDepartment } = useNotification();
    const { surchargeRates, studioInfo, zaloApiInfo, salaryRules, googleDriveInfo, teams } = useSettings();
    const { inventoryItems } = useInventory();

    const existingAddresses = useMemo(() => {
        const addrSet = new Set<string>();
        contracts.forEach(c => {
            if (c.customerInfo.address) {
                addrSet.add(c.customerInfo.address.trim());
            }
        });
        customers.forEach(c => {
            if (c.address) {
                addrSet.add(c.address.trim());
            }
        });
        return Array.from(addrSet).sort();
    }, [contracts, customers]);

    const [newContract, setNewContract] = useState<Partial<Contract>>({
        customerInfo: {
            salutation: 'Anh',
            source: 'Trực tiếp',
            name: '',
            phone: '',
            address: '',
            sourceDetail: '',
            ...initialCustomerData
        },
        items: [],
        totalAmount: 0,
        totalDiscount: 0,
        finalAmount: 0,
        paymentSchedule: [],
        cachedConfig: surchargeRates
    });

    // Auto-update if initial data changes
    useEffect(() => {
        if (initialCustomerData) {
            setNewContract(prev => ({
                ...prev,
                customerInfo: {
                    ...prev.customerInfo!,
                    ...initialCustomerData
                }
            }));
        }
    }, [initialCustomerData]);

    const [deposit, setDeposit] = useState(0);
    const [initialPaymentMethod, setInitialPaymentMethod] = useState<'Tiền mặt' | 'Chuyển khoản'>('Chuyển khoản');
    const [initialProofImage, setInitialProofImage] = useState<string | null>(null);
    const [zaloGroupNameCore, setZaloGroupNameCore] = useState('');
    const tempContractId = useMemo(() => `TEMP-${Date.now()}`, []);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const cameraInputRef = useRef<HTMLInputElement>(null);

    const [isCreatingFolders, setIsCreatingFolders] = useState(false); // New State

    // Contract Creation Date State - defaults to current date
    const [contractCreationDate, setContractCreationDate] = useState<string>(getVietnamDateString());

    // Validation State
    const [validationErrors, setValidationErrors] = useState<string[]>([]);

    const [isCostumeModalOpen, setIsCostumeModalOpen] = useState(false);

    const mainPackageItem = newContract.items?.find(i => i.type === 'Gói Combo');
    const mainPackageCategory = mainPackageItem ? (mainPackageItem.item as ComboPackage).category : null;
    const pkg = mainPackageItem?.item as ComboPackage;

    const shootDate = mainPackageItem?.shootDayInfo?.date;
    const todayStr = getVietnamDateString();

    // Director check - Directors have full access to all fields
    const isDirector = user?.title === 'Giám Đốc' || user?.title === 'Phó giám đốc';

    const [recipientId, setRecipientId] = useState<string>('');

    // Auto-set Sale personnel if user is Sale
    useEffect(() => {
        if (user && user.team === 'Sale') {
            setRecipientId(String(user.id));
        }
    }, [user]);

    const [initialRecipientId, setInitialRecipientId] = useState<string>(''); // Kept for backward compatibility if needed, but primary logic moves to recipientId
    useEffect(() => {
        if (user) {
            setInitialRecipientId(String(user.id));
        }
    }, [user]);

    // Logic gợi ý tiền cọc / Thanh toán Lần 1
    useEffect(() => {
        // --- LOGIC GỘP NGÀY CHỤP & KÝ HỢP ĐỒNG ---
        const isSameDayShoot = shootDate === todayStr;

        let suggestedPayment1 = 500000; // Mặc định chung

        if (mainPackageCategory === 'Cưới Studio' && pkg) {
            if (isSameDayShoot) {
                // Nếu chụp luôn trong ngày -> Gợi ý Cọc (1tr) + 60% Giá Gói
                const package60Percent = (pkg.salePrice * 0.6);
                suggestedPayment1 = 1000000 + package60Percent;
                // Round to 100k
                suggestedPayment1 = Math.round(suggestedPayment1 / 100000) * 100000;
            } else {
                suggestedPayment1 = 1000000; // Chỉ cọc
            }
        } else if (mainPackageCategory === 'Baby') {
            suggestedPayment1 = 300000;
        } else if (mainPackageCategory === null) {
            suggestedPayment1 = 0;
        }

        // Logic kiểm tra nếu người dùng chưa sửa tay thì update
        const isDefaultValue = deposit === 0 || deposit === 500000 || deposit === 1000000 || deposit === 300000;

        // Always update if switching to "Same Day" mode to be helpful
        if (isDefaultValue || isSameDayShoot) {
            setDeposit(suggestedPayment1);
        }
    }, [mainPackageCategory, shootDate, todayStr, pkg]);

    useEffect(() => {
        // Generate name using new template logic
        const nameCore = generateZaloGroupNameCore(newContract, zaloApiInfo.groupTemplates);
        setZaloGroupNameCore(nameCore);
    }, [newContract.items, newContract.customerInfo, zaloApiInfo.groupTemplates]);

    useEffect(() => {
        if (!newContract.items) return;

        const { totalAmount, totalDiscount, finalAmount } = calculateContractTotals(newContract.items, surchargeRates);
        // Use contractCreationDate instead of current date for payment schedule
        const schedule = generatePaymentSchedule(finalAmount, deposit, newContract.items, surchargeRates, contractCreationDate);

        setNewContract(prev => {
            if (prev.totalAmount !== totalAmount ||
                prev.finalAmount !== finalAmount ||
                JSON.stringify(prev.paymentSchedule) !== JSON.stringify(schedule)) {

                return {
                    ...prev,
                    totalAmount,
                    totalDiscount,
                    finalAmount,
                    paymentSchedule: schedule,
                };
            }
            return prev;
        });
    }, [newContract.items, deposit, surchargeRates, contractCreationDate]);

    // --- QR GENERATION ---
    const qrUrl = useMemo(() => {
        if (initialPaymentMethod !== 'Chuyển khoản' || deposit <= 0) return null;
        if (!studioInfo.bankAccount || !studioInfo.bankAccount.bankName || !studioInfo.bankAccount.accountNumber) return null;

        const bank = studioInfo.bankAccount;

        // --- CUSTOMER INFO FOR QR CONTENT ---
        const custName = newContract.customerInfo?.name || '';
        const salutation = newContract.customerInfo?.salutation || '';

        // Format: "[Danh Xung] [Ten] DAT COC [SERVICE] [STUDIO_NAME]"
        let serviceType = 'CHUP ANH';

        // Context Check
        const isMakeup = newContract.items?.some(i => i.type === 'Dịch vụ lẻ' && (i.item as SingleService).category === 'Makeup');
        if (isMakeup && !mainPackageItem) serviceType = 'MAKEUP';

        const rawContent = `${salutation} ${custName} DAT COC ${serviceType} ${studioInfo.name || 'STUDIO'}`;

        const cleanContent = removeDiacritics(rawContent)
            .replace(/[^a-zA-Z0-9 ]/g, ' ') // Allow letters, numbers, spaces
            .trim()
            .toUpperCase();

        // Limit length for banking compatibility
        const finalContent = cleanContent.substring(0, 50);

        const addInfo = encodeURIComponent(finalContent);
        const accountName = encodeURIComponent(bank.accountHolder);

        return `https://img.vietqr.io/image/${bank.bankName}-${bank.accountNumber}-compact2.png?amount=${deposit}&addInfo=${addInfo}&accountName=${accountName}`;
    }, [initialPaymentMethod, deposit, studioInfo.bankAccount, newContract.customerInfo?.name, newContract.customerInfo?.salutation]);

    const handleCustomerInfoChange = (field: keyof CustomerInfo, value: string | Salutation | CustomerSource) => {
        const newCustomerInfo = { ...newContract.customerInfo, [field]: value };

        if (field === 'source' && value === 'Trực tiếp') {
            newCustomerInfo.sourceDetail = '';
        }
        setNewContract(prev => ({ ...prev, customerInfo: newCustomerInfo as CustomerInfo }));

        // Clear error if user starts typing
        if (validationErrors.length > 0) setValidationErrors([]);
    };

    const handleAddService = (item: ComboPackage | SingleService | PrintProduct, type: ContractServiceItemType) => {
        const newItem: SelectedContractItem = {
            id: `item-${Date.now()}`,
            type: type,
            item: item,
            quantity: 1,
            discountType: 'amount',
            discountValue: 0,
            priceAdjustments: [],
        };

        if (type === 'Gói Combo') {
            const pkg = item as ComboPackage;
            newItem.memberInfo = {};

            const initialPersonnel: { [key in Team]?: number } = {};
            if (user) {
                if (['Photo', 'Makeup', 'Sale', 'Lễ Tân'].includes(user.team)) {
                    initialPersonnel[user.team] = user.id;
                }
            }

            newItem.shootDayInfo = {
                personnel: initialPersonnel,
                concepts: Array(pkg.shootInfo.concepts || 1).fill(null).map(() => ({
                    conceptId: '',
                    customConceptDescription: '',
                    costumes: {},
                    makeupAssignments: {}
                })),
                locationType: pkg.locationType || 'studio',
                otherLocationAddress: pkg.defaultLocation || ''
            };
            newItem.productHandoverInfo = {
                assignedStaffId: undefined,
                editedPhotoInfo: {
                    extraEditedCount: 0,
                },
                printedProductInfo: {
                    includedProducts: pkg.productInfo.includedPrints.map(p => {
                        const productDetails = initialPrintProducts.find(prod => prod.id === p.productId);
                        const canonicalName = productDetails ? getPrintProductFullName(productDetails) : p.name;
                        return {
                            ...p,
                            name: canonicalName,
                            originalName: canonicalName
                        };
                    }),
                    addedProducts: [],
                },
                productHandoverStatus: 'Chưa chụp'
            };

            if (pkg.category === 'Cưới Studio') {
                const defaultEventDayState = (hasEvent: boolean, isEngagement: boolean): StudioEventDayDetails => {
                    const eventDetailsFromPkg = isEngagement ? pkg.eventDays?.engagement : pkg.eventDays?.wedding;

                    let makeupLocationType: MakeupServiceSelection['locationType'] = 'studio';
                    if (eventDetailsFromPkg?.makeupLocation === 'Tại nhà') {
                        makeupLocationType = 'home_bride';
                    } else if (eventDetailsFromPkg?.makeupLocation === 'Tại studio') {
                        makeupLocationType = 'studio';
                    }

                    const eventMakeupStaffId = (hasEvent && user?.team === 'Makeup') ? user.id : undefined;
                    const eventPhotoStaffId = (hasEvent && user?.team === 'Photo') ? user.id : undefined;

                    return {
                        date: undefined,
                        makeup: {
                            useService: hasEvent && eventDetailsFromPkg?.makeupSessions > 0,
                            staffId: eventMakeupStaffId,
                            extraServices: [],
                            locationType: makeupLocationType
                        },
                        photography: {
                            useService: hasEvent && !!eventDetailsFromPkg?.photography,
                            staffId: eventPhotoStaffId
                        },
                        costumes: {
                            groom: { useService: hasEvent && ((eventDetailsFromPkg as any)?.groomAoDai > 0 || (eventDetailsFromPkg as any)?.groomSuit > 0), items: [], notes: '', status: 'Chưa chuẩn bị' },
                            bride: { useService: hasEvent && ((eventDetailsFromPkg as any)?.brideAoDai > 0 || (eventDetailsFromPkg as any)?.brideDress > 0), items: [], notes: '', status: 'Chưa chuẩn bị' },
                            groomsmen: { useService: hasEvent && (eventDetailsFromPkg as any)?.groomsmenAoDai > 0, items: [], notes: '', status: 'Chưa chuẩn bị' },
                            bridesmaids: { useService: hasEvent && (eventDetailsFromPkg as any)?.bridesmaidsAoDai > 0, items: [], notes: '', status: 'Chưa chuẩn bị' },
                            extraRentals: [],
                        }
                    }
                };

                const isEngagement = !!pkg.eventDays?.engagement;
                const isWedding = !!pkg.eventDays?.wedding;

                newItem.studioWeddingDetails = {
                    engagementDay: defaultEventDayState(isEngagement, true),
                    weddingDay: defaultEventDayState(isWedding, false),
                };
            }

            // PSC (Phóng Sự Cưới) - Initialize photographer assignments
            if (pkg.category === 'PSC' && pkg.pscConfig) {
                const photoCount = pkg.pscConfig.photoCount || 1;
                const photographers: { staffId?: number; startTime?: string; endTime?: string; location?: string; locationAddress?: string }[] = [];

                // Create empty photographer slots based on package config
                for (let i = 0; i < photoCount; i++) {
                    photographers.push({
                        staffId: undefined,
                        startTime: undefined,
                        endTime: undefined,
                        location: undefined,
                        locationAddress: undefined
                    });
                }

                newItem.pscDetails = {
                    eventDate: undefined,
                    photographers: photographers,
                    locationType: 'venue',
                    locationAddress: undefined
                };
            }
        }


        if (type === 'Dịch vụ lẻ') {
            const singleService = item as SingleService;
            if (singleService.category === 'Makeup') {
                const globalMakeupMode = surchargeRates.makeup?.calculationMode || 'km';
                newItem.makeupDetail = {
                    useService: true,
                    staffId: user?.team === 'Makeup' ? user.id : undefined,
                    extraServices: [],
                    locationType: 'studio',
                    feeMode: globalMakeupMode,
                };
                newItem.executionDate = contractCreationDate;
                newItem.completionStatus = {
                    Makeup: false
                };
            }
        }

        setNewContract(prev => ({
            ...prev,
            items: [...(prev.items || []), newItem]
        }));

        // Clear item error if any
        setValidationErrors(prev => prev.filter(e => !e.includes('Dịch vụ')));
    };

    const handleAddRentals = (selectedItems: SelectedItemWithDates[]) => {
        const newItems = selectedItems.map(rental => {
            const masterItem = inventoryItems.find(i => i.id === rental.inventoryItemId);
            const singleServiceItem: SingleService = {
                id: `RENT-${rental.inventoryItemId}-${rental.variantId}`,
                category: 'Thuê đồ',
                name: rental.name + (rental.size ? ` (Size ${rental.size})` : ''),
                price: rental.rentalPrice || masterItem?.rentalPrice || 0,
                costumeId: rental.inventoryItemId,
            };

            const contractItem: SelectedContractItem = {
                id: `rent-${Date.now()}-${Math.random()}`,
                type: 'Dịch vụ lẻ',
                item: singleServiceItem,
                quantity: rental.quantity,
                discountType: rental.discountType || 'amount',
                discountValue: rental.discountValue || 0,
                priceAdjustments: [],
                rentalDates: rental.rentalDates || {
                    pickupDate: '',
                    usageDate: '',
                    returnDate: ''
                }
            };
            return contractItem;
        });

        setNewContract(prev => ({
            ...prev,
            items: [...(prev.items || []), ...newItems]
        }));
        setIsCostumeModalOpen(false);
        // Clear item error if any
        setValidationErrors(prev => prev.filter(e => !e.includes('Dịch vụ')));
    };

    const handleUpdateServiceItem = (index: number, updatedItem: SelectedContractItem) => {
        setNewContract(prev => {
            if (!prev || !prev.items) return prev;
            const newItems = [...prev.items];
            newItems[index] = updatedItem;
            return { ...prev, items: newItems };
        });
    };

    const handleRemoveService = (index: number) => {
        setNewContract(prev => ({
            ...prev,
            items: (prev.items || []).filter((_, i) => i !== index),
        }));
    };

    const [proofUploading, setProofUploading] = useState(false);
    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setProofUploading(true);
            try {
                const url = await uploadImage(e.target.files[0], 'payments');
                setInitialProofImage(url);
                setValidationErrors(prev => prev.filter(e => !e.includes('Ảnh xác thực')));
            } catch (error) {
                console.error('Upload failed:', error);
                alert('Upload ảnh thất bại. Vui lòng thử lại.');
            } finally {
                setProofUploading(false);
            }
        }
    };

    const handleSelectCustomer = (phone: string) => {
        const customer = customers.find(c => c.phone === phone);
        if (customer) {
            setNewContract(prev => ({
                ...prev,
                customerInfo: {
                    ...prev.customerInfo!,
                    name: customer.name,
                    phone: customer.phone,
                    address: customer.address || prev.customerInfo!.address,
                    source: customer.source as any,
                    customerId: customer.id
                }
            }));
            // Clear customer errors
            setValidationErrors(prev => prev.filter(e => !e.includes('Tên') && !e.includes('Số điện thoại')));
        }
    };

    const handleCreateContract = () => {
        // --- VALIDATION LOGIC ---
        const errors: string[] = [];

        if (!newContract.customerInfo?.name?.trim()) {
            errors.push('Họ tên khách hàng là bắt buộc.');
        }
        if (!newContract.customerInfo?.phone?.trim()) {
            errors.push('Số điện thoại là bắt buộc.');
        }
        if (!newContract.items || newContract.items.length === 0) {
            errors.push('Hợp đồng cần ít nhất một Dịch vụ/Sản phẩm.');
        }
        if (deposit > 0 && !initialProofImage) {
            errors.push('Vui lòng tải ảnh xác thực cho khoản Thanh toán Lần 1.');
        }

        if (errors.length > 0) {
            setValidationErrors(errors);
            // Scroll to top or to the error block
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        const generateContractId = (): string => {
            const mainPackage = newContract.items?.find(i => i.type === 'Gói Combo');
            let code = 'LE';

            if (mainPackage) {
                code = (mainPackage.item as ComboPackage).id;
            } else {
                // Check for Single Makeup
                const hasMakeup = newContract.items?.some(i => i.type === 'Dịch vụ lẻ' && (i.item as SingleService).category === 'Makeup');
                if (hasMakeup) code = 'MD';
            }

            // Use contractCreationDate instead of current date
            const [year, month, day] = contractCreationDate.split('-');
            const dateStr = `${day}${month}${year.slice(-2)}`;

            // Count contracts on the same creation date
            const creationDateContracts = contracts.filter(c => {
                const creationDateStr = c.creationDate.split('T')[0];
                return creationDateStr === contractCreationDate;
            }).length;

            const sequence = String(creationDateContracts + 1).padStart(2, '0');

            return `${code}.${dateStr}.${sequence}`;
        };

        const contractId = generateContractId();

        // Use the displayed core name (which already includes template logic)
        // If the core name already has the ID (from manual edit or template), use it.
        // Otherwise, prepend ID.
        // To be safe and consistent with previous logic, we ensure ID is at the start.
        let finalZaloName = zaloGroupNameCore.trim();
        if (!finalZaloName.startsWith(contractId)) {
            finalZaloName = `${contractId} ${finalZaloName}`;
        }

        let effectiveRecipientId = recipientId ? Number(recipientId) : (user ? user.id : 0);

        // Fallback or override logic if needed
        if (user && user.team === 'Sale' && !recipientId) {
            effectiveRecipientId = user.id;
        }

        // Use contractCreationDate for payment date
        const initialPayment: PaymentHistoryEntry[] = deposit > 0 ? [{
            id: `payment-${Date.now()}`,
            date: contractCreationDate,
            amount: deposit,
            notes: 'Thanh toán Lần 1 (Cọc/Gói)',
            method: initialPaymentMethod,
            recipientId: effectiveRecipientId,
            proofImageUrl: initialProofImage || undefined,
        }] : [];

        // 1. Construct the Base Contract
        // Convert contractCreationDate to ISO string with time (use noon to avoid timezone issues)
        const creationDateISO = `${contractCreationDate}T12:00:00+07:00`;
        let finalContract: Contract = {
            id: contractId,
            creationDate: creationDateISO,
            customerInfo: newContract.customerInfo!,
            items: newContract.items!,
            totalAmount: newContract.totalAmount ?? 0,
            totalDiscount: newContract.totalDiscount ?? 0,
            finalAmount: newContract.finalAmount ?? 0,
            deposit: deposit,
            paymentSchedule: newContract.paymentSchedule!,
            paymentHistory: initialPayment,
            zaloGroup: { name: finalZaloName, link: '' },
            status: 'Đang thực hiện',
            editHistory: [],
            cachedConfig: surchargeRates,
            salarySnapshot: {
                capturedAt: getVietnamNowISOString(),
                rules: salaryRules,
                version: `v${Date.now()}`,
                teamModes: teams.reduce((acc, team) => {
                    const teamModes: Record<string, any[]> = {};
                    if (team.titleConfigs) {
                        Object.entries(team.titleConfigs).forEach(([titleKey, config]: [string, any]) => {
                            teamModes[titleKey] = config.salaryModes || [];
                        });
                    }
                    // Also store team-level default modes
                    teamModes['__default'] = team.salaryModes || [];
                    acc[team.id] = teamModes;
                    return acc;
                }, {} as Record<string, Record<string, any[]>>)
            }
        };

        // 2. FOLDER CREATION & SAVE LOGIC
        // ★ SAVE CONTRACT IMMEDIATELY — Drive folder creation runs in background
        onSaveContract(finalContract);
        alert(`Hợp đồng ${finalContract.id} đã được tạo thành công!`);
        setActivePage('hop-dong-danh-sach');

        // 3. BACKGROUND: Create Drive folders (fire-and-forget, non-blocking)
        const useServiceAccount = !!googleDriveInfo.serviceAccountKey;
        const driveEnabled = googleDriveInfo.integration?.enabled && googleDriveInfo.integration.autoCreateFolders;

        console.log('[Drive] Config:', {
            useServiceAccount,
            driveEnabled,
            integrationEnabled: googleDriveInfo.integration?.enabled,
            autoCreate: googleDriveInfo.integration?.autoCreateFolders,
            hasServiceAccountKey: !!googleDriveInfo.serviceAccountKey,
            rootFolderId: googleDriveInfo.rootFolderId
        });

        if (useServiceAccount || driveEnabled) {
            const rootId = googleDriveInfo.rootFolderId || 'root';

            console.log('[Drive] Starting folder creation...', { useServiceAccount, rootId });

            // Run in background — do NOT await
            (async () => {
                try {
                    let links: { originalUrl: string; editedUrl: string; printUrl: string; contractFolderId: string; hdFolderId?: string };

                    if (useServiceAccount) {
                        // ★ SERVICE ACCOUNT MODE: Backend proxy (zero popup)
                        console.log('[Drive] Using Service Account (backend proxy)...');
                        links = await driveBackendProxy.createFolders(
                            finalContract.id,
                            finalZaloName,
                            rootId,
                            finalContract.creationDate
                        );
                    } else {
                        // ★ CLIENT-SIDE MODE: OAuth popup (legacy)
                        const apiKey = googleDriveInfo.integration!.apiKey;
                        const clientId = googleDriveInfo.integration?.clientId || '';
                        if (!apiKey) {
                            console.warn("⚠️ Google Drive API Key missing. Skipping folder creation.");
                            return;
                        }
                        links = await googleDriveService.createContractFolderStructure(
                            finalContract.id,
                            finalZaloName,
                            rootId,
                            apiKey,
                            finalContract.creationDate,
                            clientId,
                            googleDriveInfo.accountEmail
                        );
                    }

                    // UPDATE CONTRACT WITH LINKS (via onSaveContract again to persist links)
                    const updatedItems = finalContract.items.map(item => {
                        if (item.type === 'Gói Combo') {
                            return {
                                ...item,
                                productHandoverInfo: {
                                    ...item.productHandoverInfo!,
                                    editedPhotoInfo: {
                                        ...item.productHandoverInfo?.editedPhotoInfo!,
                                        originalPhotoLink: links.originalUrl || '',
                                        editedPhotoLink: links.editedUrl || '',
                                        printPhotoLink: links.printUrl || '',
                                    },
                                }
                            };
                        }
                        return item;
                    });

                    const updatedContract: Contract = {
                        ...finalContract,
                        items: updatedItems,
                        driveFolderId: links.contractFolderId,
                        editHistory: [
                            ...finalContract.editHistory,
                            {
                                date: getVietnamNowISOString(),
                                user: 'System',
                                team: 'System',
                                field: 'Tự động tạo Folder',
                                oldValue: '...',
                                newValue: 'Đã tạo xong trên Drive'
                            }
                        ]
                    };

                    // Save updated contract with Drive links via API UPDATE (not create)
                    try {
                        await contractsApi.update(finalContract.id, updatedContract);
                        console.log('[Drive] ✅ Contract updated with Drive links:', finalContract.id);
                    } catch (updateErr) {
                        console.error('[Drive] ❌ Failed to update contract with Drive links:', updateErr);
                    }

                    // --- AUTO-SAVE CONTRACT IMAGE (background) ---
                    try {
                        const element = document.getElementById('hidden-contract-capture');
                        if (element) {
                            await new Promise(r => setTimeout(r, 1000));
                            const canvas = await html2canvas(element, { scale: 1.5, useCORS: true, backgroundColor: '#ffffff' });
                            const base64Data = canvas.toDataURL('image/png').split(',')[1];

                            if (useServiceAccount) {
                                // Upload via backend proxy
                                const now = new Date();
                                const versionTag = `${now.getDate().toString().padStart(2, '0')}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getFullYear().toString().slice(-2)}_${now.getHours().toString().padStart(2, '0')}${now.getMinutes().toString().padStart(2, '0')}`;
                                const uploadFolderId = links.hdFolderId || links.contractFolderId;
                                await driveBackendProxy.uploadFile(
                                    uploadFolderId,
                                    `HD_${finalContract.id}_${versionTag}.png`,
                                    base64Data,
                                    'image/png'
                                );
                                console.log("[Drive] Auto-saved contract image via Service Account.");
                            } else {
                                const accessToken = (window as any).gapi?.client?.getToken()?.access_token;
                                const uploadApiKey = googleDriveInfo.integration?.apiKey;
                                if (accessToken && uploadApiKey) {
                                    await googleDriveService.uploadContractImage(
                                        finalContract,
                                        base64Data,
                                        rootId,
                                        uploadApiKey,
                                        accessToken,
                                        finalContract.creationDate
                                    );
                                    console.log("[Drive] Auto-saved contract image.");
                                }
                            }
                        }
                    } catch (imgErr) {
                        console.error("[Drive] Auto-save image failed:", imgErr);
                    }

                    console.log(`[Drive] Folder created successfully for ${finalContract.id}`);

                } catch (error: any) {
                    console.error("[Drive] Failed to auto-create folders:", error);
                    // Show error notification (non-blocking toast)
                    notifyDepartment({
                        title: `[Drive] Lỗi tạo Folder`,
                        message: `Không thể tạo thư mục Drive cho HĐ ${finalContract.id}. Lỗi: ${error?.message || 'Unknown'}`,
                        department: 'Sale',
                        action: 'drive_error',
                        type: 'warning'
                    });
                }
            })();
        }
    };

    const fieldsetClassName = "border border-app p-6 rounded-md bg-app-card";
    const legendClassName = "text-lg font-semibold text-app-primary px-2";

    return (
        <div className="bg-gray-50 dark:bg-gray-900/50 p-4 md:p-8 rounded-lg">
            {isCostumeModalOpen && (
                <CostumeSelectionModal
                    isOpen={isCostumeModalOpen}
                    onClose={() => setIsCostumeModalOpen(false)}
                    onSave={handleAddRentals}
                    alreadySelected={[]}
                    selectionMode="multi-quantity"
                    mode="rent-more"
                    initialFilters={{ category: 'Trang phục' }}
                    usageContext={{ contractId: tempContractId, startDate: getVietnamDateString(), endDate: getVietnamDateString() }}
                />
            )}

            <div className="max-w-5xl mx-auto">
                <h3 className="text-2xl font-bold text-app-primary mb-6 text-center">Tạo Hợp Đồng Mới</h3>

                <form className="space-y-8">
                    <CustomerInfoSection
                        customerInfo={newContract.customerInfo!}
                        onCustomerInfoChange={handleCustomerInfoChange}
                        fieldsetClassName={fieldsetClassName}
                        legendClassName={legendClassName}
                        availableCustomers={customers}
                        onSelectCustomer={handleSelectCustomer}
                        existingAddresses={existingAddresses}
                    />

                    {initialServiceCategory && (
                        <div className="p-3 bg-blue-50 border border-blue-100 rounded mb-4 text-sm text-blue-800">
                            💡 Khách đang quan tâm đến: <strong>{initialServiceCategory}</strong>. Vui lòng chọn gói tương ứng bên dưới.
                        </div>
                    )}

                    <ServiceSelectionSection
                        onAddService={handleAddService}
                        onOpenCostumeModal={() => setIsCostumeModalOpen(true)}
                        fieldsetClassName={fieldsetClassName}
                        legendClassName={legendClassName}
                        initialCategory={initialServiceCategory}
                    />

                    <SelectedServicesList
                        items={newContract.items || []}
                        onUpdateItem={handleUpdateServiceItem}
                        onRemoveItem={handleRemoveService}
                        customerInfo={newContract.customerInfo!}
                        contractId={tempContractId}
                        isCreating={true}
                    />

                    <fieldset className={fieldsetClassName}>
                        <legend className={legendClassName}>Chi Tiết Thanh Toán</legend>
                        <PaymentBreakdown items={newContract.items || []} />
                    </fieldset>

                    {/* Zalo group section hidden during creation - can be edited after contract is created */}
                    {/* <fieldset className={fieldsetClassName}>
                        <legend className={legendClassName}>Thông tin nhóm Zalo</legend>
                        <div className="max-w-lg mx-auto">
                            <label className="text-sm font-medium text-app-secondary mb-1">Tên nhóm Zalo (Tự động theo cấu trúc)</label>
                            <div className="flex gap-2">
                                <span className="p-2 bg-gray-200 dark:bg-gray-700 rounded-l-md border border-r-0 border-app text-gray-500 text-sm flex items-center">
                                    (Mã HĐ sẽ tự điền)
                                </span>
                                <input
                                    type="text"
                                    value={zaloGroupNameCore}
                                    onChange={(e) => setZaloGroupNameCore(e.target.value)}
                                    className="block w-full text-sm p-2 border rounded-r-md bg-app-card border-app"
                                />
                            </div>
                            <p className="text-xs text-app-secondary mt-1">Cấu trúc: {zaloApiInfo.groupTemplates?.general || 'Mặc định'}</p>
                        </div>
                    </fieldset> */}

                    <fieldset className={fieldsetClassName}>
                        <legend className={legendClassName}>Thông tin Sale & Thanh toán</legend>
                        <div className="space-y-6 max-w-lg mx-auto">

                            {/* SALE ASSIGNMENT */}
                            <div>
                                <label className="text-sm font-medium text-app-secondary mb-1">Nhân viên Sale phụ trách</label>
                                <SmartSearchSelect
                                    value={recipientId}
                                    onChange={setRecipientId}
                                    options={staffList.filter(s => s.team === 'Sale' || s.team === 'Administrator' || s.title.includes('Giám Đốc')).map(s => ({ value: String(s.id), label: s.name }))}
                                    placeholder="-- Chọn Sale --"
                                    className="block w-full text-sm p-2 border rounded-md bg-app-card border-app"
                                    disabled={user?.team === 'Sale' && !isDirector}
                                    allowClear={true}
                                />
                                {user?.team === 'Sale' && <p className="text-xs text-green-600 mt-1">* Đã tự động chọn bạn</p>}
                            </div>

                            <div className="border-t border-gray-200 dark:border-gray-700 my-4"></div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm font-medium text-app-secondary mb-1">Thanh toán Lần 1 (VND)</label>
                                    <CurrencyInput
                                        value={String(deposit)}
                                        onChange={val => setDeposit(Number(val) || 0)}
                                    />
                                    <p className="text-xs text-gray-400 italic mt-1">
                                        (Thường là Cọc giữ lịch hoặc Cọc + 60% nếu chụp ngay)
                                    </p>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-app-secondary mb-1">Hình thức thanh toán</label>
                                    <select value={initialPaymentMethod} onChange={e => setInitialPaymentMethod(e.target.value as any)} className="block w-full text-sm p-2.5 border rounded-md bg-app-card border-app">
                                        <option value="Chuyển khoản">Chuyển khoản</option>
                                        <option value="Tiền mặt">Tiền mặt</option>
                                    </select>
                                </div>
                            </div>

                            {qrUrl && (
                                <div className="mt-4 flex flex-col items-center justify-center p-6 bg-blue-50 border border-blue-200 rounded-xl animate-fade-in shadow-md">
                                    <p className="text-sm font-bold text-blue-800 mb-3 uppercase tracking-wide">Quét mã để đặt cọc</p>
                                    <img src={qrUrl} alt="QR Code" className="w-96 h-auto object-contain shadow-xl border-4 border-white rounded-xl" />

                                    <div className="mt-4 text-center space-y-1">
                                        <p className="text-sm font-bold text-blue-900">{studioInfo.bankAccount?.bankName}</p>
                                        <p className="text-xl font-mono font-black text-blue-700 tracking-widest">{studioInfo.bankAccount?.accountNumber}</p>
                                        <p className="text-xs font-bold text-blue-500 uppercase">{studioInfo.bankAccount?.accountHolder}</p>
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="text-sm font-bold text-app-primary mb-1 block">
                                    Minh chứng (Bắt buộc nếu có thanh toán) *
                                </label>

                                {!initialProofImage && deposit > 0 && (
                                    <div className="flex items-center gap-2 mb-2 text-xs text-red-500 font-medium">
                                        <ExclamationTriangleIcon className="h-4 w-4" />
                                        <span>Vui lòng tải ảnh xác thực giao dịch</span>
                                    </div>
                                )}

                                <div className="flex items-center gap-4">
                                    <input type="file" ref={cameraInputRef} onChange={handleFileChange} accept="image/*" capture="environment" className="hidden" />
                                    <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />

                                    <button type="button" onClick={() => cameraInputRef.current?.click()} className="text-sm px-3 py-2 border rounded-md bg-white hover:bg-gray-100 dark:bg-gray-700 dark:hover:bg-gray-600 border-app flex items-center gap-1 shadow-sm">
                                        <CameraIcon className="h-4 w-4" /> Chụp ảnh
                                    </button>
                                    <button type="button" onClick={() => fileInputRef.current?.click()} className="text-sm px-3 py-2 border rounded-md bg-white hover:bg-gray-100 dark:bg-gray-700 dark:hover:bg-gray-600 border-app shadow-sm">
                                        Tải ảnh lên
                                    </button>

                                    {initialProofImage && (
                                        <div className="relative group">
                                            <img src={initialProofImage} alt="Proof" className="h-12 w-12 object-cover rounded-md border border-green-300" />
                                            <div className="absolute -top-1 -right-1 bg-green-500 text-white rounded-full p-0.5 shadow-sm">
                                                <CheckBadgeIcon className="h-3 w-3" />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="p-4 border border-dashed border-app rounded-md bg-app-bg">
                                <label className="text-sm font-medium text-app-secondary mb-2 block">Lịch trình thanh toán gợi ý:</label>
                                {newContract.paymentSchedule && newContract.paymentSchedule.length > 0 ? (
                                    <ul className="space-y-2 text-sm text-app-secondary list-disc list-inside">
                                        {newContract.paymentSchedule.map((p, i) => (
                                            <li key={i}>
                                                <span className="font-semibold text-app-primary">{p.amount.toLocaleString('vi-VN')} đ</span> - {p.description} <span className="italic">({p.dateDescription})</span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-app-secondary italic">Nhập tiền thanh toán lần 1 để xem lịch trình.</p>
                                )}
                            </div>
                        </div>
                    </fieldset>

                    {/* Contract Creation Date Section */}
                    <fieldset className={fieldsetClassName}>
                        <legend className={legendClassName}>Ngày tạo hợp đồng</legend>
                        <div className="max-w-lg mx-auto">
                            <p className="text-sm text-app-secondary mb-3">
                                Mặc định là ngày hôm nay. Thay đổi nếu cần ghi nhận ngày tạo khác.
                            </p>
                            <div className="flex items-center gap-4">
                                <input
                                    type="date"
                                    value={contractCreationDate}
                                    onChange={(e) => setContractCreationDate(e.target.value)}
                                    className="block w-full max-w-xs text-sm p-2.5 border rounded-md bg-app-card border-app focus:ring-2 focus:ring-blue-500"
                                />
                                <button
                                    type="button"
                                    onClick={() => setContractCreationDate(getVietnamDateString())}
                                    className="text-sm px-3 py-2 border rounded-md bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 border-blue-200 dark:border-blue-700 text-blue-700 dark:text-blue-300 transition-colors"
                                >
                                    Đặt về hôm nay
                                </button>
                            </div>
                            {contractCreationDate !== getVietnamDateString() && (
                                <p className="text-xs text-orange-600 dark:text-orange-400 mt-2 flex items-center gap-1">
                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                    </svg>
                                    Đang sử dụng ngày khác với hôm nay
                                </p>
                            )}
                        </div>
                    </fieldset>

                    {/* Hidden Contract for Auto-Save Capture */}
                    <div style={{ position: 'absolute', top: '-10000px', left: '-10000px' }}>
                        <div id="hidden-contract-capture" style={{ width: '800px', backgroundColor: 'white' }}>
                            <PrintableContract
                                contract={newContract as Contract}
                                studioInfo={studioInfo}
                            />
                        </div>
                    </div>

                    {/* Error Summary Block */}
                    {validationErrors.length > 0 && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4 animate-fade-in shadow-sm">
                            <div className="flex items-center gap-2 mb-2 text-red-700 font-bold">
                                <ExclamationTriangleIcon className="h-5 w-5" />
                                <span>Không thể tạo hợp đồng. Vui lòng kiểm tra:</span>
                            </div>
                            <ul className="list-disc list-inside text-sm text-red-600 space-y-1 pl-1">
                                {validationErrors.map((err, idx) => (
                                    <li key={idx}>{err}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="flex justify-end mt-8">
                        <button
                            type="button"
                            onClick={handleCreateContract}
                            disabled={isCreatingFolders}
                            className={`bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white font-bold py-3 px-8 rounded-lg shadow-md transition-colors text-lg flex items-center gap-2 ${isCreatingFolders ? 'opacity-70 cursor-wait' : ''}`}
                        >
                            {isCreatingFolders ? (
                                <>
                                    <FolderIcon className="w-5 h-5 animate-bounce" />
                                    Đang tạo Folder...
                                </>
                            ) : (
                                'Tạo Hợp Đồng'
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateContractForm;
