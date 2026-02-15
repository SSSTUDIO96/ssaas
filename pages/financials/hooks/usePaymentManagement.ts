
import { useMemo } from 'react';
import { useContracts, usePersonnel, useInventory } from '../../../contexts/AppContext';
import { useSalaryData } from '../../personnel/useSalaryData';
import { SalaryDetailForPayment, PayablePrintDetails, EstimatedPrintDetails } from './useFinancialData';
import { initialPrintProducts } from '../../../data/pricing/printProducts';
import { ComboPackage } from '../../../types';
import { calculateMonthlyStaffSalary } from '../../../utils/financialUtils';
import { useScheduleData } from '../../schedule/useScheduleData'; 

interface UsePaymentManagementProps {
    selectedDate: Date;
}

export const usePaymentManagement = ({ selectedDate }: UsePaymentManagementProps) => {
    // Lấy đầy đủ dữ liệu nguồn như bên Nhân sự
    const { contracts, printPayments, monthlyAdjustments, lateEarlyRequests, otRequests, leaveRequests, expenses } = useContracts(); 
    const { staffList, salaryRules } = usePersonnel(); 
    const { actualRecords } = useSalaryData();
    const { allEvents } = useScheduleData(); 

    // --- SỬA ĐỔI: Bỏ filter loại trừ 999/998 để hiện lương cho Hợp đồng Demo ---
    const activeStaffList = staffList;

    // --- LOGIC QUAN TRỌNG: Lương phải trả là lương của THÁNG TRƯỚC so với tháng đang chọn ---
    // Ví dụ: Đang xem tài chính Tháng 1 -> Cần trả lương Tháng 12
    const targetMonthDate = new Date(selectedDate);
    targetMonthDate.setMonth(targetMonthDate.getMonth() - 1);
    
    const targetMonthKey = `${targetMonthDate.getFullYear()}-${String(targetMonthDate.getMonth() + 1).padStart(2, '0')}`;

    return useMemo(() => {
        // 1. SALARY PAYABLE (Tính toán dựa trên dữ liệu tháng trước)
        const salaryDetailsForPayment: SalaryDetailForPayment[] = activeStaffList.map(staff => {
             // SỬ DỤNG HÀM TÍNH TOÁN CHUNG (Shared Logic) cho tháng mục tiêu (tháng trước)
             const payroll = calculateMonthlyStaffSalary(
                 staff, 
                 targetMonthKey, 
                 actualRecords, 
                 monthlyAdjustments,
                 allEvents, 
                 lateEarlyRequests,
                 otRequests,  
                 leaveRequests, 
                 contracts, 
                 staffList,
                 salaryRules 
            );

             // Tính toán Adjustment Total = (Thưởng + OT) - (Phạt + Giảm trừ nghỉ)
             const totalAdjustments = payroll.adjustmentsTotal - payroll.deductions - payroll.leaveDeduction;

             return {
                 staffId: staff.id,
                 staffName: staff.name,
                 baseSalary: payroll.baseSalary,
                 allowance: payroll.allowance,
                 productSalaryTotal: payroll.productSalaryTotal,
                 adjustmentTotal: totalAdjustments,
                 records: payroll.productRecords,
                 totalSalary: payroll.totalSalary
             };
        });
        
        // Tính tổng lương phải trả (Total Obligation) của tháng trước
        const totalSalaryObligation = salaryDetailsForPayment.reduce((sum, s) => sum + (s as any).totalSalary, 0);

        // Tính số đã trả (Paid Amount) cho lương tháng trước
        // Tìm các khoản chi có sourceId chứa key tháng trước (VD: salary-1-2025-12)
        const salaryExpenses = expenses.filter(e => 
            e.category === 'Lương' && 
            (e.sourceId?.includes(targetMonthKey) || e.description.includes(targetMonthKey))
        );
        const totalSalaryPaid = salaryExpenses.reduce((sum, e) => sum + (e.paidAmount || e.amount), 0);

        // Số còn phải trả hiển thị trên Dashboard (Tổng nghĩa vụ - Tổng đã chi)
        const salaryPayableThisMonth = Math.max(0, totalSalaryObligation - totalSalaryPaid); 

        // 2. PRINT COSTS (UNIFIED LOGIC) - Giữ nguyên logic in ấn (Tính theo hiện tại vì công nợ in ấn tính dồn)
        const payablePrintDetails: PayablePrintDetails[] = [];
        const estimatedPrintDetails: EstimatedPrintDetails[] = [];
        let totalPrintCostPayable = 0;
        let estimatedPrintCostThisMonth = 0;

        const sentToPrintStatuses = [
            'Đã nhận kiểm tra ok', 
            'Bàn giao khách hàng ok',
            'Sửa OK Chờ gửi in',
            'Đã gửi xưởng in'
        ];

        contracts.forEach(contract => {
             if (contract.status !== 'Đã hủy') {
                 const mainItem = contract.items.find(i => i.type === 'Gói Combo');
                 if (mainItem) {
                     const pkg = mainItem.item as ComboPackage;
                     const handover = mainItem.productHandoverInfo;
                     const status = handover?.productHandoverStatus || 'Mới tạo';

                     // Calculate cost
                     let cost = 0;
                     const items: any[] = [];
                     
                     // Included
                     pkg.productInfo.includedPrints.forEach(p => {
                         const details = initialPrintProducts.find(ip => ip.id === p.productId);
                         if(details) {
                             const itemCost = details.costPrice * p.quantity;
                             cost += itemCost;
                             items.push({ name: p.name, quantity: p.quantity, totalCost: itemCost, group: details.group });
                         }
                     });
                     
                     // Added
                     handover?.printedProductInfo.addedProducts.forEach(p => {
                         const details = initialPrintProducts.find(ip => ip.id === p.productId);
                         if(details) {
                             const itemCost = details.costPrice * p.quantity;
                             cost += itemCost;
                             items.push({ name: p.name, quantity: p.quantity, totalCost: itemCost, group: details.group });
                         }
                     });

                     if (cost > 0) {
                         // Check payment history for this contract
                         const paidAmount = printPayments
                            .filter(p => p.paidForContractIds.includes(contract.id))
                            .reduce((sum, p) => sum + p.amount, 0); 
                        
                         // Only consider PAYABLE if in the Approved/Delivered statuses OR Contract Complete
                         const isPayable = sentToPrintStatuses.includes(status) || contract.status === 'Hoàn thành';
                         const remaining = Math.max(0, cost - paidAmount); 

                         if (isPayable) {
                             totalPrintCostPayable += remaining; // Only count debt
                             if (remaining > 0) {
                                 payablePrintDetails.push({
                                     contractId: contract.id,
                                     customerName: contract.customerInfo.name,
                                     sentToPrintDate: handover?.printedProductInfo.returnDate,
                                     printItems: items,
                                     remainingAmount: remaining,
                                     status: status 
                                 });
                             }
                         } else {
                             estimatedPrintCostThisMonth += cost;
                         }

                         // Add to Unified List
                         estimatedPrintDetails.push({
                             contractId: contract.id,
                             customerName: contract.customerInfo.name,
                             phone: contract.customerInfo.phone,
                             estimatedPrintDate: handover?.printedProductInfo.returnDate || contract.creationDate,
                             status: status,
                             printItems: items,
                             totalAmount: cost,
                             paidAmount: paidAmount, 
                             debtAmount: remaining
                         });
                     }
                 }
             }
        });

        // Sort Estimated List by Date (Newest first)
        estimatedPrintDetails.sort((a, b) => new Date(b.estimatedPrintDate).getTime() - new Date(a.estimatedPrintDate).getTime());

        return {
            salaryPayableThisMonth,
            salaryDetailsForPayment,
            totalPrintCostPayable,
            payablePrintDetails,
            estimatedPrintCostThisMonth,
            estimatedPrintDetails
        };
    }, [activeStaffList, actualRecords, contracts, targetMonthKey, printPayments, monthlyAdjustments, allEvents, lateEarlyRequests, otRequests, leaveRequests, salaryRules, expenses]);
};
