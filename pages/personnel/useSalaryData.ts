
import { useMemo } from 'react';
import { SalaryRecord, ComboPackage, PhotoSalaryRule, SingleService, SelectedContractItem, Team, Contract, MakeupSalaryRule, ComboCategory, ProductProgressStatus, SalaryRules } from '../../types';
import { useContracts, usePersonnel, useSettings } from '../../contexts/AppContext';
import { initialSalaryRuleHistory, initialSalaryRules, getRuleForDate } from '../../data/salaryRules';
import { initialSingleServices } from '../../data/pricing/singleServices';
import { getVietnamToday } from '../../utils/dateUtils';

// Helper functions removed - using SettingsContext instead

// ... (Keep checkCostumeReturnStatus, isEditingSalaryEligible, getMemberLabel, getStaffRoleLabel helpers as they are) ...
// Helper: Payment Phase Options (Synced with SalaryStructure)
const PAYMENT_PHASE_OPTIONS = [
    { value: 'contract_signing', label: 'Khi Ký hợp đồng' },
    { value: 'after_deposit', label: 'Sau khi Khách cọc' },
    { value: 'after_shoot', label: 'Ngày Chụp (Sau khi chụp)' },
    { value: 'engagement_return', label: 'Ngày trả đồ Ăn hỏi' },
    { value: 'wedding_return', label: 'Ngày trả đồ Cưới' },
    { value: 'completion', label: 'Hoàn thành hợp đồng' },
    { value: 'after_delivery', label: 'Hoàn thành hợp đồng (Trả sản phẩm)' },
];

const checkCostumeReturnStatus = (contract: Contract, dayKey: 'engagementDay' | 'weddingDay'): boolean => {
    const mainItem = contract.items.find(i => i.type === 'Gói Combo');
    if (!mainItem || !mainItem.studioWeddingDetails) return false;
    const dayDetails = mainItem.studioWeddingDetails[dayKey];
    if (!dayDetails) return false;
    const allItems: any[] = [...(dayDetails.costumes.bride?.items || []), ...(dayDetails.costumes.groom?.items || []), ...(dayDetails.costumes.groomsmen?.items || []), ...(dayDetails.costumes.bridesmaids?.items || []), ...(dayDetails.costumes.extraRentals || [])];
    if (allItems.length === 0) { return !!dayDetails.completionStatus?.Reception; }
    const allReturned = allItems.every(item => { const lastLog = item.returnLog?.[item.returnLog.length - 1]; const isResolved = lastLog && (lastLog.condition === 'nguyen-ven' || lastLog.condition === 'ban-nhe' || lastLog.condition === 'hu-hong' || lastLog.condition === 'mat' || (lastLog.condition === 'thieu' && lastLog.action === 'compensate') || lastLog.resolved); return isResolved || (item.status && item.status.includes('Đã trả')); });
    return allReturned;
};
const isEditingSalaryEligible = (status: ProductProgressStatus | undefined, hasPhysicalProducts: boolean = true): boolean => {
    if (!status) return false;

    // If NO physical products (file only): Salary is eligible when Sale/Lễ Tân confirms handover
    if (!hasPhysicalProducts) {
        return status === 'Sửa OK (Hoàn tất)' || status === 'Bàn giao hoàn tất';
    }

    // If HAS physical products: Salary is eligible when Photo team confirms "Sửa OK"
    const statusOrder: ProductProgressStatus[] = [
        'Chưa chụp', 'Đã chụp (Chờ gửi ảnh gốc)', 'Đã gửi ảnh gốc (Chờ chọn ảnh sửa)',
        'Đã chọn ảnh sửa (Chờ sửa)', 'Đã sửa (Chờ kiểm tra)', 'Sửa OK (Chờ chọn, gửi in)',
        'Đã chọn ảnh in (Chờ in)', 'Đã gửi in (Chờ kiểm tra)',
        'Đã nhận ảnh in (Chờ bàn giao)', 'Bàn giao hoàn tất'
    ];
    return statusOrder.indexOf(status) >= statusOrder.indexOf('Sửa OK (Chờ chọn, gửi in)');
};
const getMemberLabel = (memberId: string, pkgCategory: ComboCategory, memberInfo: any): string => {
    if (memberId === 'bride') return 'Cô dâu';
    if (memberId === 'groom') return 'Chú rể';
    if (memberId === 'main_character') return 'Nhân vật chính';
    if (pkgCategory === 'Gia đình' && memberId.startsWith('member_')) { const index = parseInt(memberId.split('_')[1], 10); if (memberInfo.members && memberInfo.members[index]) { const role = memberInfo.members[index].role; return role === 'Khác' ? (memberInfo.members[index].customRole || 'Thành viên') : role; } }
    if (pkgCategory === 'Baby' && memberId.startsWith('baby_')) { const index = parseInt(memberId.split('_')[1], 10); return `Bé ${index + 1}`; }
    return memberId;
};
const getStaffRoleLabel = (staff: any, staffRanks?: any[], asOfDate?: string) => {
    if (!staff) return '';
    const baseLabel = staff.title === 'Freelancer' ? 'CTV' : staff.title === 'Học viên' ? 'HV' : 'NV';
    if (!staffRanks || staffRanks.length === 0) return `[${baseLabel}]`;

    // Resolve rank at the given date using rankHistory
    let rankIdAtDate = staff.rankId; // fallback to current
    if (asOfDate && staff.rankHistory && staff.rankHistory.length > 0) {
        // Sort history by date ascending
        const sorted = [...staff.rankHistory].sort((a: any, b: any) =>
            new Date(a.changedAt).getTime() - new Date(b.changedAt).getTime()
        );
        // Find the rank that was active at asOfDate
        // Walk through history: before any change → no rank, then toRankId after each change
        rankIdAtDate = undefined; // before first change
        for (const entry of sorted) {
            if (new Date(entry.changedAt) <= new Date(asOfDate)) {
                rankIdAtDate = entry.toRankId;
            } else {
                break;
            }
        }
    }

    if (rankIdAtDate) {
        const rank = staffRanks.find((r: any) => r.id === rankIdAtDate);
        if (rank) return `[${baseLabel} - ${rank.name}]`;
    }
    return `[${baseLabel}]`;
};

export const useSalaryData = (): { actualRecords: SalaryRecord[], estimatedRecords: SalaryRecord[] } => {
    const { contracts } = useContracts();
    const { staffList } = usePersonnel();
    const { surchargeRates, salaryRules, singleServices, teams } = useSettings();

    // Use data from SettingsContext
    const currentSingleServices = singleServices;
    const currentSalaryRules = salaryRules;

    const currentRuleVersion = { effectiveDate: new Date().toISOString(), rules: currentSalaryRules };
    const ruleHistory = [...initialSalaryRuleHistory, currentRuleVersion];

    const { actualRecords, estimatedRecords } = useMemo(() => {
        const allEstimatedRecords: SalaryRecord[] = [];
        const allActualRecords: SalaryRecord[] = [];
        const applyRate = (amount: number) => amount;

        contracts.forEach(contract => {
            const isCancelled = contract.status === 'Đã hủy';
            const isCompleted = contract.status === 'Hoàn thành';
            const mainPackageItem = contract.items.find(i => i.type === 'Gói Combo');
            const firstPayment = contract.paymentHistory[0];
            const creator = firstPayment?.recipientId ? staffList.find(s => s.id === firstPayment.recipientId) : null;
            let contractSaleId = -1; let contractReceptionId = -1; let contractPhotoId = -1;
            if (mainPackageItem?.shootDayInfo?.personnel?.Sale) { contractSaleId = Number(mainPackageItem.shootDayInfo.personnel.Sale); } else if (creator && creator.team === 'Sale') { contractSaleId = creator.id; }
            if (mainPackageItem?.shootDayInfo?.personnel?.['Lễ Tân']) { contractReceptionId = Number(mainPackageItem.shootDayInfo.personnel['Lễ Tân']); } else if (creator && creator.team === 'Lễ Tân') { contractReceptionId = creator.id; }
            if (mainPackageItem?.shootDayInfo?.personnel?.Photo) { contractPhotoId = Number(mainPackageItem.shootDayInfo.personnel.Photo); }

            contract.items.forEach(item => {
                if (item.type === 'Dịch vụ lẻ') {
                    const service = item.item as SingleService;
                    if (service.category === 'Thuê đồ' && contractReceptionId !== -1) {
                        const amount = service.price * item.quantity * 0.05;
                        const record = { id: `${contract.id}-rental-${item.id}`, staffId: contractReceptionId, contractId: contract.id, date: item.rentalDates?.pickupDate || contract.creationDate, role: 'Lễ Tân' as Team, description: `Hoa hồng Thuê lẻ (5%): ${service.name}`, amount };
                        if (isCompleted) allActualRecords.push(record); else allEstimatedRecords.push(record);
                    } else if (service.category === 'Makeup' && item.makeupDetail && item.makeupDetail.staffId) {
                        const staff = staffList.find(s => s.id === item.makeupDetail!.staffId);
                        if (staff) {
                            const isFreelancer = staff.title === 'Freelancer';
                            const baseSalary = isFreelancer ? (service.freelancerSalary || 0) : (service.employeeSalary || 0);
                            let amount = baseSalary;
                            let desc = `Makeup Lẻ: ${service.name} (${getStaffRoleLabel(staff, currentSalaryRules.staffRanks, contract.creationDate)})`;

                            // Travel Fee Logic
                            const detail = item.makeupDetail;
                            if (detail.locationType === 'other' || detail.locationType?.startsWith('home')) {
                                let travelAmt = 0;
                                if (detail.feeMode === 'manual') {
                                    travelAmt = detail.manualTravelFee || 0;
                                } else {
                                    // Default to 10k/km if not specified in rules, matching previous logic
                                    const travelRate = 10000;
                                    const dist = detail.travelDistanceKm || 0;
                                    travelAmt = dist * travelRate;
                                }

                                if (travelAmt > 0) {
                                    amount += travelAmt;
                                    desc += ` (+ Di chuyển: ${travelAmt.toLocaleString()}đ)`;
                                }
                            }

                            const record = {
                                id: `${contract.id}-single-${item.id}`,
                                staffId: staff.id,
                                contractId: contract.id,
                                date: item.executionDate || contract.creationDate,
                                role: 'Makeup' as Team,
                                description: desc,
                                amount
                            };

                            allEstimatedRecords.push(record);

                            const isDone = item.completionStatus?.Makeup;
                            if (isDone) {
                                allActualRecords.push(record);
                            }
                        }
                    }
                    return;
                }

                if (item.type !== 'Gói Combo') return;
                const pkg = item.item as ComboPackage;
                const basePrice = pkg.salePrice;
                const shootDate = item.shootDayInfo?.date || contract.creationDate;
                const shootCompletion = item.shootDayInfo?.completionStatus;

                // PRIORITY: Use contract snapshot if available (new contracts)
                // FALLBACK: Use historical rules for legacy contracts
                const dateRules = contract.salarySnapshot?.rules
                    ? contract.salarySnapshot.rules
                    : getRuleForDate(ruleHistory, shootDate);

                // === TEAM-AWARE SALARY MODE ENGINE ===
                // Priority: Contract Snapshot → Live Team Config → Fallback (allow all)
                // Modes: product_ranked, product_flat, commission, percent, fixed, allowance
                const getStaffSalaryModes = (staffId: number, teamId: string): string[] => {
                    const staff = staffList.find(s => s.id === staffId);
                    if (!staff) return [];
                    const teamIdMap: Record<string, string> = {
                        'sale': 'sale', 'Sale': 'sale',
                        'reception': 'reception', 'Lễ Tân': 'reception',
                        'photo': 'photo', 'Photo': 'photo',
                        'makeup': 'makeup', 'Makeup': 'makeup',
                        'editor': 'photo', 'Hậu kỳ': 'photo',
                    };
                    const normalizedTeamId = teamIdMap[teamId] || teamId.toLowerCase();
                    const titleKey = staff.title === 'Freelancer' ? 'Freelancer'
                        : staff.title === 'Học viên' ? 'Học viên'
                            : staff.title === 'Giám Đốc' || staff.title === 'Phó giám đốc' ? 'Giám Đốc'
                                : 'Nhân viên';

                    // Priority 1: Contract snapshot (frozen at creation time)
                    const snapshotTeamModes = contract.salarySnapshot?.teamModes;
                    if (snapshotTeamModes?.[normalizedTeamId]) {
                        const teamSnapshot = snapshotTeamModes[normalizedTeamId];
                        return teamSnapshot[titleKey] || teamSnapshot['__default'] || [];
                    }

                    // Priority 2: Live team config (for old contracts without snapshot)
                    const team = teams.find(t => t.id === normalizedTeamId || t.name.toLowerCase() === normalizedTeamId);
                    if (!team) return ['product_ranked', 'product_flat', 'commission', 'percent', 'fixed', 'allowance'];
                    const titleConfig = team.titleConfigs?.[titleKey];
                    return titleConfig ? titleConfig.salaryModes : (team.salaryModes || []);
                };

                // Does this staff+team have product-based salary? (SP có bậc or SP k.bậc)
                const hasProductMode = (staffId: number, teamId: string) => {
                    const modes = getStaffSalaryModes(staffId, teamId);
                    return modes.some(m => ['product_ranked', 'product_flat', 'product'].includes(m));
                };

                // Does this staff+team have commission/percent salary? (Hoa hồng)
                const hasCommissionMode = (staffId: number, teamId: string) => {
                    const modes = getStaffSalaryModes(staffId, teamId);
                    return modes.some(m => ['commission', 'percent'].includes(m));
                };

                // Smart rank override: only if team+title has product_ranked
                const getSmartRankOverrides = (staffId: number, teamId: string) => {
                    const staff = staffList.find(s => s.id === staffId);
                    if (!staff) return null;
                    const modes = getStaffSalaryModes(staffId, teamId);
                    if (!modes.includes('product_ranked')) return null;
                    if (!staff.rankId || !dateRules.rankSalaryOverrides) return null;
                    return dateRules.rankSalaryOverrides[staff.rankId] || null;
                };

                // Helper: determine if staff is Freelancer (for rule source selection)
                const isStaffFreelancer = (staffId: number): boolean => {
                    const staff = staffList.find(s => s.id === staffId);
                    return staff?.title === 'Freelancer';
                };

                if (contractSaleId !== -1 && hasCommissionMode(contractSaleId, 'sale')) {
                    const isSaleFL = isStaffFreelancer(contractSaleId);
                    const rankOverride = getSmartRankOverrides(contractSaleId, 'sale');
                    const saleRuleSource = rankOverride?.sale || (isSaleFL ? (dateRules.freelancer?.sale || dateRules.sale) : dateRules.sale);
                    const saleRule = saleRuleSource.find(r => r.category === pkg.category);
                    if (saleRule) {
                        // FIX: Support both new 'value' and old 'rate' structure
                        const totalRate = saleRule.value || (saleRule as any).rate || 0;

                        // NEW: Check for Fixed Amount (type='amount')
                        if (saleRule.type === 'amount') {
                            // Use fixedTeamSalaries from package
                            const fixedAmount = pkg.fixedTeamSalaries?.Sale || 0;
                            if (fixedAmount > 0) {
                                // Handle Multi-Phase Logic for fixed amount
                                if (saleRule.paymentPhase === 'custom' && saleRule.phases && saleRule.phases.length > 0) {
                                    // Calculate proportion for each phase
                                    const totalPhaseValue = saleRule.phases.reduce((sum, p) => sum + p.value, 0);
                                    saleRule.phases.forEach((phase, idx) => {
                                        const amount = Math.round((fixedAmount * phase.value) / totalPhaseValue);
                                        let phaseDate = shootDate;
                                        let isPhaseDue = false;
                                        let phaseDesc = `Lương Sale cố định đợt ${idx + 1}: ${pkg.name}`;

                                        switch (phase.phase) {
                                            case 'contract_signing':
                                            case 'after_deposit':
                                                phaseDate = contract.creationDate;
                                                isPhaseDue = true;
                                                phaseDesc = `Lương Sale Ký HĐ: ${pkg.name}`;
                                                break;
                                            case 'after_shoot':
                                                phaseDate = shootDate;
                                                isPhaseDue = !!shootCompletion?.Photo;
                                                phaseDesc = `Lương Sale Sau chụp: ${pkg.name}`;
                                                break;
                                            case 'after_delivery':
                                                phaseDate = isCompleted ? (contract.feedback?.date || shootDate) : shootDate;
                                                isPhaseDue = isCompleted;
                                                phaseDesc = `Lương Sale Hoàn tất: ${pkg.name}`;
                                                break;
                                        }

                                        const rec = { id: `${contract.id}-sale-fixed-phase-${idx}`, staffId: contractSaleId, contractId: contract.id, date: phaseDate, role: 'Sale' as Team, description: phaseDesc, amount };
                                        if (!isPhaseDue) allEstimatedRecords.push(rec);
                                        if (isPhaseDue) allActualRecords.push(rec);
                                    });
                                } else {
                                    // Single fixed amount on delivery
                                    const rec = { id: `${contract.id}-sale-fixed`, staffId: contractSaleId, contractId: contract.id, date: isCompleted ? (contract.feedback?.date || shootDate) : shootDate, role: 'Sale' as Team, description: `Lương Sale cố định: ${pkg.name} (${fixedAmount.toLocaleString()}đ)`, amount: fixedAmount };
                                    allEstimatedRecords.push(rec);
                                    if (isCompleted) allActualRecords.push(rec);
                                }
                            }
                        } else {
                            // PERCENT Logic: Check for Multi-Phase Logic
                            if (saleRule.paymentPhase === 'custom' && saleRule.phases && saleRule.phases.length > 0) {
                                saleRule.phases.forEach((phase, idx) => {
                                    const amount = Math.round((basePrice * phase.value) / 100);
                                    let phaseDate = shootDate;
                                    let isPhaseDue = false;
                                    let phaseDesc = `Hoa hồng đợt ${idx + 1} (${phase.value}%): ${pkg.name}`;

                                    switch (phase.phase) {
                                        case 'contract_signing':
                                            phaseDate = contract.creationDate;
                                            isPhaseDue = true;
                                            phaseDesc = `Hoa hồng Ký HĐ (${phase.value}% giá gói): ${pkg.name}`;
                                            break;
                                        case 'after_deposit':
                                            phaseDate = contract.creationDate;
                                            isPhaseDue = true;
                                            phaseDesc = `Hoa hồng Sau cọc (${phase.value}% giá gói): ${pkg.name}`;
                                            break;
                                        case 'after_shoot':
                                            phaseDate = shootDate;
                                            isPhaseDue = !!shootCompletion?.Photo;
                                            phaseDesc = `Hoa hồng Sau chụp (${phase.value}% giá gói): ${pkg.name}`;
                                            break;
                                        case 'engagement_return':
                                            phaseDate = item.studioWeddingDetails?.engagementDay?.returnDate || shootDate;
                                            isPhaseDue = checkCostumeReturnStatus(contract, 'engagementDay');
                                            phaseDesc = `Hoa hồng Ăn hỏi (${phase.value}% giá gói): ${pkg.name}`;
                                            break;
                                        case 'wedding_return':
                                            phaseDate = item.studioWeddingDetails?.weddingDay?.returnDate || shootDate;
                                            isPhaseDue = checkCostumeReturnStatus(contract, 'weddingDay');
                                            phaseDesc = `Hoa hồng Cưới (${phase.value}% giá gói): ${pkg.name}`;
                                            break;
                                        case 'after_delivery':
                                            // Find the LATEST (MAX) date among all handover dates
                                            const allHandoverDatesSale: string[] = [];
                                            if (item.productHandoverInfo?.editedPhotoInfo?.returnDate) {
                                                allHandoverDatesSale.push(item.productHandoverInfo.editedPhotoInfo.returnDate);
                                            }
                                            if (item.productHandoverInfo?.printedProductInfo?.returnDate) {
                                                allHandoverDatesSale.push(item.productHandoverInfo.printedProductInfo.returnDate);
                                            }
                                            if (item.studioWeddingDetails?.engagementDay?.returnDate) {
                                                allHandoverDatesSale.push(item.studioWeddingDetails.engagementDay.returnDate);
                                            }
                                            if (item.studioWeddingDetails?.weddingDay?.returnDate) {
                                                allHandoverDatesSale.push(item.studioWeddingDetails.weddingDay.returnDate);
                                            }
                                            // Find the MAX date (latest)
                                            const latestHandoverDateSale = allHandoverDatesSale.length > 0
                                                ? allHandoverDatesSale.sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0]
                                                : shootDate;
                                            // Estimated: use latest handover date | Actual: use confirmation date
                                            phaseDate = isCompleted ? (contract.feedback?.date || latestHandoverDateSale) : latestHandoverDateSale;
                                            isPhaseDue = isCompleted;
                                            phaseDesc = `Hoa hồng Hoàn tất HĐ (${phase.value}% giá gói): ${pkg.name}`;
                                            break;
                                    }

                                    const rec = { id: `${contract.id}-sale-phase-${idx}`, staffId: contractSaleId, contractId: contract.id, date: phaseDate, role: 'Sale' as Team, description: phaseDesc, amount };
                                    // FIX: Only add to estimated if NOT already paid
                                    if (!isPhaseDue) {
                                        allEstimatedRecords.push(rec);
                                    }
                                    if (isPhaseDue) allActualRecords.push(rec);
                                });
                            } else {
                                // FALLBACK Logic: Split 2 phases (Sign & Done) or Single Phase based on paymentPhase
                                // Default behavior for backward compatibility

                                if (saleRule.paymentPhase === 'after_delivery') {
                                    // Single phase: 100% on delivery
                                    const amount = Math.round((basePrice * totalRate) / 100);
                                    const rec = { id: `${contract.id}-sale-full`, staffId: contractSaleId, contractId: contract.id, date: (isCompleted && contract.feedback?.date) ? contract.feedback.date : shootDate, role: 'Sale' as Team, description: `Hoa hồng Sale (${totalRate}%): ${pkg.name}`, amount };
                                    allEstimatedRecords.push(rec);
                                    if (isCompleted) allActualRecords.push(rec);
                                } else {
                                    // Default Split: 50% Sign / 50% Done (Legacy Behavior)
                                    const totalCommission = Math.round((basePrice * totalRate) / 100);
                                    const firstHalf = Math.round(totalCommission / 2);
                                    const secondHalf = totalCommission - firstHalf;
                                    const rateHalf = totalRate / 2;

                                    const saleRec1 = { id: `${contract.id}-sale-1`, staffId: contractSaleId, contractId: contract.id, date: contract.creationDate, role: 'Sale' as Team, description: `Hoa hồng Ký HĐ (${rateHalf}% giá gói): ${pkg.name}`, amount: firstHalf };
                                    allEstimatedRecords.push(saleRec1); allActualRecords.push(saleRec1);

                                    // Find the LATEST (MAX) date among all handover dates
                                    const allHandoverDatesFallback: string[] = [];
                                    if (item.productHandoverInfo?.editedPhotoInfo?.returnDate) {
                                        allHandoverDatesFallback.push(item.productHandoverInfo.editedPhotoInfo.returnDate);
                                    }
                                    if (item.productHandoverInfo?.printedProductInfo?.returnDate) {
                                        allHandoverDatesFallback.push(item.productHandoverInfo.printedProductInfo.returnDate);
                                    }
                                    if (item.studioWeddingDetails?.engagementDay?.returnDate) {
                                        allHandoverDatesFallback.push(item.studioWeddingDetails.engagementDay.returnDate);
                                    }
                                    if (item.studioWeddingDetails?.weddingDay?.returnDate) {
                                        allHandoverDatesFallback.push(item.studioWeddingDetails.weddingDay.returnDate);
                                    }
                                    const lastReturnDate = allHandoverDatesFallback.length > 0
                                        ? allHandoverDatesFallback.sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0]
                                        : shootDate;

                                    const saleRec2 = { id: `${contract.id}-sale-2`, staffId: contractSaleId, contractId: contract.id, date: isCompleted ? (contract.feedback?.date || lastReturnDate) : lastReturnDate, role: 'Sale' as Team, description: `Hoa hồng Hoàn tất HĐ (${rateHalf}% giá gói): ${pkg.name}`, amount: secondHalf };
                                    allEstimatedRecords.push(saleRec2);
                                    if (isCompleted) { allActualRecords.push(saleRec2); }
                                }
                            }
                        }
                    }
                }

                // --- 2. RECEPTION COMMISSION (No change) ---
                // ... (Logic from original file kept as is, collapsed for brevity as it's not affected by concepts) ...
                // --- 2. RECEPTION COMMISSION (Updated) ---
                if (contractReceptionId !== -1 && hasCommissionMode(contractReceptionId, 'reception')) {
                    const isRecFL = isStaffFreelancer(contractReceptionId);
                    const recRankOverride = getSmartRankOverrides(contractReceptionId, 'reception');
                    const recRuleSource = recRankOverride?.reception || (isRecFL ? (dateRules.freelancer?.reception || dateRules.reception) : dateRules.reception);
                    const recRule = recRuleSource.find(r => r.category === pkg.category);
                    const totalRate = recRule ? (recRule.value || (recRule as any).rate || 3) : 3;

                    // NEW: Check for Fixed Amount (type='amount')
                    if (recRule?.type === 'amount') {
                        // Use fixedTeamSalaries from package
                        const fixedAmount = pkg.fixedTeamSalaries?.['Lễ Tân'] || 0;
                        if (fixedAmount > 0) {
                            // Handle Multi-Phase Logic for fixed amount
                            if (recRule.paymentPhase === 'custom' && recRule.phases && recRule.phases.length > 0) {
                                const totalPhaseValue = recRule.phases.reduce((sum, p) => sum + p.value, 0);
                                recRule.phases.forEach((phase, idx) => {
                                    const amount = Math.round((fixedAmount * phase.value) / totalPhaseValue);
                                    let phaseDate = shootDate;
                                    let isPhaseDue = false;
                                    let phaseDesc = `Lương Lễ Tân cố định đợt ${idx + 1}: ${pkg.name}`;

                                    switch (phase.phase) {
                                        case 'after_shoot':
                                            phaseDate = shootDate;
                                            isPhaseDue = !!shootCompletion?.Reception;
                                            phaseDesc = `Lương LT Sau chụp: ${pkg.name}`;
                                            break;
                                        case 'engagement_return':
                                            phaseDate = item.studioWeddingDetails?.engagementDay?.returnDate || shootDate;
                                            isPhaseDue = checkCostumeReturnStatus(contract, 'engagementDay');
                                            phaseDesc = `Lương LT Ăn hỏi: ${pkg.name}`;
                                            break;
                                        case 'wedding_return':
                                            phaseDate = item.studioWeddingDetails?.weddingDay?.returnDate || shootDate;
                                            isPhaseDue = checkCostumeReturnStatus(contract, 'weddingDay');
                                            phaseDesc = `Lương LT Cưới: ${pkg.name}`;
                                            break;
                                        case 'completion':
                                        case 'after_delivery':
                                            phaseDate = isCompleted ? (contract.feedback?.date || shootDate) : shootDate;
                                            isPhaseDue = isCompleted;
                                            phaseDesc = `Lương LT Hoàn tất: ${pkg.name}`;
                                            break;
                                    }

                                    const rec = { id: `${contract.id}-rec-fixed-phase-${idx}`, staffId: contractReceptionId, contractId: contract.id, date: phaseDate, role: 'Lễ Tân' as Team, description: phaseDesc, amount };
                                    if (!isPhaseDue) allEstimatedRecords.push(rec);
                                    if (isPhaseDue) allActualRecords.push(rec);
                                });
                            } else {
                                // Single fixed amount on delivery
                                const rec = { id: `${contract.id}-rec-fixed`, staffId: contractReceptionId, contractId: contract.id, date: isCompleted ? (contract.feedback?.date || shootDate) : shootDate, role: 'Lễ Tân' as Team, description: `Lương LT cố định: ${pkg.name} (${fixedAmount.toLocaleString()}đ)`, amount: fixedAmount };
                                allEstimatedRecords.push(rec);
                                if (isCompleted) allActualRecords.push(rec);
                            }
                        }
                    } else {
                        // Existing PERCENT logic: Handle Multi-Phase Logic (Priority)
                        if (recRule?.paymentPhase === 'custom' && recRule.phases && recRule.phases.length > 0) {
                            recRule.phases.forEach((phase, idx) => {
                                const amount = Math.round((basePrice * phase.value) / 100);
                                let phaseDate = shootDate;
                                let isPhaseDue = false;
                                let phaseDesc = `Lương Lễ tân đợt ${idx + 1} (${phase.value}%): ${pkg.name}`;

                                switch (phase.phase) {
                                    case 'after_shoot':
                                        phaseDate = shootDate;
                                        isPhaseDue = !!shootCompletion?.Reception;
                                        phaseDesc = `Hỗ trợ chụp Studio (${phase.value}%): ${pkg.name}`;
                                        break;
                                    case 'engagement_return':
                                        phaseDate = item.studioWeddingDetails?.engagementDay?.returnDate || shootDate;
                                        isPhaseDue = checkCostumeReturnStatus(contract, 'engagementDay');
                                        phaseDesc = `Trả đồ Ăn hỏi (${phase.value}%): ${pkg.name}`;
                                        break;
                                    case 'wedding_return':
                                        phaseDate = item.studioWeddingDetails?.weddingDay?.returnDate || shootDate;
                                        isPhaseDue = checkCostumeReturnStatus(contract, 'weddingDay');
                                        phaseDesc = `Trả đồ Cưới (${phase.value}%): ${pkg.name}`;
                                        break;
                                    case 'completion':
                                    case 'after_delivery':
                                        // Find the LATEST (MAX) date among all handover dates
                                        const allHandoverDatesRec: string[] = [];
                                        if (item.productHandoverInfo?.editedPhotoInfo?.returnDate) {
                                            allHandoverDatesRec.push(item.productHandoverInfo.editedPhotoInfo.returnDate);
                                        }
                                        if (item.productHandoverInfo?.printedProductInfo?.returnDate) {
                                            allHandoverDatesRec.push(item.productHandoverInfo.printedProductInfo.returnDate);
                                        }
                                        if (item.studioWeddingDetails?.engagementDay?.returnDate) {
                                            allHandoverDatesRec.push(item.studioWeddingDetails.engagementDay.returnDate);
                                        }
                                        if (item.studioWeddingDetails?.weddingDay?.returnDate) {
                                            allHandoverDatesRec.push(item.studioWeddingDetails.weddingDay.returnDate);
                                        }
                                        // Find the MAX date (latest)
                                        const latestHandoverDateRec = allHandoverDatesRec.length > 0
                                            ? allHandoverDatesRec.sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0]
                                            : shootDate;
                                        // Estimated: use latest handover date | Actual: use confirmation date
                                        phaseDate = isCompleted ? (contract.feedback?.date || latestHandoverDateRec) : latestHandoverDateRec;
                                        isPhaseDue = isCompleted;
                                        phaseDesc = `Hoa hồng Hoàn tất HĐ (${phase.value}% giá gói): ${pkg.name}`;
                                        break;
                                    default:
                                        phaseDesc = `Lương Lễ tân ` + (PAYMENT_PHASE_OPTIONS?.find(o => o.value === phase.phase)?.label || phase.phase) + ` (${phase.value}%): ${pkg.name}`;
                                }

                                const rec = { id: `${contract.id}-rec-phase-${idx}`, staffId: contractReceptionId, contractId: contract.id, date: phaseDate, role: 'Lễ Tân' as Team, description: phaseDesc, amount };
                                // FIX: Only add to estimated if NOT already paid
                                if (!isPhaseDue) {
                                    allEstimatedRecords.push(rec);
                                }
                                if (isPhaseDue) allActualRecords.push(rec);
                            });

                            // Upsell Logic (Keep separate)
                            // ... Upsell logic is usually handled separately below or we can duplicate it here. 
                            // To avoid duplication, we let the phases handle the BASE salary, and keep Upsell explicit.
                            // Wait, previous logic mixed Upsell with Wedding Return.
                            // Let's keep Upsell Logic separate for simplicity or port it if needed.
                            // In old logic: wedding return commission += upsell commission.
                            // In new logic: Wedding Return is explicit phase. Upsell should be separate record?
                            // Let's create separate Upsell records if new phase logic is used.

                            if (pkg.eventDays?.wedding) {
                                let upsellCommission = 0; let upsellCostumeAmount = 0;
                                if (item.priceAdjustments) { item.priceAdjustments.forEach(adj => { const reason = adj.reason.toLowerCase(); if ((reason.includes('nâng cấp') || reason.includes('thuê thêm')) && adj.amount > 0) { upsellCostumeAmount += adj.amount; } }); }
                                upsellCommission = Math.round(upsellCostumeAmount * (dateRules?.upsell?.extraRental?.reception || 8) / 100);
                                if (upsellCommission > 0) {
                                    const recUpsell = { id: `${contract.id}-rec-upsell-costume`, staffId: item.studioWeddingDetails?.weddingDay?.receptionStaffId || contractReceptionId, contractId: contract.id, date: item.studioWeddingDetails?.weddingDay?.returnDate || shootDate, role: 'Lễ Tân' as Team, description: `Hoa hồng Upsell Trang phục (8%): ${pkg.name}`, amount: upsellCommission };
                                    allEstimatedRecords.push(recUpsell);
                                    if (checkCostumeReturnStatus(contract, 'weddingDay')) allActualRecords.push(recUpsell);
                                }
                            }

                            // Print Upsell (Same as old)
                            let upsellPrintAmount = 0; item.productHandoverInfo?.printedProductInfo?.addedProducts?.forEach(p => { if (p.price > 0) upsellPrintAmount += p.price; });
                            if (item.productHandoverInfo?.editedPhotoInfo?.extraEditedCount) { const pricePerPhoto = 50000; upsellPrintAmount += (item.productHandoverInfo.editedPhotoInfo.extraEditedCount * pricePerPhoto); }
                            if (upsellPrintAmount > 0) { const printCommission = Math.round(upsellPrintAmount * (dateRules?.upsell?.printProduct?.reception || 3) / 100); const recPrint = { id: `${contract.id}-rec-print-handover`, staffId: contractReceptionId, contractId: contract.id, date: item.productHandoverInfo?.printedProductInfo?.returnDate || shootDate, role: 'Lễ Tân' as Team, description: `Bàn giao ảnh (Upsell): ${pkg.name}`, amount: printCommission }; allEstimatedRecords.push(recPrint); if (item.productHandoverInfo?.productHandoverStatus === 'Bàn giao khách hàng ok') { allActualRecords.push(recPrint); } }

                        } else {
                            // FALLBACK LEGACY LOGIC (Revised with localRules value)
                            if (pkg.category === 'Cưới Studio') {
                                const shootSupportAmt = Math.round(basePrice * 0.01);
                                const recShoot = { id: `${contract.id}-rec-shoot`, staffId: contractReceptionId, contractId: contract.id, date: shootDate, role: 'Lễ Tân' as Team, description: `Hỗ trợ chụp Studio (1%): ${pkg.name}`, amount: shootSupportAmt };
                                allEstimatedRecords.push(recShoot); if (shootCompletion?.Reception) allActualRecords.push(recShoot);
                                if (pkg.eventDays?.engagement) { const engDate = item.studioWeddingDetails?.engagementDay?.returnDate || item.studioWeddingDetails?.engagementDay?.date || shootDate; const engStaffId = item.studioWeddingDetails?.engagementDay?.receptionStaffId || contractReceptionId; const recEng = { id: `${contract.id}-rec-eng-return`, staffId: engStaffId, contractId: contract.id, date: engDate, role: 'Lễ Tân' as Team, description: `Trả đồ Ăn hỏi (1%): ${pkg.name}`, amount: shootSupportAmt }; allEstimatedRecords.push(recEng); if (checkCostumeReturnStatus(contract, 'engagementDay')) allActualRecords.push(recEng); }
                                if (pkg.eventDays?.wedding) { const wedDate = item.studioWeddingDetails?.weddingDay?.returnDate || item.studioWeddingDetails?.weddingDay?.date || shootDate; const wedStaffId = item.studioWeddingDetails?.weddingDay?.receptionStaffId || contractReceptionId; let upsellCommission = 0; let desc = `Trả đồ Cưới (1% Gói): ${pkg.name}`; let upsellCostumeAmount = 0; if (item.priceAdjustments) { item.priceAdjustments.forEach(adj => { const reason = adj.reason.toLowerCase(); if ((reason.includes('nâng cấp') || reason.includes('thuê thêm')) && adj.amount > 0) { upsellCostumeAmount += adj.amount; } }); } upsellCommission = Math.round(upsellCostumeAmount * 0.08); if (upsellCommission > 0) { desc = `Trả đồ Cưới (1% Gói + 8% Upsell): ${pkg.name}`; } const totalWedReturn = shootSupportAmt + upsellCommission; const recWed = { id: `${contract.id}-rec-wed-return`, staffId: wedStaffId, contractId: contract.id, date: wedDate, role: 'Lễ Tân' as Team, description: desc, amount: totalWedReturn }; allEstimatedRecords.push(recWed); if (checkCostumeReturnStatus(contract, 'weddingDay')) allActualRecords.push(recWed); }
                                let upsellPrintAmount = 0; item.productHandoverInfo?.printedProductInfo?.addedProducts?.forEach(p => { if (p.price > 0) upsellPrintAmount += p.price; }); if (item.productHandoverInfo?.editedPhotoInfo?.extraEditedCount) { const pricePerPhoto = 50000; upsellPrintAmount += (item.productHandoverInfo.editedPhotoInfo.extraEditedCount * pricePerPhoto); } if (upsellPrintAmount > 0) { const printCommission = Math.round(upsellPrintAmount * 0.03); const recPrint = { id: `${contract.id}-rec-print-handover`, staffId: contractReceptionId, contractId: contract.id, date: item.productHandoverInfo?.printedProductInfo?.returnDate || shootDate, role: 'Lễ Tân' as Team, description: `Bàn giao ảnh (3% Upsell): ${pkg.name}`, amount: printCommission }; allEstimatedRecords.push(recPrint); if (item.productHandoverInfo?.productHandoverStatus === 'Bàn giao khách hàng ok') { allActualRecords.push(recPrint); } }
                            } else {
                                const fullAmount = Math.round(basePrice * (totalRate / 100));
                                const recFull = { id: `${contract.id}-rec-full`, staffId: contractReceptionId, contractId: contract.id, date: shootDate, role: 'Lễ Tân' as Team, description: `Hoa hồng Lễ tân (${totalRate}%): ${pkg.name}`, amount: fullAmount };
                                allEstimatedRecords.push(recFull); if (shootCompletion?.Reception) { allActualRecords.push(recFull); }
                            }
                        }
                    }
                }

                // Photo Upsell (No Change)
                if (contractPhotoId !== -1 && dateRules.upsell && pkg.category === 'Cưới Studio') {
                    let upsellPrintAmountPhoto = 0;
                    item.productHandoverInfo?.printedProductInfo?.addedProducts?.forEach(p => { if (p.price > 0) upsellPrintAmountPhoto += p.price; });
                    const photoPrintRate = dateRules.upsell.printProduct?.photo || 0;
                    if (upsellPrintAmountPhoto > 0 && photoPrintRate > 0) {
                        const commission = Math.round(upsellPrintAmountPhoto * photoPrintRate / 100);
                        const rec = { id: `${contract.id}-upsell-print-photo`, staffId: contractPhotoId, contractId: contract.id, date: item.productHandoverInfo?.printedProductInfo?.returnDate || shootDate, role: 'Photo' as Team, description: `Hoa hồng Upsell Ảnh (${photoPrintRate}%)`, amount: commission };
                        allEstimatedRecords.push(rec); if (isCompleted) allActualRecords.push(rec);
                    }
                }

                // --- 3. PHOTO & MAKEUP (STUDIO SHOOT) --- 
                // SKIP for PSC - PSC uses manual personnel-based salary
                if (!isCancelled && pkg.category !== 'PSC') {
                    // --- PHOTO CALCULATION ---
                    const assignedPhotoId = item.shootDayInfo?.personnel?.Photo || -1;
                    const totalConcepts = item.shootDayInfo?.concepts?.length || 1;
                    const paidConcepts = item.shootDayInfo?.concepts
                        ? item.shootDayInfo.concepts.filter(c => !c.isFree).length
                        : 1;

                    if (assignedPhotoId !== -1 && (hasProductMode(assignedPhotoId, 'photo') || hasCommissionMode(assignedPhotoId, 'photo'))) {
                        const staff = staffList.find(s => s.id === assignedPhotoId);

                        // CHECK FOR GENERIC CONFIG (Percent/Fixed) via customTeams['photo']
                        // Generic = percent/fixed → only if title has commission mode
                        const genericPhotoRule = hasCommissionMode(assignedPhotoId, 'photo')
                            ? dateRules.customTeams?.['photo']?.find(r => r.category === pkg.category)
                            : undefined;

                        if (genericPhotoRule) {
                            // --- GENERIC LOGIC (Fixed/Percent) ---
                            let amount = 0;
                            let desc = '';

                            if (genericPhotoRule.type === 'amount') {
                                // Fixed Amount from Package
                                const fixedVal = pkg.fixedTeamSalaries?.['Photo'] || 0;
                                amount = fixedVal;
                                desc = `Lương Photo cố định: ${pkg.name}`;
                            } else {
                                // Percent of Contract Value
                                amount = Math.round((basePrice * (genericPhotoRule.value || 0)) / 100);
                                desc = `Lương Photo (% giá gói): ${pkg.name}`;
                            }

                            if (amount > 0) {
                                // Handle Phases if custom
                                if (genericPhotoRule.paymentPhase === 'custom' && genericPhotoRule.phases && genericPhotoRule.phases.length > 0) {
                                    const totalPhaseValue = genericPhotoRule.phases.reduce((sum, p) => sum + p.value, 0);
                                    genericPhotoRule.phases.forEach((phase, idx) => {
                                        const phaseAmount = Math.round((amount * phase.value) / totalPhaseValue);
                                        // Simplified Phase mapping for Photo
                                        let phaseDate = shootDate;
                                        let isPhaseDue = !!shootCompletion?.Photo;

                                        if (phase.phase === 'after_delivery' || phase.phase === 'completion') {
                                            phaseDate = isCompleted ? (contract.feedback?.date || shootDate) : shootDate;
                                            isPhaseDue = isCompleted;
                                        }

                                        const rec = {
                                            id: `${contract.id}-photo-generic-${idx}`,
                                            staffId: assignedPhotoId,
                                            contractId: contract.id,
                                            date: phaseDate,
                                            role: 'Photo' as Team,
                                            description: `${desc} (Đợt ${idx + 1})`,
                                            amount: phaseAmount
                                        };
                                        if (!isPhaseDue) allEstimatedRecords.push(rec);
                                        else allActualRecords.push(rec);
                                    });
                                } else {
                                    // Single Record
                                    const rec = {
                                        id: `${contract.id}-photo-generic-full`,
                                        staffId: assignedPhotoId,
                                        contractId: contract.id,
                                        date: shootDate,
                                        role: 'Photo' as Team,
                                        description: desc,
                                        amount: amount
                                    };
                                    allEstimatedRecords.push(rec);
                                    // Default Photo payment is After Shoot
                                    if (shootCompletion?.Photo) allActualRecords.push(rec);
                                }
                            }

                        } else if (hasProductMode(assignedPhotoId, 'photo')) {
                            // --- LEGACY PRODUCT LOGIC (Per Concept) ---
                            const roleLabel = getStaffRoleLabel(staff, currentSalaryRules.staffRanks, contract.creationDate);
                            const isFreelancer = staff?.title === 'Freelancer';
                            const photoRankOverride = getSmartRankOverrides(assignedPhotoId, 'photo');
                            const photoRuleSet = photoRankOverride?.photo || (isFreelancer ? dateRules.freelancer?.photo : dateRules.photo);
                            const photoRule = (photoRuleSet as any)?.[pkg.category] as PhotoSalaryRule;

                            if (photoRule && paidConcepts > 0) {
                                const desc = `Công chụp Studio (${paidConcepts} concept${totalConcepts > paidConcepts ? ` + ${totalConcepts - paidConcepts} free` : ''}) ${roleLabel}`;
                                const shootRec = { id: `${contract.id}-photo-shoot`, staffId: assignedPhotoId, contractId: contract.id, date: shootDate, role: 'Photo' as Team, description: desc, amount: paidConcepts * photoRule.perConcept };
                                const isDone = shootCompletion?.detailStatus?.[`photo_${assignedPhotoId}`] || shootCompletion?.Photo;
                                allEstimatedRecords.push(shootRec);
                                if (isDone) allActualRecords.push(shootRec);
                            }
                        }
                    }
                }

                // --- PSC PHOTOGRAPHER SALARY ---
                // ... (Keep existing PSC logic)

                // --- MAKEUP STUDIO CALCULATION ---
                if (!isCancelled && pkg.category !== 'PSC' && item.shootDayInfo?.concepts) {
                    const workloadMap: Record<string, { staffId: number; memberId: string; count: number }> = {};

                    item.shootDayInfo.concepts.forEach((concept) => {
                        // Skip counting if concept is FREE
                        if (concept.isFree) return;

                        if (concept.makeupAssignments) {
                            Object.entries(concept.makeupAssignments).forEach(([memberId, assign]: [string, any]) => {
                                if (assign.enabled && assign.staffId) {
                                    const key = `${assign.staffId}-${memberId}`;
                                    if (!workloadMap[key]) workloadMap[key] = { staffId: Number(assign.staffId), memberId, count: 0 };
                                    workloadMap[key].count++;
                                }
                            });
                        }
                    });

                    // Identify unique staff
                    const uniqueStaffIds = Array.from(new Set(Object.values(workloadMap).map(w => w.staffId)));

                    uniqueStaffIds.forEach((staffId) => {
                        const staff = staffList.find(s => s.id === staffId);
                        if (!staff) return;

                        // CHECK FOR GENERIC CONFIG (Percent/Fixed) via customTeams['makeup']
                        // Generic = percent/fixed → only if title has commission mode
                        const genericMakeupRule = hasCommissionMode(staffId, 'makeup')
                            ? dateRules.customTeams?.['makeup']?.find(r => r.category === pkg.category)
                            : undefined;

                        if (genericMakeupRule) {
                            // --- GENERIC LOGIC ---
                            let amount = 0;
                            let desc = '';
                            if (genericMakeupRule.type === 'amount') {
                                // Fixed Amount from Package
                                // Assumption: EACH staff gets the fixed amount? Or split?
                                // For now: Each gets the annual fixed amount configured in package. 
                                // (Usually fixed salaries are per-person tasks).
                                amount = pkg.fixedTeamSalaries?.['Makeup'] || 0;
                                desc = `Lương Makeup cố định: ${pkg.name}`;
                            } else {
                                amount = Math.round((basePrice * (genericMakeupRule.value || 0)) / 100);
                                desc = `Lương Makeup (% giá gói): ${pkg.name}`;
                            }

                            if (amount > 0) {
                                // Generic Phase Handling
                                if (genericMakeupRule.paymentPhase === 'custom' && genericMakeupRule.phases && genericMakeupRule.phases.length > 0) {
                                    const totalPhaseValue = genericMakeupRule.phases.reduce((sum, p) => sum + p.value, 0);
                                    genericMakeupRule.phases.forEach((phase, idx) => {
                                        const phaseAmount = Math.round((amount * phase.value) / totalPhaseValue);
                                        const rec = { id: `${contract.id}-makeup-generic-${staffId}-${idx}`, staffId: staffId, contractId: contract.id, date: shootDate, role: 'Makeup' as Team, description: `${desc} (Đợt ${idx + 1})`, amount: phaseAmount };

                                        // Completion logic for makeup (usually after shoot)
                                        // If phase is different, adjust date (omitted for brevity, defaulting to shoot date/completion)
                                        if (shootCompletion?.detailStatus?.[`makeup_${staffId}`] || shootCompletion?.Makeup) {
                                            allActualRecords.push(rec);
                                        } else {
                                            allEstimatedRecords.push(rec);
                                        }
                                    });
                                } else {
                                    const rec = { id: `${contract.id}-makeup-generic-${staffId}`, staffId: staffId, contractId: contract.id, date: shootDate, role: 'Makeup' as Team, description: desc, amount };
                                    if (shootCompletion?.detailStatus?.[`makeup_${staffId}`] || shootCompletion?.Makeup) {
                                        allActualRecords.push(rec);
                                    }
                                    allEstimatedRecords.push(rec);
                                }
                            }

                        } else if (hasProductMode(staffId, 'makeup')) {
                            // --- LEGACY PRODUCT LOGIC (Restored Detailed Logic) ---
                            // Filter workload for this staff
                            const myWorkload = Object.values(workloadMap).filter(w => w.staffId === staffId);

                            const roleLabel = getStaffRoleLabel(staff, currentSalaryRules.staffRanks, contract.creationDate);
                            const isFreelancer = staff.title === 'Freelancer';
                            const makeupRankOverride = getSmartRankOverrides(staffId, 'makeup');
                            const ruleSet = makeupRankOverride?.makeup || (isFreelancer ? dateRules.freelancer?.makeup : dateRules.makeup);

                            myWorkload.forEach(work => {
                                let applicableCategory = pkg.category;
                                let useChildPricing = false;
                                if (pkg.category === 'Gia đình' && work.memberId.startsWith('member_')) {
                                    const memIndex = parseInt(work.memberId.split('_')[1], 10);
                                    const role = item.memberInfo?.members?.[memIndex]?.role;
                                    if (role === 'Con gái nhỏ') useChildPricing = true;
                                }

                                const specificRule = (ruleSet as any)?.[applicableCategory]?.studio;
                                if (specificRule) {
                                    let amount: number;
                                    if (useChildPricing && (specificRule.childFirstConcept || specificRule.childNextConcept)) {
                                        // Use dedicated child pricing from Gia đình rules
                                        amount = specificRule.childFirstConcept || 0;
                                        if (work.count > 1) amount += (work.count - 1) * (specificRule.childNextConcept || 0);
                                    } else {
                                        amount = specificRule.firstConcept;
                                        if (work.count > 1) amount += (work.count - 1) * specificRule.nextConcept;
                                    }

                                    const memberLabel = getMemberLabel(work.memberId, pkg.category, item.memberInfo);
                                    const description = `Makeup Studio: ${work.count} Concept ${memberLabel} ${roleLabel}${applicableCategory === 'Baby' && pkg.category !== 'Baby' ? ' (Giá Baby)' : ''}`;

                                    const mkRec = { id: `${contract.id}-mk-shoot-${work.staffId}-${work.memberId}`, staffId: work.staffId, contractId: contract.id, date: shootDate, role: 'Makeup' as Team, description: description, amount: amount };

                                    const isDone = shootCompletion?.detailStatus?.[`makeup_${work.staffId}`] || shootCompletion?.Makeup;
                                    allEstimatedRecords.push(mkRec);
                                    if (isDone) allActualRecords.push(mkRec);
                                }
                            });
                        }

                    });
                }


                // --- 4. EVENT DAYS (Makeup & Photo) ---
                // SKIP for PSC - PSC uses pscDetails instead of studioWeddingDetails
                if (item.studioWeddingDetails && pkg.category !== 'PSC') {
                    ['engagementDay', 'weddingDay'].forEach(dayKey => {
                        const day = (item.studioWeddingDetails as any)[dayKey];
                        const dayLabel = dayKey === 'engagementDay' ? 'Ăn hỏi' : 'Cưới';

                        if (day && day.date) {
                            const eventDate = day.date;
                            // Helper to check if event completion status is marked (specific or general)
                            const isEventDone = (team: 'Photo' | 'Makeup', staffId: number) => {
                                return day.completionStatus?.detailStatus?.[`${team.toLowerCase()}_${staffId}`] || day.completionStatus?.[team];
                            };

                            const mainMakeupStaffId = day.makeup?.useService ? day.makeup.staffId : null;

                            // Main Makeup
                            if (day.makeup?.useService && mainMakeupStaffId) {
                                const staff = staffList.find(s => s.id === mainMakeupStaffId);
                                if (staff && hasProductMode(mainMakeupStaffId, 'makeup')) {
                                    const roleLabel = getStaffRoleLabel(staff, currentSalaryRules.staffRanks, contract.creationDate);
                                    const isFreelancer = staff.title === 'Freelancer';
                                    const mkEvRankOv = getSmartRankOverrides(mainMakeupStaffId, 'makeup');
                                    const ruleSet = mkEvRankOv?.makeup || (isFreelancer ? dateRules.freelancer?.makeup : dateRules.makeup);
                                    const mkRule = (ruleSet as any)?.[pkg.category]?.eventDay;

                                    if (mkRule) {
                                        let amount = mkRule.base;
                                        let desc = `Makeup ${dayLabel}: Cô dâu ${roleLabel}`;
                                        if (day.makeup.locationType?.startsWith('home') || day.makeup.locationType === 'other') {
                                            const distance = day.makeup.travelDistanceKm || 0;
                                            const travelRate = mkRule.travelFeePerKm || 10000;
                                            if (distance > 0) { const travelAmount = distance * travelRate; amount += travelAmount; desc += ` (+ Di chuyển ${distance}km: ${travelAmount.toLocaleString()}đ)`; }
                                        }
                                        const rec = { id: `${contract.id}-mk-${dayKey}-main`, staffId: mainMakeupStaffId, contractId: contract.id, date: eventDate, role: 'Makeup' as Team, description: desc, amount };

                                        allEstimatedRecords.push(rec);
                                        if (isEventDone('Makeup', mainMakeupStaffId)) allActualRecords.push(rec); // CHECK COMPLETION
                                    }
                                }
                            }

                            // Extra Makeup Services
                            day.makeup?.extraServices?.forEach((es: any, idx: number) => {
                                if (es.staffId) {
                                    const sId = es.staffId; const staff = staffList.find(s => s.id === sId); const roleLabel = getStaffRoleLabel(staff, currentSalaryRules.staffRanks, contract.creationDate); const isFreelancer = staff?.title === 'Freelancer';
                                    const serviceInfo = currentSingleServices.find(s => s.id === es.serviceId);
                                    if (serviceInfo && serviceInfo.category === 'Makeup') {
                                        const unitSalary = isFreelancer ? (serviceInfo.freelancerSalary || serviceInfo.employeeSalary || 0) : (serviceInfo.employeeSalary || 0);
                                        let amount = unitSalary * (es.quantity || 1);
                                        const label = es.target === 'bride_mother' ? 'Mẹ Cô dâu' : (es.target === 'groom_mother' ? 'Mẹ Chú rể' : serviceInfo.name);
                                        let desc = `Makeup ${dayLabel}: ${label} (${es.quantity || 1}) ${roleLabel}`;
                                        const isSameAsMain = mainMakeupStaffId && sId === mainMakeupStaffId; const effectiveLocType = es.locationType === 'sync' ? day.makeup.locationType : es.locationType; const effectiveDistance = es.locationType === 'sync' ? day.makeup.travelDistanceKm : es.travelDistanceKm;
                                        if ((effectiveLocType?.startsWith('home') || effectiveLocType === 'other') && !isSameAsMain) { const travelRate = 10000; const dist = effectiveDistance || 0; if (dist > 0) { const travelAmt = dist * travelRate; amount += travelAmt; desc += ` (+ Di chuyển riêng ${dist}km: ${travelAmt.toLocaleString()}đ)`; } }
                                        const rec = { id: `${contract.id}-mk-${dayKey}-extra-${idx}`, staffId: sId, contractId: contract.id, date: eventDate, role: 'Makeup' as Team, description: desc, amount };
                                        allEstimatedRecords.push(rec);
                                        if (isEventDone('Makeup', sId)) allActualRecords.push(rec); // CHECK COMPLETION
                                    }
                                }
                            });

                            // Photo
                            if (day.photography?.useService && day.photography?.staffId) {
                                const pId = day.photography.staffId; const staff = staffList.find(s => s.id === pId);
                                if (staff && hasProductMode(pId, 'photo')) {
                                    const roleLabel = getStaffRoleLabel(staff, currentSalaryRules.staffRanks, contract.creationDate); const isFreelancer = staff.title === 'Freelancer'; const phEvRankOv = getSmartRankOverrides(pId, 'photo'); const photoRuleSet = phEvRankOv?.photo || (isFreelancer ? dateRules.freelancer?.photo : dateRules.photo); const phRule = (photoRuleSet as any)?.[pkg.category]?.eventDay;
                                    let amount = 0; if (dayKey === 'engagementDay' && phRule?.engagement) amount = phRule.engagement; else if (dayKey === 'weddingDay' && phRule?.wedding) amount = phRule.wedding;
                                    if (amount > 0) {
                                        const rec = { id: `${contract.id}-photo-${dayKey}`, staffId: pId, contractId: contract.id, date: eventDate, role: 'Photo' as Team, description: `Chụp ${dayLabel} ${roleLabel}`, amount };
                                        allEstimatedRecords.push(rec);
                                        if (isEventDone('Photo', pId)) allActualRecords.push(rec); // CHECK COMPLETION
                                    }
                                }
                            }
                        }
                    });
                }

                // --- 5. POST PRODUCTION (HẬU KỲ) ---
                // Logic: If HAS print products -> salary when "Sửa OK (Chờ chọn, gửi in)"
                //        If NO print products -> salary when "Bàn giao hoàn tất" (confirmed by Sale/Lễ Tân)
                // SKIP for PSC - PSC packages don't have editing workflow
                if (item.productHandoverInfo?.assignedStaffId && pkg.category !== 'PSC') {
                    const staff = staffList.find(s => s.id === item.productHandoverInfo!.assignedStaffId);
                    if (staff && (staff.team === 'Hậu kỳ' || staff.team === 'Photo' || staff.title === 'Freelancer') && hasProductMode(staff.id, 'editor')) {
                        const roleLabel = getStaffRoleLabel(staff, currentSalaryRules.staffRanks, contract.creationDate);
                        const status = item.productHandoverInfo.productHandoverStatus || 'Chờ chọn ảnh sửa';
                        const handoverInfo = item.productHandoverInfo;

                        // Determine if package has physical products (prints)
                        const hasPrints = pkg.productInfo.includedPrints && pkg.productInfo.includedPrints.length > 0;
                        const isEligible = isEditingSalaryEligible(status, hasPrints);

                        const returnDate = handoverInfo.editedPhotoInfo.returnDate || shootDate;
                        const totalPhotos = (pkg.productInfo.editedPhotos || 0) + (handoverInfo.editedPhotoInfo.extraEditedCount || 0);
                        let rate = 10000;
                        const isEditorFreelancer = staff.title === 'Freelancer';
                        if (isEditorFreelancer) {
                            const fRule = dateRules.freelancer?.photo?.[pkg.category];
                            if (fRule && fRule.perPhoto) {
                                rate = typeof fRule.perPhoto === 'number' ? fRule.perPhoto : fRule.perPhoto.baseRate;
                            } else {
                                rate = 15000;
                            }
                        } else {
                            // Check rank override for editor perPhoto (uses Photo team config)
                            const editorRankOv = getSmartRankOverrides(staff.id, 'editor');
                            const editorPhotoRule = (editorRankOv?.photo?.[pkg.category] || dateRules.photo[pkg.category]) as PhotoSalaryRule;
                            rate = typeof editorPhotoRule?.perPhoto === 'number' ? editorPhotoRule.perPhoto : (editorPhotoRule?.perPhoto?.baseRate || 10000);
                        }
                        const amount = applyRate(totalPhotos * rate);
                        const eligibilityNote = hasPrints ? 'Có ảnh in' : 'File only';
                        const record = {
                            id: `${contract.id}-edit`,
                            staffId: staff.id,
                            contractId: contract.id,
                            date: returnDate!,
                            role: 'Hậu kỳ' as Team,
                            description: `Công sửa ảnh (${totalPhotos} tấm) - ${status} ${roleLabel} [${eligibilityNote}]`,
                            amount: amount
                        };
                        allEstimatedRecords.push(record);
                        if (isEligible) {
                            allActualRecords.push(record);
                        }
                    }
                }
            });
        });
        // End of salary calculation logic

        const applyApprenticeLogic = (records: SalaryRecord[]) => {
            return records.map(r => { const staff = staffList.find(s => s.id === r.staffId); if (staff?.title === 'Học viên') { const rule = getRuleForDate(ruleHistory, r.date); const rate = rule.apprentice?.productSalaryRate || 70; const newAmount = Math.round((r.amount * rate / 100) / 10000) * 10000; return { ...r, amount: newAmount, description: `${r.description} (${rate}%)` }; } return r; });
        };

        return { actualRecords: applyApprenticeLogic(allActualRecords), estimatedRecords: applyApprenticeLogic(allEstimatedRecords) };
    }, [contracts, staffList, surchargeRates, currentSalaryRules, currentSingleServices, teams]); // FIXED dependency

    return { actualRecords, estimatedRecords };
};
