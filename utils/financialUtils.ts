
import { SelectedContractItem, ComboPackage, PaymentInstallment, PrintProduct, Contract, EditHistoryRecord, SelectedItemCostume, CostumeServiceSelection, PrintProductGroup, SurchargeRates, AllowanceRecord, SingleService, Staff, SalaryRecord, MonthlySalaryAdjustment, Team, LeaveRequest, OTRequest, LateEarlyRequest, PhotoSalaryRule, RevenueLineItem, AttendanceDay, FinancialDetailItem, SalaryRules, MakeupSalaryRule, SalaryRuleVersion, PurchaseOrder } from '../types';
import { isoToVietnamDateString, getVietnamDateString } from './dateUtils';

// ... (existing imports)

// ... (existing code)

export const calculatePOValue = (order: PurchaseOrder) => {
    const totalQuantity = order.items.reduce((sum, item) => {
        const variants = item.variants || [];
        const totalVarQty = variants.reduce((s, v) => s + (v.quantity || 0), 0);
        const hasGender = variants.some(v => (v as any).gender);
        // Robust Pair Check: If gender variants exist, it's a pair, so count = variants / 2
        return sum + (hasGender ? totalVarQty / 2 : totalVarQty);
    }, 0);

    const goodsPrice = order.items.reduce((sum, item) => {
        const variants = item.variants || [];
        const totalVarQty = variants.reduce((s, v) => s + (v.quantity || 0), 0);
        const hasGender = variants.some(v => (v as any).gender);

        // Priority: Derived Pair Logic > item.quantity > totalVarQty
        let qty = 0;
        if (hasGender) {
            qty = totalVarQty / 2;
        } else {
            qty = item.quantity ?? totalVarQty;
        }

        return sum + ((item.price || 0) * qty);
    }, 0);

    return {
        totalQuantity,
        goodsPrice,
        totalAmount: goodsPrice + (order.shippingCost || 0)
    };
};
import { initialPrintProducts } from '../data/pricing/printProducts';
import { initialSurchargeRates } from '../data/settingsData';
import { initialSalaryRuleHistory, getRuleForDate } from '../data/salaryRules';
import { initialSingleServices } from '../data/pricing/singleServices';

// staffMap removed - use staffList from context

export const getAllowanceForDate = (history: AllowanceRecord[], targetDate: string | Date): number => {
    if (!history || history.length === 0) return 0;
    const dateObj = typeof targetDate === 'string' ? new Date(targetDate) : targetDate;
    const targetTime = dateObj.getTime();
    const sorted = [...history].sort((a, b) => new Date(b.effectiveDate).getTime() - new Date(a.effectiveDate).getTime());
    const match = sorted.find(h => new Date(h.effectiveDate).getTime() <= targetTime);
    return match ? match.amount : 0;
};

const roundMoney = (amount: number): number => {
    if (amount < 1000 && amount > -1000) return amount;
    return Math.round(amount / 10000) * 10000;
};

export const calculateProductCostDetails = (items: SelectedContractItem[]) => {
    const details: { name: string; quantity: number; totalCost: number }[] = [];
    items.forEach(item => {
        if (item.type === 'Gói Combo') {
            const pkg = item.item as ComboPackage;
            const handover = item.productHandoverInfo;
            const included = handover?.printedProductInfo?.includedProducts || pkg.productInfo.includedPrints || [];

            included.forEach(p => {
                const product = initialPrintProducts.find(ip => ip.id === p.productId);
                if (product) {
                    details.push({ name: p.name, quantity: p.quantity, totalCost: product.costPrice * p.quantity });
                }
            });

            if (handover?.printedProductInfo?.addedProducts) {
                handover.printedProductInfo.addedProducts.forEach(p => {
                    const product = initialPrintProducts.find(ip => ip.id === p.productId);
                    if (product) {
                        details.push({ name: p.name, quantity: p.quantity, totalCost: product.costPrice * p.quantity });
                    }
                });
            }
        } else if (item.type === 'Sản phẩm ảnh') {
            const product = item.item as PrintProduct;
            details.push({ name: product.name, quantity: item.quantity, totalCost: product.costPrice * item.quantity });
        }
    });
    return details;
};

export const calculateContractTotals = (items: SelectedContractItem[], rates: SurchargeRates = initialSurchargeRates) => {
    const breakdown = generateContractRevenueBreakdown({ items, cachedConfig: rates });
    let totalAmount = 0;
    let totalDiscount = 0;

    breakdown.forEach(item => {
        if (item.amount > 0) {
            totalAmount += item.amount;
        } else {
            totalDiscount += Math.abs(item.amount);
        }
    });

    return { totalAmount, totalDiscount, finalAmount: totalAmount - totalDiscount };
};

export const generateContractRevenueBreakdown = (contract: { items: SelectedContractItem[], cachedConfig?: SurchargeRates, totalDiscount?: number }): RevenueLineItem[] => {
    const items: RevenueLineItem[] = [];
    const rates = contract.cachedConfig || initialSurchargeRates;
    const getItemName = (item: any) => item.name;

    contract.items.forEach(item => {
        const itemPrice = 'salePrice' in item.item ? item.item.salePrice : item.item.price;
        const itemTotal = itemPrice * item.quantity;

        if (item.type === 'Gói Combo') {
            items.push({ description: `Gói chụp: ${getItemName(item.item)}`, amount: itemTotal, group: 'Hạng mục chính', type: 'combo' });
        } else {
            const service = item.item as any;
            let group = 'Phụ phí & Dịch vụ khác';
            if ('category' in service) {
                switch (service.category) {
                    case 'Makeup': group = 'Makeup & Làm tóc'; break;
                    case 'Chụp ảnh': group = 'Chụp ảnh Ngày tổ chức'; break;
                    case 'Thuê đồ': group = 'Thuê thêm Trang phục'; break;
                    case 'Sửa ảnh': group = 'Sản phẩm ảnh & Hậu kỳ'; break;
                }
            } else if ('group' in service) group = 'Sản phẩm ảnh & Hậu kỳ';
            items.push({ description: `${item.quantity} x ${getItemName(item.item)}`, amount: itemTotal, group, type: 'extra' });

            // ADDED: Travel Fee & Extra Services logic for Single Service Makeup
            if ((service.category === 'Makeup' || item.type === 'Dịch vụ lẻ') && (item as any).makeupDetail) {
                const detail = (item as any).makeupDetail;

                // 1. Extra Services (Mother, etc.)
                if (detail.extraServices && detail.extraServices.length > 0) {
                    detail.extraServices.forEach((es: any) => {
                        const serviceInfo = initialSingleServices.find(s => s.id === es.serviceId);
                        if (serviceInfo) {
                            const amount = (serviceInfo.price || 0) * (es.quantity || 1);

                            // Label Logic
                            let label = serviceInfo.name;
                            if (es.target === 'bride_mother') label = `Trang điểm Mẹ Cô dâu`;
                            else if (es.target === 'groom_mother') label = `Trang điểm Mẹ Chú rể`;
                            else if (serviceInfo.name.toLowerCase().includes('người nhà')) label = `Makeup Người nhà`;

                            items.push({
                                description: `${label} (${es.quantity || 1}) - Makeup lẻ`,
                                amount: amount,
                                group: 'Makeup & Làm tóc',
                                type: 'extra'
                            });
                        }
                    });
                }

                // 2. Travel Fee
                // Determine Mode (Global logic fallback handled in Component, here we rely on data or global default)
                // If feeMode is undefined, we check global. 
                const globalMode = rates.makeup.calculationMode || 'km';
                const currentMode = detail.feeMode || globalMode;
                const isManualMode = currentMode === 'manual';

                if (isManualMode) {
                    if (detail.manualTravelFee && detail.manualTravelFee > 0) {
                        items.push({
                            description: `Phụ phí di chuyển (Makeup lẻ)`,
                            amount: detail.manualTravelFee,
                            group: 'Makeup & Làm tóc',
                            type: 'extra'
                        });
                    }
                } else {
                    // KM Mode
                    if (detail.travelDistanceKm && detail.travelDistanceKm > 0) {
                        // For Single Service, usually NO free km supported unless specified. Assume 0 free.
                        const surcharge = detail.travelDistanceKm * rates.makeup.travelFeePerKm;
                        items.push({
                            description: `Phụ phí di chuyển (${detail.travelDistanceKm}km - Makeup lẻ)`,
                            amount: surcharge,
                            group: 'Makeup & Làm tóc',
                            type: 'extra'
                        });
                    }
                }
            }
        }

        let baseDiscountAmount = 0;
        if (item.discountType === 'percent') {
            baseDiscountAmount = Math.round(((itemTotal * item.discountValue) / 100) / 10000) * 10000;
        } else baseDiscountAmount = item.discountValue;

        if (baseDiscountAmount > 0) {
            items.push({ description: `Giảm giá: ${getItemName(item.item)}`, amount: -Math.min(itemTotal, baseDiscountAmount), group: 'Giảm giá & Điều chỉnh', type: 'discount' });
        }

        if (item.priceAdjustments && item.priceAdjustments.length > 0) {
            item.priceAdjustments.forEach(adj => {
                const groupName = adj.amount > 0 ? 'Hạng mục phát sinh' : 'Giảm giá & Điều chỉnh';
                items.push({
                    description: adj.reason,
                    amount: adj.amount,
                    group: groupName,
                    type: adj.amount > 0 ? 'extra' : 'discount'
                });
            });
        }

        if (item.type !== 'Gói Combo') return;
        const pkg = item.item as ComboPackage;

        if (item.productHandoverInfo) {
            const handover = item.productHandoverInfo;
            handover.printedProductInfo.addedProducts.forEach(p => {
                if (p.price > 0) items.push({ description: `${p.quantity} x ${p.name} (${p.upgradeFromId ? 'Nâng cấp' : 'In thêm'})`, amount: p.price, group: 'Sản phẩm ảnh & Hậu kỳ', type: 'extra' });
            });
            const extraPhotosCount = handover.editedPhotoInfo?.extraEditedCount;
            if (extraPhotosCount && extraPhotosCount > 0) {
                const pricePerPhoto = rates.edit.byCategory?.[pkg.category]?.price ?? rates.edit.extraPerPhoto;
                items.push({ description: `Sửa ảnh thêm (${extraPhotosCount} ảnh)`, amount: extraPhotosCount * pricePerPhoto, group: 'Sản phẩm ảnh & Hậu kỳ', type: 'extra' });
            }
        }

        if (item.studioWeddingDetails) {
            (['engagementDay', 'weddingDay'] as const).forEach(dayKey => {
                const day = item.studioWeddingDetails![dayKey];
                const dayLabel = dayKey === 'engagementDay' ? 'Ăn hỏi' : 'Cưới';
                const pkgDayKey = dayKey === 'engagementDay' ? 'engagement' : 'wedding';
                const eventDayConfig = (pkg.eventDays as any)?.[pkgDayKey];

                // UPDATED LOGIC: Include Extra Makeup Services in Breakdown with correct Labels
                day.makeup.extraServices?.forEach(extra => {
                    const serviceInfo = initialSingleServices.find(s => s.id === extra.serviceId);
                    if (serviceInfo) {
                        const amount = serviceInfo.price * (extra.quantity || 1);

                        // Custom label logic
                        let label = serviceInfo.name;
                        if (extra.target === 'bride_mother') label = `Trang điểm Mẹ Cô dâu`;
                        else if (extra.target === 'groom_mother') label = `Trang điểm Mẹ Chú rể`;
                        else if (serviceInfo.name.toLowerCase().includes('người nhà')) label = `Makeup Người nhà`;

                        items.push({
                            description: `${label} (${extra.quantity || 1}) - ${dayLabel}`,
                            amount: amount,
                            group: 'Makeup & Làm tóc',
                            type: 'extra'
                        });
                    }
                });

                const maxDist = eventDayConfig?.makeupLocation === 'Tại nhà'
                    ? (eventDayConfig?.maxTravelDistance || 0) : 0;

                // CHECK FOR MANUAL MODE in Global Config OR Specific Service Config
                // Note: Currently SurchargeRates (rates) doesn't have mode, but we added it to types. 
                // We check if the specific service selection has 'manualTravelFee'.


                // CHECK FOR FEE MODE
                const feeMode = day.makeup.feeMode || 'km'; // Default to km if not set
                const makeupKm = (day.makeup.locationType?.startsWith('home') || day.makeup.locationType === 'other') ? (day.makeup.travelDistanceKm || 0) : 0;

                if (feeMode === 'manual') {
                    if (day.makeup.manualTravelFee !== undefined && day.makeup.manualTravelFee > 0) {
                        items.push({
                            description: `Phụ phí di chuyển Makeup - ${dayLabel}`,
                            amount: day.makeup.manualTravelFee,
                            group: 'Makeup & Làm tóc',
                            type: 'extra'
                        });
                    }
                } else {
                    // KM Mode
                    if (makeupKm > maxDist) {
                        const extraKm = makeupKm - maxDist;
                        items.push({ description: `Phụ phí di chuyển Makeup (${extraKm}km) - ${dayLabel}`, amount: extraKm * rates.makeup.travelFeePerKm, group: 'Makeup & Làm tóc', type: 'extra' });
                    }
                }

                if (day.photography.useService) {
                    if ((day.photography.locationType === 'groom_to_bride' || day.photography.locationType === 'bride_to_groom') && (day.photography.travelDistanceKm || 0) > 40) {
                        items.push({ description: `Phụ phí di chuyển Chụp ảnh - ${dayLabel}`, amount: rates.photo.travelSurcharge, group: 'Chụp ảnh Ngày tổ chức', type: 'extra' });
                    }

                    const isPhotoInPkg = eventDayConfig?.photography;
                    if (!isPhotoInPkg) {
                        const extraPhotoPrice = dayKey === 'engagementDay' ? rates.photo.engagementExtra : rates.photo.weddingExtra;
                        items.push({ description: `Dịch vụ Chụp ảnh - ${dayLabel}`, amount: extraPhotoPrice, group: 'Chụp ảnh Ngày tổ chức', type: 'extra' });
                    }
                }
            });
        }
    });
    return items;
};

export const generatePaymentSchedule = (finalAmount: number, totalPaidSoFar: number, items: SelectedContractItem[], rates: SurchargeRates = initialSurchargeRates, creationDate?: string, salaryRules?: SalaryRules): PaymentInstallment[] => {
    // 1. Try to get Dynamic Schedule from SalaryRules
    const mainPackageItem = items.find(i => i.type === 'Gói Combo');
    const category = (mainPackageItem?.item as ComboPackage)?.category;

    // --- DATE UTILS ---
    const formatDateDesc = (d: string | undefined | null) => {
        if (!d) return 'Chưa chốt ngày';
        const date = new Date(d);
        return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
    };

    const addDays = (d: string | undefined, days: number) => {
        if (!d) return null;
        try {
            const date = new Date(d);
            date.setDate(date.getDate() + days);
            return isoToVietnamDateString(date.toISOString());
        } catch (e) { return null; }
    };

    // Determine Base Dates
    let today = getVietnamDateString();
    if (creationDate) {
        if (creationDate.match(/^\d{1,2}\/\d{1,2}\/\d{4}$/)) {
            const parts = creationDate.split('/');
            today = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        } else if (creationDate.includes('T')) {
            today = isoToVietnamDateString(creationDate) || today;
        } else if (creationDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
            today = creationDate;
        }
    }

    let shootDate = mainPackageItem?.shootDayInfo?.date;
    let engagementDate = mainPackageItem?.studioWeddingDetails?.engagementDay?.date;
    let weddingDate = mainPackageItem?.studioWeddingDetails?.weddingDay?.date;
    let handoverDate = mainPackageItem?.productHandoverInfo?.printedProductInfo?.returnDate;

    // --- DYNAMIC LOGIC ---
    if (salaryRules?.customerPaymentSchedules && category && salaryRules.customerPaymentSchedules[category]) {
        const configSteps = salaryRules.customerPaymentSchedules[category];
        const schedule: PaymentInstallment[] = [];

        let remainingAmount = finalAmount;
        const totalSteps = configSteps.length;

        // Process steps
        configSteps.forEach((step, index) => {
            let amount = 0;
            let date: string | null = null;
            let dateDesc = '';

            // 1. Calculate Amount
            if (step.paymentType === 'amount') {
                amount = step.paymentValue || 0;
            } else if (step.paymentType === 'percent') {
                // Percent of PACKAGE PRICE (usually), or Final Amount? 
                // Context: "Thanh toán 60% giá trị gói chụp" -> Implies Package Price.
                // However, "Final Amount" is safer to ensure full payment. 
                // Let's assume Percent of FINAL AMOUNT for simplicity, OR Package Price if it's "Gói".
                // Detailed Requirement: "60% giá trị gói" -> usually base price. 
                // But let's use FinalAmount to avoid under-collecting if there are huge extras.
                // *User's screenshot says*: "60% Gói". 
                // Let's use Package Price if available, else Final Amount.
                const pkgPrice = (mainPackageItem?.item as any)?.salePrice || finalAmount;
                amount = (pkgPrice * (step.paymentValue || 0)) / 100;
            } else if (step.paymentType === 'remaining') {
                amount = remainingAmount; // Will adjust later based on what's left
            }

            // 2. Resolve Date
            switch (step.relatedDateKey) {
                case 'creationDate': date = today; break;
                case 'shootDate': date = shootDate || null; break;
                case 'engagementDate': date = engagementDate || null; break;
                case 'weddingDate': date = weddingDate || null; break;
                case 'handoverDate': date = handoverDate || null; break;
                default: date = null; break; // Custom or undefined
            }

            // Fallback Date Logic if null
            if (!date && step.relatedDateKey === 'handoverDate') {
                // Try to guess handover date like before
                if (weddingDate) date = addDays(weddingDate, -2);
                else if (shootDate) date = addDays(shootDate, 7);
            }

            dateDesc = date ? `${formatDateDesc(date)}` : (step.relatedDateKey === 'custom' ? 'Chưa xác định' : 'Chờ cập nhật'); // Or use step label? 

            // Adjust Amount for Deposit (First Step) logic if needed? 
            // Actually just push to list.

            schedule.push({
                name: step.label,
                amount: Math.round(amount), // provisional
                date: date || undefined,
                dateDescription: dateDesc,
                description: step.content
            });
        });

        // 3. Re-calculate 'remaining' and validate totals
        // Logic: 
        // - Sum up 'amount' and 'percent' types.
        // - 'remaining' type gets (FinalAmount - Sum).
        // - If Multiple 'remaining'? Split equally? Or just last one. Assume last one.

        let currentSum = 0;
        schedule.forEach(s => {
            // If it was NOT remaining, add to sum
            // We need to identify which one was 'remaining' origin. 
            // Currently we just have values. 
            // We need to map back to config or store type in the object? 
            // Let's re-iterate config.
        });

        // Better approach: Calculate strictly.
        const calculatedSchedule: PaymentInstallment[] = [];
        let accumulated = 0;

        configSteps.forEach((step, index) => {
            let amount = 0;
            if (step.paymentType === 'amount') {
                amount = step.paymentValue || 0;
            } else if (step.paymentType === 'percent') {
                const pkgPrice = (mainPackageItem?.item as any)?.salePrice || finalAmount;
                amount = Math.round((pkgPrice * (step.paymentValue || 0)) / 100);
            } else if (step.paymentType === 'remaining') {
                amount = Math.max(0, finalAmount - accumulated);
            }

            // Logic: Deposit is special? 
            // "Đặt cọc" (Step 1) is usually fixed.
            // If User has paid MORE than deposit? 
            // e.g. TotalPaid = 2tr, Deposit config = 1tr.
            // Should Step 1 be 2tr? 
            // Standard logic: Show the PLAN. 
            // If Step 1 is "Deposit" (1tr), and user paid 2tr, then Step 1 is 1tr (Paid), Step 2 reduced? 
            // OR Step 1 becomes 2tr?
            // Existing logic: "const firstPaymentAmount = totalPaidSoFar > 0 ? totalPaidSoFar : requiredImmediatePayment;"
            // If strict config, we Stick to Config.
            // Exception: If this is the FIRST step and totalPaid > configAmount, we might want to show actual paid.

            if (index === 0 && totalPaidSoFar > amount) {
                amount = totalPaidSoFar;
            } else if (step.paymentType === 'remaining') {
                // Recalculate to ensure match
                amount = Math.max(0, finalAmount - accumulated);
            }

            accumulated += amount;

            // Date mapping again
            let date: string | null = null;
            switch (step.relatedDateKey) {
                case 'creationDate': date = today; break;
                case 'shootDate': date = shootDate || null; break;
                case 'engagementDate': date = engagementDate || null; break;
                case 'weddingDate': date = weddingDate || null; break;
                case 'handoverDate': date = handoverDate || null; break;
                default: date = null; break;
            }
            if (!date && step.relatedDateKey === 'handoverDate') {
                if (weddingDate) date = addDays(weddingDate, -2);
                else if (shootDate) date = addDays(shootDate, 7);
            }

            calculatedSchedule.push({
                name: step.label,
                amount: amount,
                date: date || undefined,
                dateDescription: date ? formatDateDesc(date) : step.content, // Fallback desc
                description: step.content
            });
        });

        return calculatedSchedule.filter(s => s.amount > 0 || s.name.toLowerCase().includes('trả ảnh') || s.name.toLowerCase().includes('quyết toán'));
    }

    // --- FALLBACK TO HARDCODED LOGIC (EXISTING) ---
    // ... (Keep existing code below inside an else or just structure it so it falls through if no rule found)

    if (category === 'Cưới Studio') {
        const pkg = mainPackageItem?.item as ComboPackage;
        const basePrice = pkg ? pkg.salePrice : 0;
        const step2AmountPercentage = Math.round((basePrice * 0.60) / 100000) * 100000;

        // Date Logic for 'Nhận ảnh' (Final Payment)
        // Default: 2 days BEFORE Wedding Date (if exists)
        // Fallback: 8 days AFTER Shoot Date
        let calculatedStep3Date = handoverDate;
        let step3Desc = 'Ngày trả ảnh sản phẩm';

        if (!calculatedStep3Date) {
            if (mainPackageItem?.studioWeddingDetails?.weddingDay?.date) {
                // If pickup date is known, use that.
                if (mainPackageItem.studioWeddingDetails?.weddingDay?.pickupDate) {
                    calculatedStep3Date = mainPackageItem.studioWeddingDetails.weddingDay.pickupDate;
                    step3Desc = 'Trả ảnh in (Cùng ngày lấy váy cưới)';
                } else {
                    calculatedStep3Date = addDays(mainPackageItem.studioWeddingDetails.weddingDay.date, -2);
                    step3Desc = 'Trả ảnh in (Trước cưới 2 ngày)';
                }
            } else if (shootDate) {
                // If no wedding date, assum 7 days after shoot is the "Edited Photos" return or general handover
                calculatedStep3Date = addDays(shootDate, 7);
                step3Desc = 'Trả ảnh sửa (7 ngày sau chụp)';
            }
        } else {
            step3Desc = `Ngày trả ảnh: ${formatDateDesc(calculatedStep3Date)}`;
        }

        // --- LOGIC GỘP NGÀY CHỤP VÀ NGÀY KÝ ---
        const isSameDayShoot = shootDate && today && shootDate === today;

        if (isSameDayShoot) {
            // ... (Same Day Logic) ...
            const requiredImmediatePayment = 1000000 + step2AmountPercentage;
            const firstPaymentAmount = totalPaidSoFar > 0 ? totalPaidSoFar : requiredImmediatePayment;
            const remainingForLastStep = Math.max(0, finalAmount - firstPaymentAmount);

            const isFullPayment = firstPaymentAmount >= (requiredImmediatePayment - 100000);

            return [
                {
                    name: isFullPayment ? 'Đợt 1: Cọc + 60%' : 'Đợt 1: Đặt cọc',
                    amount: firstPaymentAmount,
                    date: today,
                    dateDescription: formatDateDesc(today),
                    description: isFullPayment ? 'Cọc giữ lịch & Thanh toán 60% (Chụp ngay)' : 'Đặt cọc giữ lịch (Chụp ngay)'
                },
                {
                    name: 'Đợt 2: Nhận ảnh',
                    amount: remainingForLastStep,
                    date: calculatedStep3Date,
                    dateDescription: step3Desc, // Updated description
                    description: 'Thanh toán nốt phần còn lại'
                }
            ];

        } else {
            // Normal 3-phase Logic: Đặt cọc 1tr → 60% ngày chụp → Phần còn lại
            // Đặt cọc luôn là 1,000,000 (cố định), không phụ thuộc vào số tiền đã trả
            const depositAmount = 1000000;
            const step2Amount = step2AmountPercentage;
            const step3Amount = Math.max(0, finalAmount - depositAmount - step2Amount);
            const step2Date = shootDate || weddingDate || engagementDate; // Prefer shoot, then wedding

            return [
                { name: 'Đợt 1: Đặt cọc', amount: depositAmount, date: today, dateDescription: formatDateDesc(today), description: 'Đặt cọc giữ lịch' },
                { name: 'Đợt 2: Ngày chụp', amount: step2Amount, date: step2Date || null, dateDescription: step2Date ? `Ngày chụp/Tiệc: ${formatDateDesc(step2Date)}` : 'Ngay khi chụp ảnh', description: `Thanh toán 60% giá trị gói chụp` },
                {
                    name: 'Đợt 3: Nhận ảnh',
                    amount: step3Amount,
                    date: calculatedStep3Date,
                    dateDescription: step3Desc,
                    description: 'Thanh toán nốt phần còn lại'
                }
            ].filter(p => p.amount > 0 || p.name.includes('Đợt 3'));
        }
    }


    // Logic for Others (Baby, Family, etc)
    // "thanh toán toàn bộ gói chụp đã lựa chọn nếu có phát sinh chi phí in ảnh sẽ thanh toán vào ngày lấy ảnh in"
    // Installment 1: Deposit
    // Installment 2: Shoot Day (Pay remainder of PACKAGE PRICE)
    // Installment 3: Handover (Pay any excess, e.g. prints)

    let suggestedDeposit = 500000; // Default for Family/Fashion/etc
    if (category === 'Baby') suggestedDeposit = 300000;
    else if (!category) suggestedDeposit = 500000;

    // Ensure deposit doesn't exceed total
    const actualDeposit = Math.min(finalAmount, totalPaidSoFar > 0 ? totalPaidSoFar : suggestedDeposit);

    // Calculate Package Price (Main Item + Mandatory Upgrades?)
    // User said "toàn bộ gói chụp đã lựa chọn". Usually just the Main Package Item price.
    const packagePrice = mainPackageItem?.item ? ('salePrice' in mainPackageItem.item ? mainPackageItem.item.salePrice : 0) : finalAmount;

    // Amount to pay by Shoot Day (Target) = Package Price
    // But we already paid Deposit.
    // So Installment 2 Amount = Package Price - Deposit.
    // If Package Price > Final Amount (Discount?), clamp to Final Amount.
    const targetPaidByShoot = Math.min(finalAmount, packagePrice);
    const step2Amount = Math.max(0, targetPaidByShoot - actualDeposit);

    // Remaining for Handover (Prints, extras) = Final Amount - (Deposit + Step 2)
    const step3Amount = Math.max(0, finalAmount - actualDeposit - step2Amount);

    // Calculate dates for others
    // Edited: Shoot + 4, Prints: Shoot + 3
    let otherStep2Date = shootDate || today;

    let otherStep3Date = handoverDate;
    if (!otherStep3Date && shootDate) {
        otherStep3Date = addDays(shootDate, 3); // Prints return logic (Shoot + 3)
    }

    const schedule: PaymentInstallment[] = [];

    // 1. Deposit
    schedule.push({
        name: 'Đợt 1: Đặt cọc',
        amount: actualDeposit,
        date: today,
        dateDescription: formatDateDesc(today),
        description: 'Đặt cọc giữ lịch'
    });

    // 2. Shoot Day
    if (step2Amount > 0) {
        schedule.push({
            name: 'Đợt 2: Ngày chụp',
            amount: step2Amount,
            date: otherStep2Date,
            dateDescription: otherStep2Date ? `Ngày chụp (${formatDateDesc(otherStep2Date)})` : 'Ngay khi chụp ảnh',
            description: 'Thanh toán hết chi phí gói chụp' // "Thanh toán toàn bộ gói chụp"
        });
    }

    // 3. Handover (if extras exist)
    if (step3Amount > 0) {
        schedule.push({
            name: 'Đợt 3: Trả ảnh in',
            amount: step3Amount,
            date: otherStep3Date,
            dateDescription: otherStep3Date ? `Trả ảnh in (${formatDateDesc(otherStep3Date)})` : 'Khi nhận sản phẩm',
            description: 'Thanh toán chi phí phát sinh (in ảnh)'
        });
    }

    return schedule;
};

export const calculateMonthlyStaffSalary = (
    staff: Staff,
    monthKey: string,
    actualRecords: SalaryRecord[],
    monthlyAdjustments: MonthlySalaryAdjustment[],
    allEvents: any[] = [],
    lateEarlyRequests: LateEarlyRequest[] = [],
    otRequests: OTRequest[] = [],
    leaveRequests: LeaveRequest[] = [],
    contracts: Contract[] = [],
    staffList: Staff[] = [],
    salaryRuleHistoryOrRules?: SalaryRuleVersion[] | SalaryRules
) => {
    let getRulesForDate = (date: string | Date) => {
        if (Array.isArray(salaryRuleHistoryOrRules)) {
            return getRuleForDate(salaryRuleHistoryOrRules, date);
        }
        return (salaryRuleHistoryOrRules as SalaryRules) || initialSalaryRuleHistory[0].rules;
    };

    const [year, month] = monthKey.split('-').map(Number);
    const monthEnd = new Date(year, month, 0, 23, 59, 59, 999);

    const monthEndRules = getRulesForDate(monthEnd);

    // Use dynamic standard working days if available, else default to 26
    const standardWorkingDays = monthEndRules.standardWorkingDays || 26;
    const otRate = monthEndRules.otRate || 30000;

    const isFreelancer = staff.title === 'Freelancer';
    const isApprentice = staff.title === 'Học viên';

    const bonusRatePercent = isApprentice ? (monthEndRules.apprentice?.bonusRate || 60) : 100;

    // --- 1. PRODUCT SALARY (STRICTLY FROM ACTUAL RECORDS) ---
    const productRecords = actualRecords.filter(r => {
        const rDate = new Date(r.date);
        return r.staffId === staff.id &&
            rDate.getFullYear() === year &&
            rDate.getMonth() + 1 === month;
    });

    const productSalaryTotal = productRecords.reduce((sum, r) => sum + r.amount, 0);

    // --- 2. ATTENDANCE & LEAVE ---
    const dailyAttendance: AttendanceDay[] = [];
    let totalApprovedLeaveDays = 0;
    let totalOTAmount = 0;

    const now = new Date();
    const isCurrentMonth = now.getFullYear() === year && (now.getMonth() + 1) === month;
    let endDay = new Date(year, month, 0).getDate();
    if (isCurrentMonth) endDay = Math.max(0, now.getDate());

    for (let d = 1; d <= endDay; d++) {
        const currentDate = new Date(year, month - 1, d);
        const dateStr = currentDate.toISOString().split('T')[0];
        let checkIn = "08:00";
        let checkOut = "18:00";
        let status: AttendanceDay['status'] = 'Đi làm';
        let note = "";
        let colorClass = "text-green-600";
        let otMinutes = 0;
        let isLeave = false;

        const leave = leaveRequests.find(r => r.staffId === staff.id && r.status === 'Đã duyệt' && dateStr >= r.startDate && dateStr <= r.endDate);
        if (leave) {
            status = 'Nghỉ phép';
            isLeave = true; checkIn = "--:--"; checkOut = "--:--"; note = leave.reason; colorClass = "text-red-600 font-bold"; totalApprovedLeaveDays++;
        } else {
            const lateEarly = lateEarlyRequests.find(r => r.staffId === staff.id && r.status === 'Đã duyệt' && r.date === dateStr);
            if (lateEarly) {
                if (lateEarly.type === 'Đi muộn') { status = 'Đi muộn'; checkIn = lateEarly.time; note = `Muộn ${lateEarly.minutes}p: ${lateEarly.reason}`; colorClass = "text-amber-600"; }
                else { status = 'Về sớm'; checkOut = lateEarly.time; note = `Sớm ${lateEarly.minutes}p: ${lateEarly.reason}`; colorClass = "text-orange-600"; }
            }
            const ot = otRequests.find(r => r.staffId === staff.id && r.status === 'Đã duyệt' && r.date === dateStr);
            if (ot) {
                const mins = ot.finalMinutes !== undefined ? ot.finalMinutes : ot.minutes;
                otMinutes = mins;
                if (!isFreelancer && !isApprentice) totalOTAmount += Math.round((mins / 60) * otRate);
                if (status === 'Đi làm') { status = 'Làm thêm (OT)'; colorClass = "text-blue-600"; }
                note += (note ? " | " : "") + `OT ${mins}p (${ot.startTime}-${ot.endTime})`;
            }
        }
        dailyAttendance.push({ date: dateStr, checkIn, checkOut, status, note, colorClass, otMinutes, isLeave });
    }

    let calculatedBaseSalary = 0;
    let calculatedAllowance = 0;
    let leaveDeduction = 0;
    let unpaidDays = 0;

    if (isFreelancer || isApprentice) {
        calculatedBaseSalary = 0; calculatedAllowance = 0; leaveDeduction = 0; unpaidDays = totalApprovedLeaveDays;
    } else {
        const dailyBaseSalary = staff.salary.base / standardWorkingDays;
        calculatedBaseSalary = staff.salary.base;
        calculatedAllowance = staff.salary.allowance;
        const maxLeave = monthEndRules.bonuses.attendance.maxLeaveDays;
        unpaidDays = Math.max(0, totalApprovedLeaveDays - maxLeave);
        leaveDeduction = Math.round(unpaidDays * dailyBaseSalary);
        let paidLeaveCount = 0;
        dailyAttendance.forEach(day => { if (day.isLeave && paidLeaveCount < maxLeave) { day.status = 'Nghỉ có lương'; day.colorClass = 'text-green-500 font-medium'; paidLeaveCount++; } });
    }

    // --- 3. BONUSES & ADJUSTMENTS ---
    const bonusDetails: FinancialDetailItem[] = [];

    // --- 3.1 5-STAR RATING BONUS (UPDATED LOGIC) ---
    // Only Official Staff gets this bonus. Freelancers/Apprentices usually get higher product rate or KPI.
    // ALSO check for 'Cưới Studio' category exclusively.
    if (!isFreelancer && !isApprentice && monthEndRules.bonuses.fiveStarRating.amount > 0) {
        let starCount = 0;
        const fiveStarBonusAmount = monthEndRules.bonuses.fiveStarRating.amount;

        contracts.forEach(c => {
            const fb = c.feedback;
            if (fb && fb.rating === 5) {
                const fbDate = new Date(fb.date);
                if (fbDate.getFullYear() === year && fbDate.getMonth() + 1 === month) {
                    // 1. Check if contract category is 'Cưới Studio'
                    const mainItem = c.items.find(i => i.type === 'Gói Combo');
                    const pkgCategory = (mainItem?.item as ComboPackage)?.category;

                    if (pkgCategory === 'Cưới Studio') {
                        // 2. Check if staff was explicitly involved (has feedback or product record)
                        // Simple check: Was this staff rated in this contract?
                        // If no explicit rating, fallback to checking if they have a product record for this contract
                        const isExplicitlyRated = fb.staffRatings?.[staff.id] === 5;
                        const wasInvolved = productRecords.some(r => r.contractId === c.id);

                        if (isExplicitlyRated || (wasInvolved && fb.rating === 5)) {
                            starCount++;
                        }
                    }
                }
            }
        });

        if (starCount > 0) {
            bonusDetails.push({ name: `Thưởng đánh giá 5 sao (${starCount} lượt - Cưới Studio)`, amount: starCount * fiveStarBonusAmount, type: 'bonus' });
        }
    }

    // --- 3.2 SALE KPI BONUS (NEW AUTOMATION) ---
    if (staff.team === 'Sale' && monthEndRules.bonuses.kpi?.sale) {
        let salesCount = 0;

        // Count contracts signed in this month by this staff
        contracts.forEach(c => {
            // Status check: Active or Completed (not Cancelled)
            if (c.status !== 'Đã hủy') {
                const cDate = new Date(c.creationDate);
                if (cDate.getFullYear() === year && cDate.getMonth() + 1 === month) {
                    const firstPayment = c.paymentHistory[0];
                    // Sales person is identified by recipient of first payment (Deposit)
                    if (firstPayment && firstPayment.recipientId === staff.id) {
                        salesCount++;
                    }
                }
            }
        });

        if (salesCount > 0) {
            const tiers = monthEndRules.bonuses.kpi.sale.sort((a, b) => b.threshold - a.threshold);
            const achievedTier = tiers.find(t => salesCount >= t.threshold);

            if (achievedTier) {
                bonusDetails.push({
                    name: `Thưởng KPI Doanh số (${salesCount} HĐ - Mốc ${achievedTier.threshold})`,
                    amount: achievedTier.amount,
                    type: 'bonus'
                });
            }
        }
    }

    const adj = monthlyAdjustments.find(a => a.staffId === staff.id && a.month === monthKey);
    let deductionAmount = leaveDeduction;

    if (adj) {
        const bonusFields: (keyof MonthlySalaryAdjustment)[] = ['lamThem', 'support', 'thueDo', 'sale', 'luongTrachNhiem', 'thuongNhanVienXuatSac', 'thuongDoanhSo', 'thuongKPI', 'thuongThamNien', 'troCapKhac'];
        bonusFields.forEach(field => { const val = adj[field]; if (typeof val === 'number' && val > 0) bonusDetails.push({ name: field.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()), amount: val, type: 'bonus' }); });
        if (adj.giamTru > 0) {
            deductionAmount += adj.giamTru;
        }
    }

    if ((isFreelancer || isApprentice) && monthEndRules.freelancer?.kpi) {
        // Count unique jobs from Product Records
        const uniqueJobs = new Set(productRecords.map(r => r.contractId)).size;
        const tiers = monthEndRules.freelancer.kpi.sort((a, b) => b.threshold - a.threshold);
        const achievedTier = tiers.find(t => uniqueJobs >= t.threshold);
        if (achievedTier) {
            let bonusAmount = achievedTier.amount;
            if (isApprentice) {
                bonusAmount = bonusAmount * (bonusRatePercent / 100);
            }
            bonusDetails.push({
                name: `Thưởng KPI ${isApprentice ? 'Học viên' : 'Freelancer'} (${uniqueJobs} Jobs)`,
                amount: roundMoney(bonusAmount),
                type: 'bonus'
            });
        }
    }

    if (totalOTAmount > 0) bonusDetails.push({ name: 'Tăng ca (OT)', amount: totalOTAmount, type: 'bonus' });

    const totalBonuses = bonusDetails.reduce((sum, i) => sum + i.amount, 0);

    return {
        baseSalary: calculatedBaseSalary,
        allowance: calculatedAllowance,
        productSalaryTotal,
        bonusTotal: totalBonuses,
        adjustmentsTotal: totalBonuses,
        leaveDeduction,
        deductions: deductionAmount,
        totalSalary: calculatedBaseSalary + calculatedAllowance + productSalaryTotal + totalBonuses - deductionAmount,
        productRecords,
        dailyAttendance,
        bonusDetails,
        totalLeaveDays: totalApprovedLeaveDays,
        unpaidDays
    };
};
