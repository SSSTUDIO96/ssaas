
import { useMemo } from 'react';
import { useContracts, usePersonnel, useSettings } from '../../../contexts/AppContext';
import { useSalaryData } from '../../personnel/useSalaryData';
import { initialSalaryRules } from '../../../data/salaryRules';
import { ComboPackage, SingleService, SelectedContractItem } from '../../../types';
import { initialPrintProducts } from '../../../data/pricing/printProducts';
import { generateContractRevenueBreakdown } from '../../../utils/financialUtils';
import { ContractProfitabilityData, SalaryComparisonItem } from '../useFinancialData';

export const useContractProfitability = () => {
    const { contracts, expenses } = useContracts();
    const { staffList } = usePersonnel();
    const { actualRecords } = useSalaryData();
    const { surchargeRates } = useSettings();

    const rules = initialSalaryRules;

    return useMemo(() => {
        const data: ContractProfitabilityData[] = contracts.map(contract => {
            // 1. REVENUE
            const revenueBreakdown = generateContractRevenueBreakdown(contract);
            const totalRevenue = revenueBreakdown.reduce((sum, item) => sum + item.amount, 0);

            // Calculate split revenue
            let comboRevenue = 0;
            let incurredRevenue = 0;

            revenueBreakdown.forEach(item => {
                if (item.type === 'combo') {
                    comboRevenue += item.amount;
                } else if (item.type === 'extra' || item.type === 'compensation_in') {
                    incurredRevenue += item.amount;
                }
                // Note: Discounts (type === 'discount') are negative and naturally reduce totalRevenue,
                // but here we are interested in positive components for specific columns.
            });

            const contractActualSalary = actualRecords.filter(r => r.contractId === contract.id);

            // Get Product Handover Status for Progress Tracking
            const mainItem = contract.items.find(i => i.type === 'Gói Combo') as SelectedContractItem;
            const productStatus = mainItem?.productHandoverInfo?.productHandoverStatus || 'Mới tạo';

            // 2. SALARY COSTS (Estimated vs Actual)
            const comparisonMap: Record<string, SalaryComparisonItem> = {
                'Sale': { role: 'Sale', estimated: 0, actual: 0, details: [] },
                'Lễ Tân': { role: 'Lễ Tân', estimated: 0, actual: 0, details: [] },
                'Photo': { role: 'Photo', estimated: 0, actual: 0, details: [] },
                'Makeup': { role: 'Makeup', estimated: 0, actual: 0, details: [] },
                'Hậu kỳ': { role: 'Hậu kỳ', estimated: 0, actual: 0, details: [] },
            };

            contract.items.forEach(item => {
                if (item.type === 'Gói Combo') {
                    const pkg = item.item as ComboPackage;
                    const cat = pkg.category;

                    // Sale & Reception Rules - UPDATED with flexible bases
                    const processRule = (rule: any, role: string) => {
                        if (rule.type === 'percent') {
                            const pRules = rule.percentRules && rule.percentRules.length > 0
                                ? rule.percentRules
                                : [{ percent: rule.value ?? (rule as any).rate ?? 0, base: 'package_price' }];

                            pRules.forEach((pr: any) => {
                                // 'total_contract' uses the full contract revenue, 'package_price' uses this item's price
                                // Note: If multiple packages exist, 'total_contract' might be counted multiple times. 
                                // Assuming usually 1 main package or intentional.
                                const baseVal = pr.base === 'total_contract' ? totalRevenue : pkg.salePrice;
                                comparisonMap[role].estimated += (baseVal * pr.percent) / 100;
                            });
                        } else {
                            comparisonMap[role].estimated += (rule.value ?? 0);
                        }
                    };

                    const saleRule = rules.sale.find(r => r.category === cat);
                    if (saleRule) processRule(saleRule, 'Sale');

                    const recRule = rules.reception.find(r => r.category === cat);
                    if (recRule) processRule(recRule, 'Lễ Tân');

                    // Upsell Reception
                    if (item.studioWeddingDetails) {
                        const upsellRate = rules.upsell?.extraRental?.reception || 8;
                        const processDay = (day: any) => {
                            day.costumes.extraRentals?.forEach((r: any) => {
                                const price = (r.rentalPrice || 0) * r.quantity;
                                const discount = r.discountType === 'percent' ? (price * r.discountValue / 100) : (r.discountValue || 0);
                                comparisonMap['Lễ Tân'].estimated += (Math.max(0, price - discount) * upsellRate / 100);
                            });
                        };
                        processDay(item.studioWeddingDetails.engagementDay);
                        processDay(item.studioWeddingDetails.weddingDay);
                    }

                    // Photo & Makeup Rules (Simplified)
                    const photoRule = rules.photo[cat];
                    if (photoRule) {
                        const concepts = item.shootDayInfo?.concepts.length || pkg.shootInfo.concepts || 1;
                        comparisonMap['Photo'].estimated += concepts * photoRule.perConcept;

                        // Edit Cost
                        const totalPhotos = (pkg.productInfo.editedPhotos || 0) + (item.productHandoverInfo?.editedPhotoInfo.extraEditedCount || 0);
                        let perPhotoRate = typeof photoRule.perPhoto === 'number' ? photoRule.perPhoto : photoRule.perPhoto.baseRate;
                        comparisonMap['Hậu kỳ'].estimated += totalPhotos * perPhotoRate;
                    }

                    const mkRule = rules.makeup[cat];
                    if (mkRule) {
                        let mkCost = mkRule.studio.firstConcept; // simplified base
                        comparisonMap['Makeup'].estimated += mkCost;
                    }
                }
            });

            // Fill Actuals
            contractActualSalary.forEach(rec => {
                let role = rec.role;
                if (!['Sale', 'Lễ Tân', 'Photo', 'Makeup', 'Hậu kỳ'].includes(role)) {
                    if (rec.description.toLowerCase().includes('edit')) role = 'Hậu kỳ';
                    else if (rec.description.toLowerCase().includes('chụp')) role = 'Photo';
                    else return;
                }
                if (!comparisonMap[role]) comparisonMap[role] = { role, estimated: 0, actual: 0, details: [] };
                comparisonMap[role].actual += rec.amount;
                comparisonMap[role].details.push({ item: rec.description, estimated: 0, actual: rec.amount });
            });

            const totalSalaryEstimated = Object.values(comparisonMap).reduce((sum, item) => sum + item.estimated, 0);
            const totalSalaryActual = Object.values(comparisonMap).reduce((sum, item) => sum + item.actual, 0);
            const salaryComparison = Object.values(comparisonMap).filter(item => item.estimated > 0 || item.actual > 0);

            // 3. PRINT COST
            let printCost = 0;
            const printBreakdown: { name: string; quantity: number; totalCost: number }[] = [];
            const directPrintExpenses = expenses.filter(e => e.contractId === contract.id && e.category === 'In ấn');

            if (directPrintExpenses.length > 0) {
                // Case A: Has actual expenses -> Use them
                printCost = directPrintExpenses.reduce((sum, e) => sum + e.totalAmount, 0);
                directPrintExpenses.forEach(e => printBreakdown.push({ name: e.description, quantity: 1, totalCost: e.totalAmount }));
            } else {
                // Case B: No expenses yet -> Estimate from package items
                contract.items.forEach(item => {
                    if (item.type === 'Gói Combo') {
                        const handover = item.productHandoverInfo;
                        // Use handover info if available, otherwise fallback to package definition
                        const included = handover?.printedProductInfo?.includedProducts || (item.item as ComboPackage).productInfo.includedPrints || [];

                        included.forEach(p => {
                            const details = initialPrintProducts.find(ip => ip.id === p.productId);
                            if (details) {
                                const cost = details.costPrice * p.quantity;
                                printCost += cost;
                                // Added to breakdown
                                printBreakdown.push({ name: p.name, quantity: p.quantity, totalCost: cost });
                            }
                        });

                        handover?.printedProductInfo?.addedProducts.forEach(p => {
                            const details = initialPrintProducts.find(ip => ip.id === p.productId);
                            if (details) {
                                const cost = details.costPrice * p.quantity;
                                printCost += cost;
                                // Added to breakdown
                                printBreakdown.push({ name: p.name, quantity: p.quantity, totalCost: cost });
                            }
                        });
                    }
                });
            }

            // 4. OTHER EXPENSES
            const otherExpenses = expenses.filter(e => e.contractId === contract.id && e.category !== 'Lương' && e.category !== 'In ấn');
            let compensationCost = 0;
            let otherExpenseCost = 0;
            const otherExpenseBreakdown: { description: string; amount: number; type: 'expense' | 'compensation_out' }[] = [];

            otherExpenses.forEach(e => {
                if (e.description.toLowerCase().includes('hoàn tiền') || e.description.toLowerCase().includes('bồi thường')) {
                    compensationCost += e.totalAmount;
                    otherExpenseBreakdown.push({ description: e.description, amount: e.totalAmount, type: 'compensation_out' });
                } else {
                    otherExpenseCost += e.totalAmount;
                    otherExpenseBreakdown.push({ description: e.description, amount: e.totalAmount, type: 'expense' });
                }
            });

            // 5. PROFIT
            const totalCost = totalSalaryActual + printCost + otherExpenseCost + compensationCost;
            const profit = totalRevenue - totalCost;
            const profitMargin = totalRevenue > 0 ? (profit / totalRevenue) * 100 : 0;

            return {
                contractId: contract.id,
                customerName: contract.customerInfo.name,
                completionDate: contract.feedback?.date || contract.creationDate,
                status: contract.status,
                productStatus,
                revenue: totalRevenue,
                comboRevenue, // New
                incurredRevenue, // New
                revenueBreakdown,
                totalSalaryEstimated,
                totalSalaryActual,
                salaryComparison,
                printCost,
                printBreakdown,
                otherExpenseCost,
                compensationCost,
                otherExpenseBreakdown,
                profit,
                profitMargin
            };
        });

        return data.sort((a, b) => new Date(b.completionDate).getTime() - new Date(a.completionDate).getTime());
    }, [contracts, expenses, actualRecords, staffList, surchargeRates]);
};
