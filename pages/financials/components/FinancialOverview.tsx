
import React, { useState } from 'react';
import { useFinancialOverview } from '../hooks/useFinancialOverview';
import { DashboardModalType } from '../hooks/useFinancialDashboard';
import FinancialCalendar from './FinancialCalendar';
import FinancialDetailModal from './FinancialDetailModal';
import FinancialStatsGrid from './FinancialStatsGrid';
import { FinancialDetailContent } from './FinancialDetailContent';
import { FinancialCalendarEvent } from '../useFinancialData';
import TransactionHistoryModal from './TransactionHistoryModal';
import { useContracts, usePersonnel, useInventory } from '../../../contexts/AppContext';
import { CashFlowItem } from '../hooks/useCashFlow';
import BalanceAdjustmentModal from './BalanceAdjustmentModal'; // New Import

interface FinancialOverviewProps {
    currentDate: Date;
    onDateChange: (date: Date) => void;
    onViewContract: (id: string) => void;
    onViewPO?: (id: string) => void; // Added Prop
}

const FinancialOverview: React.FC<FinancialOverviewProps> = ({ currentDate, onDateChange, onViewContract, onViewPO }) => {
    const { kpis: dataKpis, financialCalendarEvents: dataEvents, revenueDetails, expenseDetails } = useFinancialOverview({ selectedDate: currentDate });
    const { contracts, expenses, printPayments } = useContracts();
    const { staffList } = usePersonnel();
    const { purchaseOrders } = useInventory(); // Import POs

    const [modalType, setModalType] = useState<DashboardModalType>(null);
    const [isBalanceModalOpen, setIsBalanceModalOpen] = useState(false); // State for Balance Modal

    // State for Transaction History
    const [historyModalData, setHistoryModalData] = useState<{ isOpen: boolean, item: CashFlowItem | null }>({ isOpen: false, item: null });

    const mLabel = `(Tháng ${currentDate.getMonth() + 1})`;

    if (!dataKpis) return <div>Đang tải dữ liệu...</div>;

    const getModalTitle = (type: DashboardModalType) => {
        switch (type) {
            case 'revenue': return `Chi tiết Doanh Thu ${mLabel}`;
            case 'cost_breakdown': return `Chi tiết Thực Chi ${mLabel}`;
            case 'cash_flow': return `Chi tiết Lợi nhuận thực tế ${mLabel}`;
            case 'balance': return `Chi tiết Số dư thực tế ${mLabel}`;
            default: return '';
        }
    };

    const handleCalendarEventClick = (event: FinancialCalendarEvent) => {
        // LOGIC PHÂN LOẠI HÀNH ĐỘNG DỰA TRÊN LOẠI SỰ KIỆN

        // TRƯỜNG HỢP 1: Click vào Giao dịch THỰC TẾ (Đã thu/Đã chi) -> Xem Lịch sử & Chứng từ
        if (event.type === 'payment' || event.type === 'actual') {

            let category = event.flow === 'income' ? 'Hợp đồng' : 'Chi phí khác';
            let sourceRefId = event.contractId;
            let description = event.description;

            // Xử lý tìm nguồn gốc (Source ID) để Modal Lịch sử có thể query đúng dữ liệu
            if (event.flow === 'income') {
                // Thu từ hợp đồng -> Source là Contract ID
                category = 'Hợp đồng';
                // event.contractId đã có sẵn
            } else {
                // Chi phí (Expenses)
                // Cần tìm Expense ID gốc chứa giao dịch này
                // event.id trên lịch có thể là id của 1 lần thanh toán con (payment sub-record)
                const parentExpense = expenses.find(e =>
                    e.id === event.id ||
                    e.payments?.some(p => p.id === event.id) ||
                    e.id === event.id.replace('pay-', '') // Legacy ID check
                );

                if (parentExpense) {
                    // Check if it's a PO expense
                    if (parentExpense.sourceType === 'PurchaseOrder') {
                        category = 'Chi Mua hàng (PO)';
                        sourceRefId = parentExpense.sourceId; // This is the PO ID
                    } else {
                        category = parentExpense.category;
                        sourceRefId = parentExpense.id; // Dùng ID cha để xem toàn bộ lịch sử khoản chi này
                    }
                    description = parentExpense.description;
                } else if (event.description.toLowerCase().includes('in ấn')) {
                    // Xử lý riêng cho In ấn nếu không tìm thấy trong Expenses (do được quản lý ở PrintPayments)
                    // Ở đây ta dùng ContractID làm khóa nhóm nếu có
                    category = 'Chi phí In ấn';
                    // sourceRefId giữ nguyên là event.contractId hoặc event.id nếu là thanh toán lẻ
                }
            }

            // Tạo đối tượng giả lập CashFlowItem để truyền vào Modal
            const mockCashFlowItem: CashFlowItem = {
                id: event.id,
                date: event.date,
                totalAmount: event.amount,
                paidAmount: event.amount,
                remainingAmount: 0,
                description: description,
                category: category,
                type: event.flow || 'income',
                source: 'manual',
                sourceRefId: sourceRefId, // Quan trọng: ID này dùng để tra cứu lịch sử
                status: 'Đã thanh toán',
                progress: 100
            };

            setHistoryModalData({ isOpen: true, item: mockCashFlowItem });
        }

        // TRƯỜNG HỢP 2: Click vào Khoản Nợ/Dự kiến (Scheduled) -> Đi tới màn hình Thanh toán/Hợp đồng
        else if (event.type === 'scheduled') {
            if (event.contractId) {
                // Check if this is a PO event (based on description or ID pattern)
                const isPO = event.contractId.startsWith('PO-') || event.description.includes('(PO)');

                if (isPO && onViewPO) {
                    onViewPO(event.contractId);
                } else {
                    // Nếu có mã HĐ, mở chi tiết Hợp đồng để người dùng thực hiện thanh toán
                    onViewContract(event.contractId);
                }
            }
        }
    };

    return (
        <div className="space-y-8 animate-fade-in pb-10">
            {modalType && (
                <FinancialDetailModal
                    title={getModalTitle(modalType)}
                    onClose={() => setModalType(null)}
                    widthClass={modalType === 'cost_breakdown' || modalType === 'revenue' ? 'max-w-4xl' : 'max-w-2xl'}
                >
                    <FinancialDetailContent
                        type={modalType}
                        kpis={dataKpis}
                        revenueDetails={revenueDetails}
                        expenseDetails={expenseDetails}
                        onViewContract={onViewContract}
                        onViewPO={onViewPO} // Pass it down
                        currentDate={currentDate}
                    />
                </FinancialDetailModal>
            )}

            {/* Balance Adjustment Modal */}
            <BalanceAdjustmentModal
                isOpen={isBalanceModalOpen}
                onClose={() => setIsBalanceModalOpen(false)}
                currentMonth={currentDate}
                currentOpeningBalance={dataKpis.openingBalance}
            />

            {/* Transaction History Modal */}
            {historyModalData.isOpen && historyModalData.item && (
                <TransactionHistoryModal
                    isOpen={historyModalData.isOpen}
                    onClose={() => setHistoryModalData({ isOpen: false, item: null })}
                    item={historyModalData.item}
                    contracts={contracts}
                    expenses={expenses}
                    staffList={staffList}
                    purchaseOrders={purchaseOrders} // Pass POs
                />
            )}

            <FinancialStatsGrid
                kpis={dataKpis}
                monthLabel={mLabel}
                onOpenModal={setModalType}
                onBalanceClick={() => setIsBalanceModalOpen(true)} // Open Balance Modal
            />

            {/* Updated container height and styling for better calendar display */}
            <div className="bg-app-card p-6 rounded-lg shadow-md h-full min-h-[700px] flex flex-col">
                <FinancialCalendar
                    events={dataEvents}
                    currentDate={currentDate}
                    setCurrentDate={onDateChange}
                    monthlyTotals={{ actual: dataKpis.actualRevenueThisMonth, scheduled: dataKpis.estimatedRevenueThisMonth }}
                    onEventClick={handleCalendarEventClick}
                />
            </div>
        </div>
    );
};

export default FinancialOverview;
