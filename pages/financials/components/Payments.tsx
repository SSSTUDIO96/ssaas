
import React, { useState, useMemo, useEffect } from 'react';
import { FixedPayment, PrintPayment, Expense, BankAccountInfo } from '../../../types';
import CurrencyInput from '../../../components/CurrencyInput';
import { SalaryDetailForPayment, PayablePrintDetails, EstimatedPrintDetails } from '../useFinancialData';
import SalaryPaymentDetailModal from './SalaryPaymentDetailModal';
import PrintCostDetailModal from './PrintCostDetailModal';
import EstimatedPrintCostDetailModal from './EstimatedPrintCostDetailModal';
import PaymentModal from './PaymentModal';
import { getVietnamDateString } from '../../../utils/dateUtils';
import { CalendarDaysIcon, CheckBadgeIcon, ExclamationTriangleIcon, ClockIcon, PlusIcon, PencilIcon, XMarkIcon } from '../../contracts/components/shared/Icons';
import { useContracts, useSettings } from '../../../contexts/AppContext';
import SmartSearchSelect from '../../../components/SmartSearchSelect';
import { VIETNAM_BANKS } from '../../../constants';

interface PaymentsData {
    totalEstimatedSalary: number;
    baseSalaryAndAllowance: number;
    estimatedProductSalary: number;
    salaryPayableThisMonth: number;
    totalPrintCostPayable: number;
    payablePrintDetails: PayablePrintDetails[];
    estimatedPrintCostThisMonth: number;
    estimatedPrintDetails: EstimatedPrintDetails[];
}

interface PaymentsProps {
    paymentsData: PaymentsData;
    fixedPayments: FixedPayment[];
    onAdd: (payment: Omit<FixedPayment, 'id'>) => void;
    onUpdate: (payment: FixedPayment) => void;
    onDelete: (paymentId: string) => void;
    salaryDetailsForPayment: SalaryDetailForPayment[];
    printPayments: PrintPayment[];
    addPrintPayment: (payment: Omit<PrintPayment, 'id'>) => void; 
    expenses: Expense[];
    addExpense: (expense: any) => void;
    currentDate: Date;
    onDateChange: (date: Date) => void;
    onViewContract?: (id: string) => void;
}

// ... (BankConfigModal and AddFixedCostModal components remain unchanged) ...
// Modal để Cấu hình thông tin ngân hàng cho Xưởng In / Chi phí cố định
const BankConfigModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    title: string;
    onSave: (info: BankAccountInfo) => void;
    initialInfo?: BankAccountInfo;
}> = ({ isOpen, onClose, title, onSave, initialInfo }) => {
    const [bankName, setBankName] = useState(initialInfo?.bankName || '');
    const [accountNumber, setAccountNumber] = useState(initialInfo?.accountNumber || '');
    const [accountHolder, setAccountHolder] = useState(initialInfo?.accountHolder || '');

    useEffect(() => {
        if(isOpen) {
             setBankName(initialInfo?.bankName || '');
             setAccountNumber(initialInfo?.accountNumber || '');
             setAccountHolder(initialInfo?.accountHolder || '');
        }
    }, [isOpen, initialInfo]);

    if (!isOpen) return null;

    const handleSave = () => {
        onSave({ bankName, accountNumber, accountHolder });
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[70] flex justify-center items-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6">
                <div className="flex justify-between items-center mb-4 border-b pb-2">
                    <h3 className="text-lg font-bold text-app-primary">{title}</h3>
                    <button onClick={onClose}><XMarkIcon className="h-5 w-5 text-gray-500" /></button>
                </div>
                <div className="space-y-3">
                    <div>
                        <label className="block text-xs font-bold text-gray-500 mb-1">Ngân hàng</label>
                        <SmartSearchSelect 
                            options={VIETNAM_BANKS} 
                            value={bankName} 
                            onChange={setBankName} 
                            placeholder="Chọn ngân hàng..."
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-gray-500 mb-1">Số tài khoản</label>
                        <input type="text" value={accountNumber} onChange={e => setAccountNumber(e.target.value)} className="w-full p-2 border rounded text-sm bg-app-bg" placeholder="VD: 1903..." />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-gray-500 mb-1">Chủ tài khoản (Không dấu)</label>
                        <input type="text" value={accountHolder} onChange={e => setAccountHolder(e.target.value.toUpperCase())} className="w-full p-2 border rounded text-sm uppercase bg-app-bg" placeholder="NGUYEN VAN A" />
                    </div>
                </div>
                <div className="flex justify-end gap-2 mt-6">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 rounded text-sm font-medium">Hủy</button>
                    <button onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-bold hover:bg-blue-700">Lưu thông tin</button>
                </div>
            </div>
        </div>
    );
};

const AddFixedCostModal: React.FC<{ 
    isOpen: boolean; 
    onClose: () => void; 
    onSave: (payment: Omit<FixedPayment, 'id'>) => void; 
}> = ({ isOpen, onClose, onSave }) => {
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [dueDate, setDueDate] = useState('15');
    const [autoDeduct, setAutoDeduct] = useState(false);
    
    // Bank info for this fixed cost
    const [bankName, setBankName] = useState('');
    const [accountNumber, setAccountNumber] = useState('');
    const [accountHolder, setAccountHolder] = useState('');

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!description || !amount) {
            alert('Vui lòng nhập mô tả và số tiền.');
            return;
        }
        onSave({ 
            description, 
            amount: Number(amount), 
            dueDate: Number(dueDate), 
            autoDeduct,
            bankAccount: (bankName && accountNumber) ? { bankName, accountNumber, accountHolder } : undefined
        });
        onClose();
        setDescription(''); setAmount(''); setDueDate('15'); setAutoDeduct(false);
        setBankName(''); setAccountNumber(''); setAccountHolder('');
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[70] flex justify-center items-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
                 <div className="flex justify-between items-center mb-4 border-b pb-2">
                    <h3 className="text-xl font-bold text-app-primary">Thêm Chi Phí Cố Định Mới</h3>
                    <button onClick={onClose}><XMarkIcon className="h-5 w-5 text-gray-500" /></button>
                </div>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Tên hạng mục *</label>
                        <input type="text" value={description} onChange={e => setDescription(e.target.value)} className="w-full p-2 border rounded text-sm bg-app-bg" placeholder="VD: Tiền nhà, Internet..." required />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                             <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Số tiền (VND) *</label>
                             <CurrencyInput value={amount} onChange={setAmount} className="w-full p-2 border rounded text-sm bg-app-bg" placeholder="0" />
                        </div>
                        <div>
                             <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Ngày trả hàng tháng</label>
                             <input type="number" min="1" max="31" value={dueDate} onChange={e => setDueDate(e.target.value)} className="w-full p-2 border rounded text-sm bg-app-bg" />
                        </div>
                    </div>
                    
                    <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded border border-blue-200 dark:border-blue-800">
                        <p className="text-xs font-bold text-blue-800 dark:text-blue-300 mb-2 uppercase">Thông tin người nhận (để tạo QR)</p>
                        <div className="space-y-2">
                            <SmartSearchSelect options={VIETNAM_BANKS} value={bankName} onChange={setBankName} placeholder="Chọn ngân hàng..." className="bg-white dark:bg-gray-700" />
                            <input type="text" value={accountNumber} onChange={e => setAccountNumber(e.target.value)} className="w-full p-2 border rounded text-sm bg-white dark:bg-gray-700" placeholder="Số tài khoản" />
                            <input type="text" value={accountHolder} onChange={e => setAccountHolder(e.target.value.toUpperCase())} className="w-full p-2 border rounded text-sm bg-white dark:bg-gray-700 uppercase" placeholder="Tên chủ TK" />
                        </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                        <input type="checkbox" checked={autoDeduct} onChange={e => setAutoDeduct(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-blue-600" id="auto" />
                        <label htmlFor="auto" className="text-sm text-gray-600 dark:text-gray-300 cursor-pointer">Tự động đánh dấu đã trả khi đến hạn (chỉ hiển thị, không trừ tiền thật)</label>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t">
                        <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 rounded text-sm font-medium">Hủy</button>
                        <button type="submit" className="px-6 py-2 bg-blue-600 text-white rounded text-sm font-bold hover:bg-blue-700">Lưu</button>
                    </div>
                </form>
            </div>
        </div>
    );
};


const Payments: React.FC<PaymentsProps> = ({ paymentsData, fixedPayments, onAdd, onUpdate, onDelete, salaryDetailsForPayment, printPayments, addPrintPayment, expenses, addExpense, currentDate, onDateChange, onViewContract }) => {
    const { contracts, printShopBank, setPrintShopBank } = useContracts();
    const { studioInfo } = useSettings(); // Use useSettings to get studioInfo
    const [isSalaryDetailModalOpen, setIsSalaryDetailModalOpen] = useState(false);
    const [isPrintCostModalOpen, setIsPrintCostModalOpen] = useState(false);
    const [isEstimatedPrintCostModalOpen, setIsEstimatedPrintCostModalOpen] = useState(false);
    
    // Modal states for configuration
    const [isPrintBankConfigOpen, setIsPrintBankConfigOpen] = useState(false);
    const [isAddFixedCostOpen, setIsAddFixedCostOpen] = useState(false);

    const [paymentModalState, setPaymentModalState] = useState<{
        isOpen: boolean;
        title: string;
        amount: number;
        defaultNote: string;
        initialBankInfo?: BankAccountInfo; 
        onSave: (details: { payerId: number; method: 'Tiền mặt' | 'Chuyển khoản (QR)' | 'Chuyển khoản (Thường)' | 'Ship/Code'; proofImageUrl: string | null; notes: string; date: string }) => void;
    } | null>(null);

    // Dates
    const prevMonthDate = new Date(currentDate);
    prevMonthDate.setMonth(prevMonthDate.getMonth() - 1);
    
    const prevMonthString = `${(prevMonthDate.getMonth() + 1).toString().padStart(2, '0')}/${prevMonthDate.getFullYear()}`;
    const prevMonthIdString = `${prevMonthDate.getFullYear()}-${prevMonthDate.getMonth() + 1}`; 
    const currentMonthYearString = `${currentDate.getFullYear()}-${currentDate.getMonth() + 1}`;

    // Logic: Calculate Total Paid for Salary this month
    const totalSalaryPaidThisPeriod = useMemo(() => {
        return expenses
            .filter(e => e.sourceId?.startsWith('salary-') && e.sourceId.endsWith(prevMonthIdString))
            .reduce((sum, e) => sum + e.amount, 0);
    }, [expenses, prevMonthIdString]);

    const remainingSalary = Math.max(0, paymentsData.salaryPayableThisMonth - totalSalaryPaidThisPeriod);
    const isSalaryFullyPaid = paymentsData.salaryPayableThisMonth > 0 && remainingSalary < 1000;

    const printCostToDisplay = paymentsData.totalPrintCostPayable;
    const isPrintCostPayable = printCostToDisplay > 0;
    const pendingPrintOrderCount = paymentsData.payablePrintDetails.length;

    // Logic: Check Fixed Payments status for CURRENT VIEWING MONTH
    const fixedPaymentStatus = useMemo(() => {
        const statusMap: Record<string, boolean> = {};
        fixedPayments.forEach(fp => {
             const sourceId = `fp-${fp.id}-${currentMonthYearString}`;
             const isPaid = expenses.some(e => e.sourceId === sourceId);
             const isDuePassed = currentDate.getDate() >= fp.dueDate;
             statusMap[fp.id] = isPaid || (fp.autoDeduct && isDuePassed);
        });
        return statusMap;
    }, [fixedPayments, expenses, currentMonthYearString, currentDate]);


    const handleMonthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
         const [y, m] = e.target.value.split('-').map(Number);
         const newDate = new Date(y, m - 1, 1);
         onDateChange(newDate);
    };
    
    const monthInputValue = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;

    const handlePayPrintCosts = () => {
        if (!isPrintCostPayable) return;
        
        // Use local browser time to avoid UTC lag
        const now = new Date();
        const day = String(now.getDate()).padStart(2, '0');
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const year = now.getFullYear();
        const todayStr = `${day}/${month}/${year}`;
        
        const contractIds = paymentsData.payablePrintDetails.map(d => d.contractId).join(', ');
        const sentDates = [...new Set(paymentsData.payablePrintDetails.map(d => d.sentToPrintDate ? new Date(d.sentToPrintDate).toLocaleDateString('vi-VN') : ''))].filter(Boolean).join(', ');
        
        const dynamicNote = `Thanh toán In hợp đồng ${contractIds} gửi in ngày ${sentDates}`;
        
        setPaymentModalState({
            isOpen: true,
            title: 'Thanh toán Chi phí In',
            amount: printCostToDisplay,
            defaultNote: dynamicNote, 
            initialBankInfo: printShopBank, 
            onSave: (details) => {
                paymentsData.payablePrintDetails.forEach(detail => {
                    if (detail.remainingAmount > 0) {
                        addPrintPayment({
                            amount: detail.remainingAmount, 
                            paidForContractIds: [detail.contractId],
                            notes: details.notes,
                            payerId: details.payerId,
                            method: details.method as 'Tiền mặt' | 'Chuyển khoản', // Cast to fit type if needed or adjust PrintPayment type
                            proofImageUrl: details.proofImageUrl || undefined,
                            date: details.date, 
                        });
                    }
                });
            }
        });
    };
    
    const handlePayFixedCost = (payment: FixedPayment) => {
        setPaymentModalState({
            isOpen: true,
            title: `Thanh toán: ${payment.description}`,
            amount: payment.amount,
            defaultNote: `Thanh toán chi phí cố định: ${payment.description} tháng ${currentDate.getMonth() + 1}/${currentDate.getFullYear()}`,
            initialBankInfo: payment.bankAccount,
            onSave: (details) => {
                addExpense({
                    date: details.date,
                    amount: payment.amount,
                    category: 'Chi phí cố định',
                    description: payment.description,
                    payerId: details.payerId,
                    sourceId: `fp-${payment.id}-${currentMonthYearString}`,
                    status: 'Đã thanh toán',
                    totalAmount: payment.amount,
                    paidAmount: payment.amount,
                    remainingAmount: 0,
                    payments: [{
                        id: `pay-fix-${Date.now()}`,
                        date: details.date,
                        amount: payment.amount,
                        method: details.method,
                        payerId: details.payerId,
                        notes: details.notes,
                        proofImageUrl: details.proofImageUrl
                    }]
                });
            }
        });
    };

    return (
        <div className="space-y-8 animate-fade-in">
            {paymentModalState && <PaymentModal {...paymentModalState} onClose={() => setPaymentModalState(null)} />}
            
            {isSalaryDetailModalOpen && (
                <SalaryPaymentDetailModal 
                    isOpen={isSalaryDetailModalOpen} 
                    onClose={() => setIsSalaryDetailModalOpen(false)} 
                    details={salaryDetailsForPayment} 
                    month={prevMonthString} 
                    monthId={prevMonthIdString}
                />
            )}
            {isPrintCostModalOpen && <PrintCostDetailModal isOpen={isPrintCostModalOpen} onClose={() => setIsPrintCostModalOpen(false)} details={paymentsData.payablePrintDetails} onViewContract={onViewContract} />}
            {isEstimatedPrintCostModalOpen && <EstimatedPrintCostDetailModal isOpen={isEstimatedPrintCostModalOpen} onClose={() => setIsEstimatedPrintCostModalOpen(false)} details={paymentsData.estimatedPrintDetails} onViewContract={onViewContract} />}
            
            {/* Configuration Modals */}
            <BankConfigModal 
                isOpen={isPrintBankConfigOpen} 
                onClose={() => setIsPrintBankConfigOpen(false)} 
                title="Cấu hình Ngân hàng Xưởng in"
                initialInfo={printShopBank}
                onSave={setPrintShopBank}
            />
            <AddFixedCostModal 
                isOpen={isAddFixedCostOpen} 
                onClose={() => setIsAddFixedCostOpen(false)} 
                onSave={onAdd} 
            />
            
            <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4 border-b border-app pb-4">
                 <div>
                    <h3 className="text-xl font-semibold text-app-primary">Các khoản phải trả (Accounts Payable)</h3>
                    <p className="text-sm text-app-secondary">Quản lý và thực hiện thanh toán các khoản nợ định kỳ.</p>
                 </div>
                 
                 <div className="flex items-center gap-2 bg-app-bg p-2 rounded-lg border border-app shadow-sm">
                     <CalendarDaysIcon className="h-5 w-5 text-app-secondary" />
                     <span className="text-sm font-medium text-app-secondary">Kỳ kế toán:</span>
                     <input 
                        type="month" 
                        value={monthInputValue} 
                        onChange={handleMonthChange}
                        className="bg-app-card border-none text-sm font-bold text-app-primary focus:ring-0 cursor-pointer rounded"
                    />
                 </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* 1. Salary Card */}
                <div className={`p-4 bg-app-card rounded-lg shadow border-l-4 flex flex-col justify-between ${isSalaryFullyPaid ? 'border-green-500' : 'border-blue-500'}`}>
                    <div>
                        <div className="flex justify-between items-start">
                            <p className="text-sm text-app-secondary font-bold uppercase">Lương phải trả</p>
                            {isSalaryFullyPaid && <CheckBadgeIcon className="h-5 w-5 text-green-500" />}
                        </div>
                        <p className={`text-2xl font-bold ${isSalaryFullyPaid ? 'text-green-600' : 'text-blue-600'}`}>
                            {remainingSalary.toLocaleString('vi-VN')} đ
                        </p>
                        <p className="text-xs text-app-secondary mt-1">
                            Tháng lương: {prevMonthString}
                        </p>
                        {totalSalaryPaidThisPeriod > 0 && !isSalaryFullyPaid && (
                             <p className="text-xs text-green-600 font-semibold mt-1">Đã trả: {totalSalaryPaidThisPeriod.toLocaleString('vi-VN')} đ</p>
                        )}
                    </div>
                    <div className="mt-4">
                        <button onClick={() => setIsSalaryDetailModalOpen(true)} className="w-full py-2 rounded bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100 transition-colors">
                            {isSalaryFullyPaid ? 'Xem chi tiết' : 'Chi tiết / Thanh toán'}
                        </button>
                    </div>
                </div>

                 {/* 2. Fixed Cost Summary */}
                 <div className="p-4 bg-app-card rounded-lg shadow border-l-4 border-purple-500 flex flex-col justify-between">
                    <div>
                        <p className="text-sm text-app-secondary font-bold uppercase">Chi phí cố định (Tháng này)</p>
                        <p className="text-2xl font-bold text-purple-600">
                            {fixedPayments.reduce((sum, p) => sum + (fixedPaymentStatus[p.id] ? 0 : p.amount), 0).toLocaleString('vi-VN')} đ
                        </p>
                        <p className="text-xs text-app-secondary mt-1">
                            Tổng định mức: {fixedPayments.reduce((sum, p) => sum + p.amount, 0).toLocaleString('vi-VN')} đ
                        </p>
                    </div>
                    <div className="mt-4 text-xs text-purple-600 font-medium bg-purple-50 p-1 rounded text-center">
                        {Object.values(fixedPaymentStatus).filter(Boolean).length} / {fixedPayments.length} khoản đã thanh toán
                    </div>
                </div>

                {/* 3. Estimated Print Cost */}
                <div 
                    className="p-4 bg-app-card rounded-lg shadow border-l-4 border-amber-500 cursor-pointer hover:shadow-lg transition-shadow flex flex-col justify-between"
                    onClick={() => setIsEstimatedPrintCostModalOpen(true)}
                >
                    <div>
                         <p className="text-sm text-app-secondary font-bold uppercase">Chi phí in dự kiến</p>
                        <p className="text-2xl font-bold text-amber-600">{paymentsData.estimatedPrintCostThisMonth.toLocaleString('vi-VN')} đ</p>
                        <p className="text-xs text-app-secondary mt-1">(Dựa trên ngày trả SP)</p>
                    </div>
                     <div className="mt-4 text-center">
                        <span className="text-xs text-amber-700 underline">Xem chi tiết</span>
                    </div>
                </div>

                {/* 4. Payable Print Cost */}
                <div className={`p-4 bg-app-card rounded-lg shadow border-l-4 flex flex-col justify-between ${isPrintCostPayable ? 'border-red-500' : 'border-green-500'}`}>
                    <div>
                         <div className="flex justify-between items-start">
                            <div className="flex items-center gap-2">
                                <p className="text-sm text-app-secondary font-bold uppercase">{isPrintCostPayable ? 'Nợ In Ấn (Cần trả)' : 'Nợ In Ấn'}</p>
                                <button onClick={() => setIsPrintBankConfigOpen(true)} className="text-gray-400 hover:text-blue-500 transition-colors" title="Cài đặt tài khoản ngân hàng xưởng in">
                                    <PencilIcon className="h-3 w-3" />
                                </button>
                            </div>
                             {!isPrintCostPayable && <CheckBadgeIcon className="h-5 w-5 text-green-500" />}
                        </div>
                        <p className={`text-2xl font-bold ${isPrintCostPayable ? 'text-red-600' : 'text-green-600'}`}>{printCostToDisplay.toLocaleString('vi-VN')} đ</p>
                        
                        {/* Display Count if there are pending orders */}
                        {pendingPrintOrderCount > 0 ? (
                             <div className="mt-2 flex items-center gap-2">
                                <span className="relative flex h-2 w-2">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                                </span>
                                <p className="text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-100">
                                    {pendingPrintOrderCount} đơn chưa thanh toán
                                </p>
                            </div>
                        ) : (
                            <p className="text-xs text-app-secondary mt-1">
                                (Đã gửi xưởng in & Chưa thanh toán)
                            </p>
                        )}
                    </div>
                    <div className="mt-4 flex gap-2">
                        <button onClick={() => { if (printCostToDisplay > 0 || paymentsData.payablePrintDetails.length > 0) setIsPrintCostModalOpen(true); }} className="flex-1 py-2 bg-gray-100 text-gray-700 text-xs font-bold rounded hover:bg-gray-200">Chi tiết</button>
                        <button onClick={handlePayPrintCosts} className="flex-1 py-2 bg-red-600 text-white text-xs font-bold rounded hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed" disabled={!isPrintCostPayable}>Thanh toán</button>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Fixed Cost List and Recent Print Payments sections remain the same */}
                 <div className="bg-app-card p-4 rounded-lg border border-app shadow-sm">
                    <div className="flex justify-between items-center mb-4">
                        <h4 className="font-bold text-lg text-app-primary flex items-center gap-2">
                            <ClockIcon className="h-5 w-5 text-purple-500"/> Danh sách Chi phí Cố định (Tháng {currentDate.getMonth() + 1})
                        </h4>
                        <button onClick={() => setIsAddFixedCostOpen(true)} className="p-1.5 bg-blue-100 text-blue-600 rounded-full hover:bg-blue-200 transition-colors" title="Thêm khoản chi cố định">
                            <PlusIcon className="h-5 w-5" />
                        </button>
                    </div>
                    <div className="space-y-3">
                        {fixedPayments.map(p => {
                            const isPaid = fixedPaymentStatus[p.id];
                            return (
                                <div key={p.id} className={`flex justify-between items-center p-3 rounded-md border ${isPaid ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200'} transition-all`}>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <p className={`font-bold ${isPaid ? 'text-green-800' : 'text-gray-800'}`}>{p.description}</p>
                                            {p.autoDeduct && <span className="text-[9px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-bold uppercase">Auto</span>}
                                        </div>
                                        <p className="text-xs text-gray-500">Hạn thanh toán: ngày {p.dueDate}</p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <p className={`font-mono font-bold ${isPaid ? 'text-green-600' : 'text-red-500'}`}>{p.amount.toLocaleString('vi-VN')} đ</p>
                                        
                                        {isPaid ? (
                                            <span className="px-3 py-1 bg-green-200 text-green-800 text-xs font-bold rounded-full flex items-center gap-1">
                                                <CheckBadgeIcon className="h-3 w-3"/> Đã TT
                                            </span>
                                        ) : (
                                            <button onClick={() => handlePayFixedCost(p)} className="px-3 py-1.5 bg-blue-600 text-white text-xs font-bold rounded hover:bg-blue-700 shadow-sm transition-colors">
                                                Thanh toán
                                            </button>
                                        )}
                                        <button onClick={() => onDelete(p.id)} className="text-gray-400 hover:text-red-500 p-1" title="Xóa cài đặt này">×</button>
                                    </div>
                                </div>
                            );
                        })}
                        {fixedPayments.length === 0 && (
                            <div className="text-center py-6 border-2 border-dashed border-gray-200 rounded-lg">
                                <p className="text-sm text-gray-400 italic">Chưa có chi phí cố định nào.</p>
                                <button onClick={() => setIsAddFixedCostOpen(true)} className="text-xs text-blue-500 mt-2 hover:underline">Thêm mới ngay</button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="bg-app-card p-4 rounded-lg border border-app shadow-sm">
                    <h4 className="font-bold text-lg text-app-primary mb-4 flex items-center gap-2">
                        <CheckBadgeIcon className="h-5 w-5 text-teal-500"/> Lịch sử thanh toán In ấn gần đây
                    </h4>
                    <div className="space-y-3 max-h-[400px] overflow-y-auto">
                        {printPayments.length > 0 ? (
                            [...printPayments].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 10).map(p => {
                                // Lookup contract details
                                const contractDetails = p.paidForContractIds.map(id => {
                                    const c = contracts.find(ct => ct.id === id);
                                    return c ? `${c.id} (${c.customerInfo.name})` : id;
                                });

                                return (
                                    <div key={p.id} className="flex justify-between items-start p-3 bg-gray-50 dark:bg-gray-800 rounded-md border border-gray-200 dark:border-gray-700">
                                        <div className="flex-1 mr-4">
                                            <p className="font-medium text-app-primary text-sm">{p.notes || `Thanh toán chi phí in`}</p>
                                            
                                            {/* Contract List display */}
                                            {contractDetails.length > 0 && (
                                                <div className="mt-1 flex flex-col gap-0.5">
                                                    {contractDetails.map(str => (
                                                        <span key={str} className="text-[11px] text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100 w-fit">
                                                            {str}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}

                                            <div className="flex items-center gap-2 mt-1">
                                                <p className="text-[10px] text-gray-500">{new Date(p.date).toLocaleString('vi-VN')}</p>
                                                {p.method && <span className="text-[10px] bg-gray-200 px-1.5 py-0.5 rounded text-gray-600 mt-1 inline-block">{p.method}</span>}
                                            </div>
                                        </div>
                                        <p className="font-mono font-bold text-green-600 whitespace-nowrap">{p.amount.toLocaleString('vi-VN')} đ</p>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="flex flex-col items-center justify-center py-8 text-gray-400">
                                <ExclamationTriangleIcon className="h-8 w-8 mb-2 opacity-20"/>
                                <p className="text-sm italic">Chưa có lịch sử thanh toán.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

        </div>
    );
};

export default Payments;
