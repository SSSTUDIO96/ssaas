
import { useMemo } from 'react';
import { useContracts, usePersonnel, useInventory } from '../../contexts/AppContext';
import { useSalaryData } from '../personnel/useSalaryData';
import { useScheduleData } from '../schedule/useScheduleData';
import { Contract, Expense, PaymentHistoryEntry, SalaryRecord, InventoryItemStatus, ComboPackage, SingleService, Staff } from '../../types';
import { initialPrintProducts } from '../../data/pricing/printProducts';
import { extraPhotoPrices, DEFAULT_EXTRA_PHOTO_PRICE } from '../../data/pricing/photoEditingPrices';
import { initialSingleServices } from '../../data/pricing/singleServices';

export const useReportData = (startDate: Date, endDate: Date, user: Staff | null) => {
    const { contracts, expenses, leaveRequests, adHocEvents, conceptShoots } = useContracts();
    const { staffList } = usePersonnel();
    const { actualRecords } = useSalaryData();
    const { allEvents } = useScheduleData();
    const { inventoryItems, purchaseOrders, suppliers } = useInventory();

    return useMemo(() => {
        const isDirector = user?.title === 'Giám Đốc' || user?.title === 'Phó giám đốc';

        // --- Filter Data by Date Range ---
        const contractsCreatedInRange = contracts.filter(c => {
            const date = new Date(c.creationDate);
            return date >= startDate && date <= endDate;
        });

        const expensesInRange = expenses.filter(e => {
            const date = new Date(e.date);
            return date >= startDate && date <= endDate;
        });

        // --- 1. CONTRACTS GROUP ---
        const totalSigned = contractsCreatedInRange.length;
        const cancelledContracts = contractsCreatedInRange.filter(c => c.status === 'Đã hủy');
        const cancellationRate = totalSigned > 0 ? (cancelledContracts.length / totalSigned) * 100 : 0;

        const contractsWithDebt = contracts.filter(c => {
            const totalPaid = c.paymentHistory.reduce((sum, p) => sum + p.amount, 0);
            return c.finalAmount > totalPaid && c.status !== 'Đã hủy';
        });
        const debtCount = contractsWithDebt.length;
        // HIDE FINANCIAL: Debt Amount
        const totalDebtAmount = isDirector ? contractsWithDebt.reduce((sum, c) => sum + (c.finalAmount - c.paymentHistory.reduce((pSum, p) => pSum + p.amount, 0)), 0) : 0;

        const contractsByCategory = contractsCreatedInRange.reduce((acc, c) => {
            const pkg = c.items.find(i => i.type === 'Gói Combo')?.item as ComboPackage;
            const cat = pkg?.category || 'Khác';
            acc[cat] = (acc[cat] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        const contractsByCategoryData = Object.entries(contractsByCategory).map(([name, value]) => ({ name, value }));

        const contractsBySource = contractsCreatedInRange.reduce((acc, c) => {
            acc[c.customerInfo.source] = (acc[c.customerInfo.source] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        const contractsBySourceData = Object.entries(contractsBySource).map(([name, value]) => ({ name, value }));

        // --- Package Statistics (Revenue & Usage by Package Name) ---
        const packageRevenueMap: Record<string, { revenue: number; count: number; category: string }> = {};

        contractsCreatedInRange.forEach(c => {
            if (c.status === 'Đã hủy') return;
            const mainItem = c.items.find(i => i.type === 'Gói Combo');
            if (!mainItem) return;

            const pkg = mainItem.item as ComboPackage;
            const packageName = pkg.name || 'Gói không tên';
            const category = pkg.category || 'Khác';

            if (!packageRevenueMap[packageName]) {
                packageRevenueMap[packageName] = { revenue: 0, count: 0, category };
            }
            packageRevenueMap[packageName].revenue += c.finalAmount;
            packageRevenueMap[packageName].count += 1;
        });

        const topPackagesByRevenue = Object.entries(packageRevenueMap)
            .map(([name, data]) => ({ name, revenue: data.revenue, count: data.count, category: data.category }))
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 10);

        const topPackagesByUsage = Object.entries(packageRevenueMap)
            .map(([name, data]) => ({ name, revenue: data.revenue, count: data.count, category: data.category }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 10);

        // Group packages by category for detailed breakdown
        const packagesByCategory: Record<string, { name: string; revenue: number; count: number }[]> = {};
        Object.entries(packageRevenueMap).forEach(([name, data]) => {
            if (!packagesByCategory[data.category]) {
                packagesByCategory[data.category] = [];
            }
            packagesByCategory[data.category].push({ name, revenue: data.revenue, count: data.count });
        });
        // Sort each category's packages by revenue
        Object.values(packagesByCategory).forEach(pkgs => {
            pkgs.sort((a, b) => b.revenue - a.revenue);
        });


        // --- 2. WORK / OPERATIONS GROUP ---
        let studioShootsCount = 0;
        let engagementDaysCount = 0;
        let weddingDaysCount = 0;
        let makeupSchedulesCount = 0;
        let pickupSchedulesCount = 0;

        contracts.forEach(c => {
            if (c.status === 'Đã hủy') return;
            const mainItem = c.items.find(i => i.type === 'Gói Combo');
            if (!mainItem) return;

            if (mainItem.shootDayInfo?.date) {
                const d = new Date(mainItem.shootDayInfo.date);
                if (d >= startDate && d <= endDate) studioShootsCount++;
                if (d >= startDate && d <= endDate && mainItem.shootDayInfo.personnel.Makeup) makeupSchedulesCount++;
            }

            const details = mainItem.studioWeddingDetails;
            if (details) {
                if (details.engagementDay?.date) {
                    const d = new Date(details.engagementDay.date);
                    if (d >= startDate && d <= endDate) engagementDaysCount++;
                    if (d >= startDate && d <= endDate && details.engagementDay.makeup.useService) makeupSchedulesCount++;
                    details.engagementDay.makeup.extraServices?.forEach(ex => {
                        if (d >= startDate && d <= endDate) makeupSchedulesCount += (ex.quantity || 1);
                    });
                }
                if (details.weddingDay?.date) {
                    const d = new Date(details.weddingDay.date);
                    if (d >= startDate && d <= endDate) weddingDaysCount++;
                    if (d >= startDate && d <= endDate && details.weddingDay.makeup.useService) makeupSchedulesCount++;
                    details.weddingDay.makeup.extraServices?.forEach(ex => {
                        if (d >= startDate && d <= endDate) makeupSchedulesCount += (ex.quantity || 1);
                    });
                }

                const engPickup = details.engagementDay.pickupDate ? new Date(details.engagementDay.pickupDate) : null;
                const wedPickup = details.weddingDay.pickupDate ? new Date(details.weddingDay.pickupDate) : null;

                if (engPickup && engPickup >= startDate && engPickup <= endDate) pickupSchedulesCount++;
                if (wedPickup && wedPickup >= startDate && wedPickup <= endDate && (!engPickup || wedPickup.getTime() !== engPickup.getTime())) pickupSchedulesCount++;
            }
        });

        const staffLeaveByTeam = leaveRequests.reduce((acc, req) => {
            if (req.status === 'Đã duyệt') {
                const reqDate = new Date(req.startDate);
                if (reqDate >= startDate && reqDate <= endDate) {
                    const staff = staffList.find(s => s.id === req.staffId);
                    if (staff) {
                        acc[staff.team] = (acc[staff.team] || 0) + 1;
                    }
                }
            }
            return acc;
        }, {} as Record<string, number>);
        const staffLeaveData = Object.entries(staffLeaveByTeam).map(([name, value]) => ({ name, value }));


        // --- 3. PRINTING GROUP ---
        const printStats = {
            totalItems: 0,
            byType: {} as Record<string, number>,
            bySize: {} as Record<string, number>,
            byMaterial: {} as Record<string, number>,
            byFrame: {} as Record<string, number>,
            byProductName: {} as Record<string, number>,
        };

        contracts.forEach(c => {
            const mainItem = c.items.find(i => i.type === 'Gói Combo');
            if (!mainItem) return;

            const printDateStr = mainItem.productHandoverInfo?.printedProductInfo.returnDate;
            const relevantDate = printDateStr ? new Date(printDateStr) : new Date(c.creationDate);

            if (relevantDate >= startDate && relevantDate <= endDate) {
                const allPrints = [
                    ...(mainItem.productHandoverInfo?.printedProductInfo.includedProducts || []),
                    ...(mainItem.productHandoverInfo?.printedProductInfo.addedProducts || [])
                ];

                allPrints.forEach(p => {
                    printStats.totalItems += p.quantity;
                    const simpleName = p.name.split('(')[0].trim();
                    printStats.byProductName[simpleName] = (printStats.byProductName[simpleName] || 0) + p.quantity;

                    const prodDetails = initialPrintProducts.find(ip => ip.id === p.productId);
                    if (prodDetails) {
                        printStats.byType[prodDetails.group] = (printStats.byType[prodDetails.group] || 0) + p.quantity;
                        if (prodDetails.size) printStats.bySize[prodDetails.size] = (printStats.bySize[prodDetails.size] || 0) + p.quantity;
                        if (prodDetails.material) printStats.byMaterial[prodDetails.material] = (printStats.byMaterial[prodDetails.material] || 0) + p.quantity;
                        const frameCode = p.selectedFrameCode || prodDetails.frame;
                        if (frameCode) printStats.byFrame[frameCode] = (printStats.byFrame[frameCode] || 0) + p.quantity;
                    }
                });
            }
        });

        const printCharts = {
            byType: (Object.entries(printStats.byType) as [string, number][]).map(([name, value]) => ({ name, value })),
            bySize: (Object.entries(printStats.bySize) as [string, number][]).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
            byMaterial: (Object.entries(printStats.byMaterial) as [string, number][]).map(([name, value]) => ({ name, value })),
            byFrame: (Object.entries(printStats.byFrame) as [string, number][]).map(([name, value]) => ({ name, value })),
            byProductName: (Object.entries(printStats.byProductName) as [string, number][]).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 10),
        };


        // --- 4. INVESTMENT GROUP (HIDE FOR LEADERS) ---
        let totalInvestment = 0;
        const investmentBreakdown: Record<string, number> = {};

        if (isDirector) {
            const purchaseOrdersInRange = purchaseOrders.filter(o => {
                const d = new Date(o.orderDate);
                // Simple date check
                return d >= startDate && d <= endDate;
            });

            // Track matched expenses to avoid double counting
            const matchedExpenseIds = new Set<string>();

            // 1. Process POs first (Prioritized Source)
            purchaseOrdersInRange.forEach(o => {
                const totalAmount = o.deposit + (o.finalPayment || 0); // Money spent logic
                totalInvestment += totalAmount;

                // Determine category from items
                let label = 'Mua hàng khác';
                if (o.items.length > 0) {
                    const firstItem = o.items[0];
                    if (firstItem.category === 'Trang phục') {
                        label = firstItem.subCategory || 'Trang phục (Khác)';
                    } else if (['Phụ kiện', 'Thiết bị', 'Đạo cụ', 'Vật tư'].includes(firstItem.category)) {
                        label = firstItem.category;
                    }
                }
                investmentBreakdown[label] = (investmentBreakdown[label] || 0) + totalAmount;

                // DEDUPLICATION LOGIC: Find matching expenses
                // Check for matches with o.deposit and o.finalPayment
                const amountsToCheck = [o.deposit, o.finalPayment || 0].filter(a => a > 0);

                amountsToCheck.forEach(amt => {
                    const match = expensesInRange.find(e => {
                        // Skip if already matched
                        if (matchedExpenseIds.has(e.id)) return false;

                        // 1. EXACT MATCH via ID (New Logic)
                        // If Expense is linked to this PO via sourceId, it's definitely a duplicate/linked payment.
                        if (e.sourceType === 'PurchaseOrder' && e.sourceId === o.id) return true;

                        // Filter by category for fuzzy match
                        if (!['Đầu tư', 'Vật tư', 'Sửa chữa', 'Thiết bị', 'Mua sắm'].includes(e.category)) return false;

                        // 2. Fuzzy Match (Existing Logic - Fallback)
                        if (Math.abs(e.amount - amt) > 1000) return false;

                        const eDate = new Date(e.date).getTime();
                        const poDate = new Date(o.orderDate).getTime();
                        const diffDays = Math.abs(eDate - poDate) / (1000 * 3600 * 24);

                        return diffDays < 10;
                    });

                    if (match) {
                        matchedExpenseIds.add(match.id);
                    }
                });
            });

            // 2. Process Expenses (Exclude matched)
            expensesInRange.forEach(e => {
                if (['Đầu tư', 'Vật tư', 'Sửa chữa', 'Thiết bị', 'Mua sắm'].includes(e.category)) {
                    if (matchedExpenseIds.has(e.id)) return; // Skip if it duplicates a PO

                    totalInvestment += e.amount;
                    investmentBreakdown[e.category] = (investmentBreakdown[e.category] || 0) + e.amount;
                }
            });
        }

        const investmentData = Object.entries(investmentBreakdown).map(([name, value]) => ({ name, value }));


        // --- 5. INVENTORY GROUP (Detailed) ---
        let totalInventoryItems = 0; // Total physical count
        let totalInventorySKUs = 0; // Total unique products
        let totalAssetValue = 0; // Total value of equipment/assets from POs
        const statusCounts: Record<string, number> = { 'Sẵn sàng': 0, 'Đang thuê': 0, 'Bảo trì': 0, 'Loại bỏ': 0, 'Chờ lấy': 0 };
        const categoryCountsInventory: Record<string, number> = {}; // Count by main category
        const inventoryDetailedList: { id: string, name: string, category: string, subCategory: string, totalQty: number, sizeBreakdown: string }[] = [];

        // Calculate total asset value from all equipment/investment POs
        purchaseOrders.forEach(po => {
            if (po.status !== 'Đã hủy') {
                po.items.forEach(item => {
                    if (item.category === 'Thiết bị' || item.category === 'Đạo cụ') {
                        totalAssetValue += (item.unitPrice * item.quantity);
                    }
                });
            }
        });

        inventoryItems.forEach(item => {
            let totalItemQty = 0;
            const sizeCounts: Record<string, number> = {};

            item.variants.forEach(v => {
                statusCounts[v.status] = (statusCounts[v.status] || 0) + 1;
                // Only count towards total quantity if not discarded
                if (v.status !== 'Loại bỏ') {
                    totalInventoryItems++;
                    totalItemQty++;
                    const size = v.size || 'FreeSize';
                    sizeCounts[size] = (sizeCounts[size] || 0) + 1;
                }
            });

            // Only add to detailed list if there are active items
            if (totalItemQty > 0) {
                totalInventorySKUs++;

                // Count by main category
                categoryCountsInventory[item.category] = (categoryCountsInventory[item.category] || 0) + totalItemQty;

                const sizeStr = Object.entries(sizeCounts)
                    .sort((a, b) => a[0].localeCompare(b[0]))
                    .map(([size, count]) => `${count} Size ${size}`) // Format: "2 Size S, 1 Size M"
                    .join(', ');

                inventoryDetailedList.push({
                    id: item.id,
                    name: item.name,
                    category: item.category,
                    subCategory: item.subCategory || item.category, // Use subcategory if available for better grouping
                    totalQty: totalItemQty,
                    sizeBreakdown: sizeStr
                });
            }
        });

        const inventoryStatusData = (Object.entries(statusCounts) as [string, number][]).map(([name, value]) => ({ name, value }));
        const inventoryCategoryData = (Object.entries(categoryCountsInventory) as [string, number][])
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value);

        // Group detailed list by category
        const groupedInventoryList: Record<string, typeof inventoryDetailedList> = {};
        inventoryDetailedList.forEach(item => {
            if (!groupedInventoryList[item.category]) {
                groupedInventoryList[item.category] = [];
            }
            groupedInventoryList[item.category].push(item);
        });

        // Sort each group by name
        Object.values(groupedInventoryList).forEach(group => {
            group.sort((a, b) => a.name.localeCompare(b.name));
        });

        // --- 5B. PURCHASE DETAILS BY CATEGORY ---
        interface PurchaseDetail {
            id: string;
            name: string;
            orderDate: string;
            receiptDate: string | null;
            unitPrice: number;
            quantity: number;
            totalPrice: number;
            supplier: string;
            subCategory?: string;
            poId: string;
        }

        const purchasesByCategory: Record<string, PurchaseDetail[]> = {
            'Trang phục': [],
            'Thiết bị': [],
            'Phụ kiện': [],
            'Đạo cụ': [],
            'Vật tư': [],
            'Khác': []
        };
        const categoryTotals: Record<string, number> = {
            'Trang phục': 0,
            'Thiết bị': 0,
            'Phụ kiện': 0,
            'Đạo cụ': 0,
            'Vật tư': 0,
            'Khác': 0
        };

        // Find supplier name helper
        const getSupplierName = (supplierId: string) => {
            const supplier = suppliers.find(s => s.id === supplierId);
            return supplier?.name || 'Không rõ';
        };

        purchaseOrders.forEach(po => {
            if (po.status === 'Đã hủy') return;

            po.items.forEach(item => {
                const category = item.category || 'Khác';
                const categoryKey = Object.keys(purchasesByCategory).includes(category) ? category : 'Khác';

                // FIX: Handle "Pair" items logic similar to calculatePOValue in financialUtils
                const hasGender = item.variants?.some((v: any) => v.gender);
                let totalQty = item.variants?.reduce((sum, v) => sum + v.quantity, 0) || item.quantity || 1;

                // If it's a pair (has gender variants), the Unit Price is for the PAIR, but variants count individual pieces.
                // So Total Qty for Price Calculation should be halved.
                if (hasGender) {
                    totalQty = totalQty / 2;
                }

                const unitPrice = item.price || 0;
                const totalPrice = unitPrice * totalQty;

                const detail: PurchaseDetail = {
                    id: item.id,
                    name: item.name,
                    orderDate: po.orderDate,
                    receiptDate: po.receiptDate || null,
                    unitPrice,
                    quantity: totalQty,
                    totalPrice,
                    supplier: getSupplierName(po.supplierId),
                    subCategory: item.subCategory,
                    poId: po.id
                };

                purchasesByCategory[categoryKey].push(detail);
                categoryTotals[categoryKey] += totalPrice;
            });
        });

        // Sort each category by order date (newest first)
        Object.values(purchasesByCategory).forEach(list => {
            list.sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());
        });


        // --- 6. FINANCIAL GROUP (HIDE FOR LEADERS) ---
        let actualRevenue = 0;
        let expectedRevenue = 0;
        let revenueByPackageData: { name: string, value: number }[] = [];
        let expenseBreakdownData: { name: string, value: number }[] = [];
        let totalExpenses = 0;
        let upsellStats = {
            printUpgrades: 0, extraEditing: 0, extraRentals: 0, extraServices: 0,
            extraMakeup: 0, extraPhotography: 0, otherAdjustments: 0, compensation: 0, total: 0
        };

        if (isDirector) {
            actualRevenue = contracts.flatMap(c => c.paymentHistory)
                .filter(p => {
                    const d = new Date(p.date);
                    return d >= startDate && d <= endDate;
                })
                .reduce((sum, p) => sum + p.amount, 0);

            expectedRevenue = contracts.flatMap(c => c.paymentSchedule)
                .filter(p => {
                    if (!p.date) return false;
                    const d = new Date(p.date);
                    return d >= startDate && d <= endDate;
                })
                .reduce((sum, p) => sum + p.amount, 0);

            const revenueByPackage = contractsCreatedInRange.reduce((acc, contract) => {
                const mainPackage = contract.items.find(i => i.type === 'Gói Combo');
                const category = mainPackage ? (mainPackage.item as ComboPackage).category : 'Dịch vụ lẻ';
                acc[category] = (acc[category] || 0) + contract.finalAmount;
                return acc;
            }, {} as Record<string, number>);
            revenueByPackageData = (Object.entries(revenueByPackage) as [string, number][]).map(([name, value]) => ({ name, value }));

            const totalSalaryCost = actualRecords.filter(r => {
                const d = new Date(r.date);
                return d >= startDate && d <= endDate;
            }).reduce((sum, r) => sum + r.amount, 0);

            const totalOtherExpenses = expensesInRange.filter(e => e.category !== 'Lương').reduce((sum, e) => sum + e.amount, 0);
            totalExpenses = totalSalaryCost + totalOtherExpenses;

            const expenseBreakdown = expensesInRange.reduce((acc, e) => {
                acc[e.category] = (acc[e.category] || 0) + e.amount;
                return acc;
            }, {} as Record<string, number>);
            if (totalSalaryCost > 0 && !expenseBreakdown['Lương']) {
                expenseBreakdown['Lương'] = totalSalaryCost;
            } else if (totalSalaryCost > 0) {
                expenseBreakdown['Lương'] += totalSalaryCost;
            }
            expenseBreakdownData = (Object.entries(expenseBreakdown) as [string, number][]).map(([name, value]) => ({ name, value }));

            // Upsell Analysis
            contractsCreatedInRange.forEach(contract => {
                const compAmount = contract.paymentHistory.reduce((sum, payment) => {
                    const notesLower = (payment.notes || '').toLowerCase();
                    if (notesLower.includes('bồi thường') || notesLower.includes('đền bù') || notesLower.includes('phạt') || notesLower.includes('mất') || notesLower.includes('hỏng') || notesLower.includes('trả đồ')) {
                        return sum + payment.amount;
                    }
                    return sum;
                }, 0);
                upsellStats.compensation += compAmount;

                contract.items.forEach(item => {
                    if (item.type === 'Gói Combo') {
                        const pkg = item.item as ComboPackage;

                        if (item.productHandoverInfo) {
                            const handover = item.productHandoverInfo;
                            handover.printedProductInfo.addedProducts.forEach(p => {
                                upsellStats.printUpgrades += p.price;
                            });
                            const extraPhotosCount = handover.editedPhotoInfo?.extraEditedCount;
                            if (extraPhotosCount && extraPhotosCount > 0) {
                                const pricePerPhoto = extraPhotoPrices[pkg.category] || DEFAULT_EXTRA_PHOTO_PRICE;
                                upsellStats.extraEditing += (extraPhotosCount * pricePerPhoto);
                            }
                        }

                        if (item.studioWeddingDetails) {
                            ['engagementDay', 'weddingDay'].forEach(dayKeyStr => {
                                const dayKey = dayKeyStr as 'engagementDay' | 'weddingDay';
                                const day = item.studioWeddingDetails![dayKey];
                                if (!day) return;

                                day.costumes.extraRentals?.forEach(rental => {
                                    const price = (rental.rentalPrice || 0) * rental.quantity;
                                    let discount = 0;
                                    if (rental.discountType === 'percent') discount = price * (rental.discountValue || 0) / 100;
                                    else discount = rental.discountValue || 0;
                                    upsellStats.extraRentals += (price - discount);
                                });

                                day.makeup.extraServices?.forEach(extra => {
                                    const serviceInfo = initialSingleServices.find(s => s.id === extra.serviceId);
                                    if (serviceInfo) {
                                        if (serviceInfo.category === 'Makeup') {
                                            upsellStats.extraMakeup += (serviceInfo.price * (extra.quantity || 1));
                                        } else if (serviceInfo.category === 'Chụp ảnh') {
                                            upsellStats.extraPhotography += (serviceInfo.price * (extra.quantity || 1));
                                        } else {
                                            upsellStats.extraServices += (serviceInfo.price * (extra.quantity || 1));
                                        }
                                    }
                                });

                                const maxDist = (pkg.eventDays as any)?.[dayKey]?.makeupLocation === 'Tại nhà' ? ((pkg.eventDays as any)?.[dayKey].maxTravelDistance || 0) : 0;
                                const makeupKm = (day.makeup.locationType?.startsWith('home') || day.makeup.locationType === 'other') ? (day.makeup.travelDistanceKm || 0) : 0;
                                if (makeupKm > maxDist) {
                                    upsellStats.extraMakeup += (makeupKm - maxDist) * 20000;
                                }

                                if (day.photography.useService) {
                                    const isPhotoInPkg = (pkg.eventDays as any)?.[dayKey]?.photography;
                                    if (!isPhotoInPkg) {
                                        upsellStats.extraPhotography += (dayKey === 'engagementDay' ? 1600000 : 1900000);
                                    }

                                    if ((day.photography.locationType === 'groom_to_bride' || day.photography.locationType === 'bride_to_groom') && (day.photography.travelDistanceKm || 0) > 40) {
                                        upsellStats.extraPhotography += 300000;
                                    }
                                }
                            });
                        }
                    }

                    if (item.priceAdjustments) {
                        item.priceAdjustments.forEach(adj => {
                            if (adj.amount > 0) upsellStats.otherAdjustments += adj.amount;
                        });
                    }
                });
            });
            upsellStats.total = upsellStats.printUpgrades + upsellStats.extraEditing + upsellStats.extraRentals + upsellStats.extraServices + upsellStats.extraMakeup + upsellStats.extraPhotography + upsellStats.otherAdjustments + upsellStats.compensation;
        }

        return {
            contracts: {
                totalSigned,
                cancellationRate,
                debtCount,
                totalDebtAmount, // Zero if not director
                byCategory: contractsByCategoryData,
                bySource: contractsBySourceData,
                // Package Statistics
                packageStats: {
                    topByRevenue: topPackagesByRevenue,
                    topByUsage: topPackagesByUsage,
                    byCategory: packagesByCategory
                }
            },
            work: {
                studioShootsCount,
                engagementDaysCount,
                weddingDaysCount,
                makeupSchedulesCount,
                pickupSchedulesCount,
                staffLeaveData
            },
            printing: {
                totalItems: printStats.totalItems,
                charts: printCharts
            },
            investment: {
                totalInvestment, // Zero if not director
                breakdown: investmentData
            },
            inventory: {
                totalItems: totalInventoryItems, // Actual Quantity
                totalSKUs: totalInventorySKUs, // Number of unique products
                totalAssetValue, // Total value of equipment investments
                statusData: inventoryStatusData,
                categoryData: inventoryCategoryData, // Count by category
                detailedList: inventoryDetailedList,
                groupedList: groupedInventoryList, // Grouped by category
                purchasesByCategory, // Purchase history for each category
                categoryTotals // Total spent per category
            },
            financial: {
                actualRevenue, // Zero if not director
                expectedRevenue, // Zero if not director
                totalExpenses, // Zero if not director
                revenueByPackageData, // Empty if not director
                expenseBreakdownData, // Empty if not director
                upsellStats
            }
        };
    }, [startDate, endDate, contracts, expenses, actualRecords, staffList, leaveRequests, adHocEvents, conceptShoots, allEvents, inventoryItems, purchaseOrders, suppliers, user]);
};
