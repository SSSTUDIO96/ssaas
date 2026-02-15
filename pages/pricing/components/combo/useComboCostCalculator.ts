
import { useMemo } from 'react';
import { ComboPackage, PhotoSalaryRule, ConceptSelection } from '../../../../types';
import { initialSalaryRules } from '../../../../data/salaryRules';
import { initialSingleServices } from '../../../../data/pricing/singleServices';
import { calculateProductCostDetails } from '../../../../utils/financialUtils';
import { useSettings } from '../../../../contexts/AppContext';

export const useComboCostCalculator = (formData: ComboPackage | null) => {
    // Get current settings (Note: This hook is for estimating costs in the pricing page, so it always uses latest settings)
    const { surchargeRates, salaryRules } = useSettings();

    return useMemo(() => {
        if (!formData) return null;

        const rules = salaryRules;
        const category = formData.category;

        // --- UPDATED: Filter out free concepts from count ---
        const concepts = (formData.shootInfo as any).concepts as ConceptSelection[] | undefined;
        let conceptsForSalaryCalc = 0;

        if (concepts && concepts.length > 0) {
            conceptsForSalaryCalc = concepts.filter(c => !c.isFree).length;
        } else {
            // Fallback to numeric value if concepts array not yet populated or Kỷ yếu
            conceptsForSalaryCalc = formData.shootInfo.concepts ?? (category === 'Kỷ yếu' ? 1 : 0);
        }

        // 1. Product Cost - NOW USES CENTRALIZED FUNCTION
        const productCostDetails = calculateProductCostDetails([{
            id: 'temp',
            type: 'Gói Combo',
            item: formData,
            quantity: 1,
            discountType: 'amount',
            discountValue: 0,
            priceAdjustments: [],
            productHandoverInfo: {
                editedPhotoInfo: {},
                printedProductInfo: {
                    includedProducts: formData.productInfo.includedPrints,
                    addedProducts: []
                }
            }
        }]);
        const totalProductCost = productCostDetails.reduce((acc, item) => acc + item.totalCost, 0);

        // 2. Salaries
        const salaryDetails = {
            sale: { components: [] as any[], total: 0 },
            reception: { components: [] as any[], total: 0 },
            makeup: { components: [] as any[], total: 0 },
            photo: { components: [] as any[], total: 0 },
        };

        // Sale Salary - UPDATED: Support percentRules
        if (formData.involvedTeams.includes('Sale')) {
            const saleRule = salaryRules.sale.find(r => r.category === category);
            if (saleRule) {
                const isPercent = saleRule.type === 'percent';
                if (isPercent) {
                    const rules = saleRule.percentRules && saleRule.percentRules.length > 0
                        ? saleRule.percentRules
                        : [{ percent: saleRule.value ?? 0, base: 'package_price' as const }];

                    let totalVal = 0;
                    const parts: string[] = [];

                    rules.forEach(r => {
                        let baseAmount = formData.salePrice;
                        let baseName = 'Gói';

                        if (r.base === 'total_contract') baseName = 'Tổng HĐ';
                        else if (r.base === 'net_revenue') baseName = 'Thực thu';
                        else if (r.base === 'incurred_costume') { baseName = 'Phát sinh Trang phục'; baseAmount = 0; }
                        else if (r.base === 'incurred_print') { baseName = 'Phát sinh Ảnh in'; baseAmount = 0; }

                        const amt = (baseAmount * r.percent) / 100;
                        totalVal += amt;
                        parts.push(`${r.percent}% ${baseName}`);
                    });

                    salaryDetails.sale.total = totalVal;
                    salaryDetails.sale.components.push({
                        description: `Lương Sale (${parts.join(' + ')})`,
                        calculation: `Dựa trên giá gói ${(formData.salePrice || 0).toLocaleString('vi-VN')}`,
                        amount: totalVal
                    });
                } else {
                    const salary = formData.fixedTeamSalaries?.['Sale'] ?? saleRule.value ?? 0;
                    salaryDetails.sale.total = salary;
                    salaryDetails.sale.components.push({
                        description: `Lương Sale (Cố định)`,
                        calculation: (salary || 0).toLocaleString('vi-VN'),
                        amount: salary
                    });
                }
            }
        }

        // Reception Salary - UPDATED: Support percentRules
        if (formData.involvedTeams.includes('Lễ Tân')) {
            const receptionRule = salaryRules.reception.find(r => r.category === category);
            if (receptionRule) {
                const isPercent = receptionRule.type === 'percent';
                if (isPercent) {
                    const rules = receptionRule.percentRules && receptionRule.percentRules.length > 0
                        ? receptionRule.percentRules
                        : [{ percent: receptionRule.value ?? 0, base: 'package_price' as const }];

                    let totalVal = 0;
                    const parts: string[] = [];

                    rules.forEach(r => {
                        let baseAmount = formData.salePrice;
                        let baseName = 'Gói';

                        if (r.base === 'total_contract') baseName = 'Tổng HĐ';
                        else if (r.base === 'net_revenue') baseName = 'Thực thu';
                        else if (r.base === 'incurred_costume') { baseName = 'Phát sinh Trang phục'; baseAmount = 0; }
                        else if (r.base === 'incurred_print') { baseName = 'Phát sinh Ảnh in'; baseAmount = 0; }

                        const amt = (baseAmount * r.percent) / 100;
                        totalVal += amt;
                        parts.push(`${r.percent}% ${baseName}`);
                    });

                    salaryDetails.reception.total = totalVal;
                    salaryDetails.reception.components.push({
                        description: `Lương Lễ Tân (${parts.join(' + ')})`,
                        calculation: `Dựa trên giá gói ${(formData.salePrice || 0).toLocaleString('vi-VN')}`,
                        amount: totalVal
                    });
                } else {
                    const salary = formData.fixedTeamSalaries?.['Lễ Tân'] ?? receptionRule.value ?? 0;
                    salaryDetails.reception.total = salary;
                    salaryDetails.reception.components.push({
                        description: `Lương Lễ Tân (Cố định)`,
                        calculation: (salary || 0).toLocaleString('vi-VN'),
                        amount: salary
                    });
                }
            }
        }

        // Makeup Salary
        const makeupRules = rules.makeup[category];
        if (makeupRules && formData.involvedTeams.includes('Makeup')) {
            if (makeupRules.type === 'fixed') {
                const salary = formData.fixedTeamSalaries?.['Makeup'] ?? makeupRules.value ?? 0;
                salaryDetails.makeup.total = salary;
                salaryDetails.makeup.components.push({
                    description: 'Lương Makeup (Cố định)',
                    calculation: (salary || 0).toLocaleString('vi-VN'),
                    amount: salary
                });
            } else {
                // Shoot day - Calculated based on concepts
                if (conceptsForSalaryCalc > 0) {
                    let makeupMultiplier = 1;
                    let makeupMultiplierDescription = "";
                    if (category === 'Gia đình' && formData.shootInfo.maxMembers) {
                        const numberOfMakeups = Math.floor(formData.shootInfo.maxMembers / 2);
                        if (numberOfMakeups > 0) {
                            makeupMultiplier = numberOfMakeups;
                            makeupMultiplierDescription = ` cho ${numberOfMakeups} thành viên`;
                        }
                    }

                    let singlePersonSalary = makeupRules.studio?.firstConcept || 0;
                    let singlePersonCalcString = `${(makeupRules.studio?.firstConcept || 0).toLocaleString('vi-VN')}`;

                    if (conceptsForSalaryCalc > 1) {
                        const additionalSalary = (conceptsForSalaryCalc - 1) * (makeupRules.studio?.nextConcept || 0);
                        singlePersonSalary += additionalSalary;
                        singlePersonCalcString = `(${singlePersonCalcString} + (${conceptsForSalaryCalc - 1} x ${(makeupRules.studio?.nextConcept || 0).toLocaleString('vi-VN')}))`;
                    }

                    const shootDaySalary = singlePersonSalary * makeupMultiplier;
                    let finalCalcString = singlePersonCalcString;
                    if (makeupMultiplier > 1) {
                        finalCalcString = `${singlePersonCalcString} x ${makeupMultiplier}`;
                    }

                    salaryDetails.makeup.components.push({
                        description: category === 'Kỷ yếu' ? 'Makeup ngày chụp' : `Makeup ngày chụp (${conceptsForSalaryCalc} concept)${makeupMultiplierDescription}`,
                        calculation: finalCalcString,
                        amount: shootDaySalary
                    });
                    salaryDetails.makeup.total += shootDaySalary;
                }

                // Event Days (Engagement & Wedding)
                const processEventDay = (dayKey: 'engagement' | 'wedding', dayLabel: string) => {
                    const eventConfig = formData.eventDays?.[dayKey];
                    if (eventConfig && eventConfig.makeupSessions > 0) {
                        // 1. Base Makeup Salary
                        let baseSalary = eventConfig.makeupSessions * (makeupRules.eventDay?.base || 0);
                        salaryDetails.makeup.components.push({
                            description: `Makeup ${dayLabel} (CD - ${eventConfig.makeupSessions} lượt)`,
                            calculation: `${eventConfig.makeupSessions} x ${(makeupRules.eventDay?.base || 0).toLocaleString('vi-VN')}`,
                            amount: baseSalary
                        });

                        // 2. Travel Fee
                        if (eventConfig.makeupLocation === 'Tại nhà' && eventConfig.maxTravelDistance) {
                            const travelFee = surchargeRates?.makeup.travelFeePerKm || makeupRules.eventDay?.travelFeePerKm || 0;
                            const travelSalary = eventConfig.maxTravelDistance * travelFee;
                            baseSalary += travelSalary;
                            salaryDetails.makeup.components.push({
                                description: `Phí di chuyển (${dayLabel})`,
                                calculation: `${eventConfig.maxTravelDistance}km x ${(travelFee || 0).toLocaleString('vi-VN')}`,
                                amount: travelSalary
                            });
                        }
                        salaryDetails.makeup.total += baseSalary;
                    }
                };

                processEventDay('engagement', 'ngày ăn hỏi');
                processEventDay('wedding', 'ngày cưới');

                // --- EXTRA SERVICES CALCULATION (Real-time from StudioWeddingDetails if available in formData context) ---
                const contractContextDetails = (formData as any).studioWeddingDetails;
                if (contractContextDetails) {
                    ['engagementDay', 'weddingDay'].forEach(dayKey => {
                        const day = contractContextDetails[dayKey];
                        if (day && day.makeup && day.makeup.extraServices) {
                            day.makeup.extraServices.forEach((es: any) => {
                                const serviceInfo = initialSingleServices.find(s => s.id === es.serviceId);
                                if (serviceInfo && serviceInfo.employeeSalary) {
                                    const qty = es.quantity || 1;
                                    const totalExtra = serviceInfo.employeeSalary * qty;
                                    salaryDetails.makeup.components.push({
                                        description: `${serviceInfo.name} (${qty}) - ${dayKey === 'engagementDay' ? 'Ăn hỏi' : 'Cưới'}`,
                                        calculation: `${qty} x ${(serviceInfo.employeeSalary || 0).toLocaleString('vi-VN')}`,
                                        amount: totalExtra
                                    });
                                    salaryDetails.makeup.total += totalExtra;
                                }
                            });
                        }
                    });
                }
            }

            // Upsell / Percent Rules for Makeup
            if (makeupRules.percentRules && makeupRules.percentRules.length > 0) {
                makeupRules.percentRules.forEach(r => {
                    let baseAmount = formData.salePrice;
                    let baseName = 'Gói';
                    if (r.base === 'total_contract') baseName = 'Tổng HĐ';
                    else if (r.base === 'net_revenue') baseName = 'Thực thu';
                    else if (r.base === 'incurred_costume') { baseName = 'Phát sinh Trang phục'; baseAmount = 0; }
                    else if (r.base === 'incurred_print') { baseName = 'Phát sinh Ảnh in'; baseAmount = 0; }

                    const amt = (baseAmount * r.percent) / 100;
                    salaryDetails.makeup.components.push({
                        description: `Upsale/Thưởng (${r.percent}% ${baseName})`,
                        calculation: `Theo cấu hình ${baseName}`,
                        amount: amt
                    });
                    salaryDetails.makeup.total += amt;
                });
            }
        }

        // Photo & Post-production Salary
        const photoRules = rules.photo[category] as PhotoSalaryRule | undefined;
        if (photoRules && formData.involvedTeams.includes('Photo')) {
            if (photoRules.type === 'fixed') {
                const salary = formData.fixedTeamSalaries?.['Photo'] ?? photoRules.value ?? 0;
                salaryDetails.photo.total = typeof salary === 'number' ? salary : 0;
                salaryDetails.photo.components.push({
                    description: 'Lương Photo (Cố định)',
                    calculation: (typeof salary === 'number' ? salary : 0).toLocaleString('vi-VN'),
                    amount: typeof salary === 'number' ? salary : 0
                });
            } else {
                // 1. Shooting part
                if (conceptsForSalaryCalc > 0) {
                    const shootDaySalary = conceptsForSalaryCalc * (photoRules.perConcept || 0);
                    salaryDetails.photo.components.push({
                        description: category === 'Kỷ yếu' ? 'Chụp ảnh' : `Chụp ảnh: tại studio (${conceptsForSalaryCalc} concept)`,
                        calculation: category === 'Kỷ yếu' ? '' : `${conceptsForSalaryCalc} x ${(photoRules.perConcept || 0).toLocaleString('vi-VN')}`,
                        amount: shootDaySalary
                    });
                    salaryDetails.photo.total += shootDaySalary;
                }
                if (photoRules.eventDay && formData.eventDays?.engagement?.photography) {
                    const engagementSalary = photoRules.eventDay.engagement || 0;
                    salaryDetails.photo.components.push({
                        description: 'Chụp ảnh: ngày ăn hỏi',
                        calculation: ``,
                        amount: engagementSalary
                    });
                    salaryDetails.photo.total += engagementSalary;
                }
                if (photoRules.eventDay && formData.eventDays?.wedding?.photography) {
                    const weddingSalary = photoRules.eventDay.wedding || 0;
                    salaryDetails.photo.components.push({
                        description: 'Chụp ảnh: ngày cưới',
                        calculation: ``,
                        amount: weddingSalary
                    });
                    salaryDetails.photo.total += weddingSalary;
                }

                // 2. Post-production part
                let perPhotoRate = 0;
                if (typeof photoRules.perPhoto === 'number') {
                    perPhotoRate = photoRules.perPhoto;
                } else if (typeof photoRules.perPhoto === 'object') {
                    const packageIdNum = parseInt(formData.id.replace(/\D/g, ''), 10);
                    if (!isNaN(packageIdNum) && packageIdNum >= photoRules.perPhoto.tierThreshold) {
                        perPhotoRate = photoRules.perPhoto.tierRate || 0;
                    } else {
                        perPhotoRate = photoRules.perPhoto.baseRate || 0;
                    }
                }

                if (perPhotoRate > 0) {
                    const postProductionSalary = formData.productInfo.editedPhotos * perPhotoRate;
                    if (postProductionSalary > 0) {
                        salaryDetails.photo.components.push({
                            description: `Hậu kỳ (${formData.productInfo.editedPhotos} ảnh)`,
                            calculation: `${formData.productInfo.editedPhotos} x ${perPhotoRate.toLocaleString('vi-VN')}`,
                            amount: postProductionSalary
                        });
                        salaryDetails.photo.total += postProductionSalary;
                    }
                }

                // 3. Upsell / Percent Rules for Photo
                if (photoRules.percentRules && photoRules.percentRules.length > 0) {
                    photoRules.percentRules.forEach(r => {
                        let baseAmount = formData.salePrice;
                        let baseName = 'Gói';
                        if (r.base === 'total_contract') baseName = 'Tổng HĐ';
                        else if (r.base === 'net_revenue') baseName = 'Thực thu';
                        else if (r.base === 'incurred_costume') { baseName = 'Phát sinh Trang phục'; baseAmount = 0; }
                        else if (r.base === 'incurred_print') { baseName = 'Phát sinh Ảnh in'; baseAmount = 0; }

                        const amt = (baseAmount * r.percent) / 100;
                        salaryDetails.photo.components.push({
                            description: `Upsale/Thưởng (${r.percent}% ${baseName})`,
                            calculation: `Theo cấu hình ${baseName}`,
                            amount: amt
                        });
                        salaryDetails.photo.total += amt;
                    });
                }
            }
        }

        // --- NEW: Dynamic Teams Calculation ---
        formData.involvedTeams.forEach(team => {
            // Skip system teams already handled
            if (['Sale', 'Lễ Tân', 'Makeup', 'Photo'].includes(team)) return;

            const customRuleList = salaryRules.customTeams?.[team];
            if (customRuleList && Array.isArray(customRuleList)) {
                const rule = customRuleList.find(r => r.category === category);
                if (rule) {
                    const isPercent = rule.type === 'percent';
                    const salary = isPercent
                        ? (formData.salePrice * rule.value) / 100
                        : (formData.fixedTeamSalaries?.[team] ?? 0);

                    // Initialize if not present (though inferred type might be tricky, we'll cast or expand initial object)
                    if (!(salaryDetails as any)[team]) {
                        (salaryDetails as any)[team] = { components: [], total: 0 };
                    }

                    (salaryDetails as any)[team].total = salary;
                    (salaryDetails as any)[team].components.push({
                        description: `Lương ${team} (${isPercent ? `${rule.value}%` : 'Cố định'})`,
                        calculation: isPercent ? `${rule.value}% x ${formData.salePrice.toLocaleString('vi-VN')}` : `${salary.toLocaleString('vi-VN')}`,
                        amount: salary
                    });
                }
            }
        });

        const totalSalary = Object.values(salaryDetails).reduce((acc, team) => acc + team.total, 0);
        const totalCost = totalProductCost + totalSalary;
        const grossProfit = formData.salePrice - totalCost;

        return {
            productCostDetails,
            totalProductCost,
            salaryDetails,
            totalSalary,
            totalCost,
            grossProfit,
        };
    }, [formData, surchargeRates]);
};
