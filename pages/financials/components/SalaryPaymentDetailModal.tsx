
import React, { useState, useMemo, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { SalaryDetailForPayment } from '../useFinancialData';
import { SalaryRecord, Staff } from '../../../types';
import SalaryDetailModal from '../../personnel/components/SalaryDetailModal';
import { useContracts, usePersonnel, useSettings } from '../../../contexts/AppContext';
import { useAuth } from '../../../contexts/AuthContext';
import { VIETNAM_BANKS } from '../../../constants';
import { removeDiacritics } from '../../../utils/textUtils';
import CurrencyInput from '../../../components/CurrencyInput';
import { CameraIcon, CheckBadgeIcon, XMarkIcon, ExclamationTriangleIcon, BanknotesIcon, ClockIcon, UserGroupIcon, QrCodeIcon, CreditCardIcon } from '../../contracts/components/shared/Icons';
import { useScheduleData } from '../../schedule/useScheduleData';
import { calculateMonthlyStaffSalary } from '../../../utils/financialUtils';
import { useSalaryData } from '../../personnel/useSalaryData';
import { uploadImage } from '../../../services/uploadService';

interface SalaryPaymentDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    details: SalaryDetailForPayment[];
    month: string; // Display string (e.g. 11/2025)
    monthId: string; // ID string for tracking (e.g. 2025-11)
}

// Simple Payment Popup Component
const SingleStaffPaymentPopup: React.FC<{
    staff: SalaryDetailForPayment;
    fullStaffProfile?: Staff;
    studioName: string;
    month: string;
    monthId: string;
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (amount: number, method: 'Tiền mặt' | 'Chuyển khoản (QR)' | 'Chuyển khoản (Thường)', bankInfo: string, proofImage: string | null) => void;
    remainingToPay: number;
    totalDue: number;
}> = ({ staff, fullStaffProfile, studioName, month, monthId, isOpen, onClose, onConfirm, remainingToPay, totalDue }) => {
    const [amount, setAmount] = useState(remainingToPay);
    const [method, setMethod] = useState<'Tiền mặt' | 'Chuyển khoản (QR)' | 'Chuyển khoản (Thường)'>('Chuyển khoản (QR)');
    const [bankAccount, setBankAccount] = useState('');
    const [bankId, setBankId] = useState('');
    const [accountHolder, setAccountHolder] = useState('');
    const [proofImage, setProofImage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isOpen && fullStaffProfile?.bankAccount) {
            setBankAccount(fullStaffProfile.bankAccount.accountNumber || '');
            setAccountHolder(fullStaffProfile.bankAccount.accountHolder || '');
            const savedBankCode = fullStaffProfile.bankAccount.bankName;
            if (savedBankCode) {
                const isValidCode = VIETNAM_BANKS.some(b => b.value === savedBankCode);
                if (isValidCode) {
                    setBankId(savedBankCode);
                } else {
                    const match = savedBankCode.match(/\(([^)]+)\)/);
                    if (match && match[1]) {
                        setBankId(match[1]);
                    } else {
                        const matchedBank = VIETNAM_BANKS.find(b => b.label === savedBankCode);
                        if (matchedBank) setBankId(matchedBank.value);
                    }
                }
            }
        }
        if (isOpen) {
            setProofImage(null);
            setAmount(remainingToPay);
        }
    }, [isOpen, fullStaffProfile, remainingToPay]);

    const [uploading, setUploading] = useState(false);
    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setUploading(true);
            try {
                const url = await uploadImage(e.target.files[0], 'payments');
                setProofImage(url);
            } catch (error) {
                console.error('Upload failed:', error);
                alert('Upload ảnh thất bại. Vui lòng thử lại.');
            } finally {
                setUploading(false);
            }
        }
    };

    const qrUrl = useMemo(() => {
        if (method !== 'Chuyển khoản (QR)' || !bankAccount || !bankId) return null;
        const bankCode = bankId;

        const cleanStudioName = removeDiacritics(studioName).replace(/[^a-zA-Z0-9 ]/g, "").toUpperCase();
        const content = `${cleanStudioName} TT LUONG ${month}`;

        const encodedContent = encodeURIComponent(content);
        return `https://img.vietqr.io/image/${bankCode}-${bankAccount}-compact2.png?amount=${amount}&addInfo=${encodedContent}&accountName=${encodeURIComponent(accountHolder)}`;
    }, [method, bankAccount, bankId, accountHolder, amount, studioName, month]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-[80] flex justify-center items-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in-up" onClick={e => e.stopPropagation()}>
                <div className="bg-gradient-to-r from-blue-600 to-blue-500 p-4 border-b border-blue-400">
                    <h3 className="text-lg font-bold text-white">Thanh toán lương: {staff.staffName}</h3>
                    <p className="text-blue-100 text-xs mt-1">Kỳ lương: {month}</p>
                </div>

                <div className="p-6 space-y-5">
                    <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Số tiền thanh toán (Tổng nợ: {remainingToPay.toLocaleString()} đ)</label>
                        <div className="relative">
                            <CurrencyInput
                                value={String(amount)}
                                onChange={(val) => setAmount(Number(val))}
                                className="block w-full rounded-lg border-2 border-green-500 text-3xl font-bold text-green-600 p-2 pl-4 focus:ring-0 focus:border-green-600 bg-green-50 dark:bg-green-900/10 text-right pr-12"
                                placeholder="0"
                            />
                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-green-700 font-bold mb-4">VND</span>
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Hình thức</label>
                        <div className="grid grid-cols-3 gap-2">
                            <label className={`flex flex-col items-center justify-center p-2 rounded-lg border cursor-pointer transition-all ${method === 'Chuyển khoản (QR)' ? 'bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500' : 'border-gray-200 hover:bg-gray-50'}`}>
                                <input type="radio" checked={method === 'Chuyển khoản (QR)'} onChange={() => setMethod('Chuyển khoản (QR)')} className="hidden" />
                                <QrCodeIcon className="h-5 w-5 mb-1" />
                                <span className="text-[10px] font-bold text-center">CK (Mã QR)</span>
                            </label>

                            <label className={`flex flex-col items-center justify-center p-2 rounded-lg border cursor-pointer transition-all ${method === 'Chuyển khoản (Thường)' ? 'bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500' : 'border-gray-200 hover:bg-gray-50'}`}>
                                <input type="radio" checked={method === 'Chuyển khoản (Thường)'} onChange={() => setMethod('Chuyển khoản (Thường)')} className="hidden" />
                                <CreditCardIcon className="h-5 w-5 mb-1" />
                                <span className="text-[10px] font-bold text-center">CK (Thường)</span>
                            </label>

                            <label className={`flex flex-col items-center justify-center p-2 rounded-lg border cursor-pointer transition-all ${method === 'Tiền mặt' ? 'bg-green-50 border-green-500 text-green-700 ring-1 ring-green-500' : 'border-gray-200 hover:bg-gray-50'}`}>
                                <input type="radio" checked={method === 'Tiền mặt'} onChange={() => setMethod('Tiền mặt')} className="hidden" />
                                <BanknotesIcon className="h-5 w-5 mb-1" />
                                <span className="text-[10px] font-bold text-center">Tiền mặt</span>
                            </label>
                        </div>
                    </div>

                    {(method === 'Chuyển khoản (QR)' || method === 'Chuyển khoản (Thường)') && (
                        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800 space-y-3 relative">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase">Ngân hàng</label>
                                    <select value={bankId} onChange={e => setBankId(e.target.value)} className="w-full p-2 border rounded text-xs bg-white dark:bg-gray-800">
                                        <option value="">-- Chọn --</option>
                                        {VIETNAM_BANKS.map(b => <option key={b.value} value={b.value}>{b.label}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Số tài khoản</label>
                                    <input type="text" value={bankAccount} onChange={e => setBankAccount(e.target.value)} className="w-full p-2 border rounded text-xs font-mono bg-white dark:bg-gray-800 font-bold" />
                                </div>
                            </div>
                            {accountHolder && (
                                <p className="text-xs text-blue-600 font-bold uppercase text-center bg-blue-100 p-1 rounded">{accountHolder}</p>
                            )}

                            {method === 'Chuyển khoản (QR)' && (
                                qrUrl ? (
                                    <div className="flex flex-col items-center mt-2 pt-2 border-t border-blue-200">
                                        <div className="bg-white p-2 rounded-lg shadow-sm border border-gray-200 inline-block">
                                            <img src={qrUrl} alt="VietQR" className="w-80 h-auto object-contain shadow-lg border-2 border-gray-100 rounded-lg" />
                                        </div>
                                        <p className="text-[10px] text-gray-500 mt-1 italic">Quét mã để thanh toán nhanh</p>
                                        <p className="text-[10px] text-blue-600 font-mono mt-0.5 font-bold">ND: {removeDiacritics(studioName).replace(/[^a-zA-Z0-9 ]/g, "").toUpperCase()} TT LUONG {month}</p>
                                    </div>
                                ) : (
                                    <p className="text-xs text-red-500 italic text-center mt-2">Cập nhật thông tin ngân hàng của nhân viên để hiện mã QR.</p>
                                )
                            )}
                        </div>
                    )}

                    <div className={`border-t border-dashed border-gray-300 pt-4 ${!proofImage ? 'bg-red-50' : 'bg-green-50'} p-3 rounded-lg border`}>
                        <div className="flex justify-between items-center mb-2">
                            <label className={`text-xs font-bold uppercase ${!proofImage ? 'text-red-600' : 'text-green-600'}`}>
                                Minh chứng (Bắt buộc) *
                            </label>
                            {proofImage && <span className="text-xs font-bold text-green-600 flex items-center gap-1"><CheckBadgeIcon className="h-4 w-4" /> Đã tải lên</span>}
                        </div>

                        <div className="flex items-center gap-3">
                            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
                            <button onClick={() => fileInputRef.current?.click()} className="flex-1 text-xs font-bold py-2.5 bg-white border border-gray-300 rounded hover:bg-gray-50 shadow-sm transition-colors flex items-center justify-center gap-2">
                                <CameraIcon className="h-4 w-4 text-gray-500" />
                                {proofImage ? 'Chọn ảnh khác' : 'Tải ảnh UNC / Bill'}
                            </button>
                            {proofImage && (
                                <img src={proofImage} alt="Proof" className="h-10 w-10 object-cover rounded border border-gray-300 bg-white" />
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex justify-end gap-3 p-4 bg-gray-50 border-t border-gray-200">
                    <button onClick={onClose} className="px-5 py-2.5 rounded-lg bg-white border border-gray-300 hover:bg-gray-100 text-sm font-bold text-gray-700 shadow-sm">Hủy</button>
                    <button
                        onClick={() => {
                            const methodString = method === 'Chuyển khoản (QR)' ? 'Chuyển khoản (QR)' : (method === 'Chuyển khoản (Thường)' ? 'Chuyển khoản (Thường)' : 'Tiền mặt');
                            onConfirm(amount, methodString, methodString.includes('Chuyển khoản') ? `${bankId} - ${bankAccount}` : '', proofImage);
                        }}
                        disabled={!proofImage}
                        className={`px-6 py-2.5 rounded-lg text-sm font-bold shadow-md flex items-center gap-2 text-white transition-all transform active:scale-95
                            ${proofImage ? 'bg-blue-600 hover:bg-blue-700 hover:scale-105' : 'bg-gray-400 cursor-not-allowed opacity-70'}`}
                    >
                        <CheckBadgeIcon className="h-4 w-4" />
                        Xác nhận Thanh toán
                    </button>
                </div>
            </div>
        </div>
    );
};

const StatCard: React.FC<{ label: string; value: string; colorClass: string; icon: React.ReactNode }> = ({ label, value, colorClass, icon }) => (
    <div className={`p-4 rounded-xl border ${colorClass} bg-white dark:bg-gray-800 shadow-sm flex items-center gap-4`}>
        <div className={`p-3 rounded-full bg-opacity-10 ${colorClass.replace('border-', 'bg-').replace('text-', 'text-')}`}>
            {icon}
        </div>
        <div>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">{label}</p>
            <p className={`text-2xl font-bold ${colorClass.match(/text-[a-z]+-[0-9]+/)?.[0] || 'text-gray-800'}`}>{value}</p>
        </div>
    </div>
);

const SalaryPaymentDetailModal: React.FC<SalaryPaymentDetailModalProps> = ({ isOpen, onClose, details, month, monthId }) => {
    const { addExpense, addExpensePayment, expenses, monthlyAdjustments, lateEarlyRequests, otRequests, leaveRequests, contracts } = useContracts();
    const { staffList, salaryRules } = usePersonnel();
    const { studioInfo } = useSettings();
    const { user } = useAuth();
    const { allEvents } = useScheduleData();
    const { actualRecords } = useSalaryData(); // Needed for salary calc context

    const [staffForDetail, setStaffForDetail] = useState<{
        staffName: string;
        staffId: number;
        salaryInfo: { base: number; allowance: number };
        actualRecords: SalaryRecord[];
        staffProfile?: Staff;
    } | null>(null);

    const [paymentPopup, setPaymentPopup] = useState<{ staff: SalaryDetailForPayment | null, remainingToPay: number, totalDue: number, isOpen: boolean }>({ staff: null, remainingToPay: 0, totalDue: 0, isOpen: false });

    // Find full staff profile when payment popup opens
    const fullStaffProfile = useMemo(() => {
        if (!paymentPopup.staff) return undefined;
        return staffList.find(s => s.id === paymentPopup.staff?.staffId);
    }, [paymentPopup.staff, staffList]);

    // Calculate aggregated status for each staff in the list
    const processedDetails = useMemo(() => {
        return details.map(staffDetail => {
            const staff = staffList.find(s => s.id === staffDetail.staffId);
            if (!staff) return { ...staffDetail, totalDue: 0, totalPaid: 0, remaining: 0, isFullyPaid: true, lastPaymentDate: null };

            // --- CRITICAL: RE-CALCULATE USING SHARED LOGIC ---
            const payroll = calculateMonthlyStaffSalary(
                staff,
                monthId,
                actualRecords, // Use Global actual records from hook context
                monthlyAdjustments,
                allEvents,
                lateEarlyRequests,
                otRequests,
                leaveRequests,
                contracts,
                staffList,
                salaryRules
            );

            const totalDue = payroll.totalSalary;

            // Calculate Paid Amount from Expenses
            const sourceId = `salary-${staffDetail.staffId}-${monthId}`;
            const existingExpense = expenses.find(e => e.sourceId === sourceId);

            const paid = existingExpense ? existingExpense.paidAmount : 0;
            const remaining = Math.max(0, totalDue - paid);

            let lastPaymentDate = null;
            if (existingExpense && existingExpense.payments && existingExpense.payments.length > 0) {
                const sorted = [...existingExpense.payments].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
                lastPaymentDate = sorted[0].date;
            }

            return {
                ...staffDetail,
                baseSalary: payroll.baseSalary,
                allowance: payroll.allowance,
                productSalaryTotal: payroll.productSalaryTotal,
                // Adjustments = (Bonus - Deduction - LeaveDeduction)
                adjustmentTotal: payroll.adjustmentsTotal - payroll.deductions - payroll.leaveDeduction,
                totalDue,
                totalPaid: paid,
                remaining,
                isFullyPaid: remaining <= 1000,
                lastPaymentDate
            };
        });
    }, [details, expenses, monthId, staffList, monthlyAdjustments, allEvents, lateEarlyRequests, otRequests, leaveRequests, contracts, salaryRules, actualRecords]);

    const grandTotals = useMemo(() => {
        return processedDetails.reduce((acc, staff) => {
            acc.due += staff.totalDue;
            acc.paid += staff.totalPaid;
            acc.remaining += staff.remaining;
            return acc;
        }, { due: 0, paid: 0, remaining: 0 });
    }, [processedDetails]);

    if (!isOpen) return null;

    const handleViewProductSalary = (staff: SalaryDetailForPayment) => {
        const fullStaff = staffList.find(s => s.id === staff.staffId);
        setStaffForDetail({
            staffName: staff.staffName,
            staffId: staff.staffId,
            salaryInfo: { base: staff.baseSalary, allowance: staff.allowance },
            actualRecords: staff.records,
            staffProfile: fullStaff
        });
    };

    const handleOpenPayment = (staff: SalaryDetailForPayment, remaining: number, totalDue: number) => {
        setPaymentPopup({ staff, remainingToPay: remaining, totalDue: totalDue, isOpen: true });
    };

    const handleConfirmPayment = (amount: number, method: 'Tiền mặt' | 'Chuyển khoản (QR)' | 'Chuyển khoản (Thường)', bankInfo: string, proofImage: string | null) => {
        if (paymentPopup.staff) {
            const description = `Thanh toán tiền lương nhân viên ${paymentPopup.staff.staffName} kỳ lương ${month}`;
            const bankDetail = bankInfo ? ` (TK: ${bankInfo})` : '';
            const sourceId = `salary-${paymentPopup.staff.staffId}-${monthId}`;
            const payerId = user ? user.id : 999;

            const existingExpense = expenses.find(e => e.sourceId === sourceId);

            if (existingExpense) {
                addExpensePayment(existingExpense.id, {
                    amount: amount,
                    method: method,
                    payerId: payerId,
                    notes: `${description} (${method}${bankDetail})`,
                    proofImageUrl: proofImage,
                    date: new Date().toISOString()
                });
            } else {
                addExpense({
                    date: new Date().toISOString(),
                    amount: paymentPopup.totalDue, // Expense amount is Total Obligation
                    category: 'Lương',
                    description: description,
                    payerId: payerId,
                    status: amount >= paymentPopup.totalDue ? 'Đã thanh toán' : 'Thanh toán 1 phần',
                    totalAmount: paymentPopup.totalDue,
                    paidAmount: amount, // Paid now
                    remainingAmount: paymentPopup.totalDue - amount,
                    sourceId: sourceId,
                    sourceType: 'Salary',
                    payments: [{
                        id: `pay-sal-${paymentPopup.staff.staffId}-${Date.now()}`,
                        date: new Date().toISOString(),
                        amount: amount,
                        method: method,
                        payerId: payerId,
                        notes: `${description} (${method}${bankDetail})`,
                        proofImageUrl: proofImage
                    }]
                });
            }

            setPaymentPopup({ staff: null, remainingToPay: 0, totalDue: 0, isOpen: false });
        }
    };

    return (
        <>
            {staffForDetail && (
                <SalaryDetailModal
                    isOpen={!!staffForDetail}
                    onClose={() => setStaffForDetail(null)}
                    staffName={staffForDetail.staffName}
                    staffId={staffForDetail.staffId}
                    month={monthId}
                    salaryInfo={staffForDetail.salaryInfo}
                    actualRecords={staffForDetail.actualRecords}
                    estimatedRecords={[]}
                    staff={staffForDetail.staffProfile}
                />
            )}

            {paymentPopup.isOpen && paymentPopup.staff && (
                <SingleStaffPaymentPopup
                    isOpen={paymentPopup.isOpen}
                    onClose={() => setPaymentPopup({ staff: null, remainingToPay: 0, totalDue: 0, isOpen: false })}
                    staff={paymentPopup.staff}
                    fullStaffProfile={fullStaffProfile}
                    studioName={studioInfo.name}
                    month={month}
                    monthId={monthId}
                    remainingToPay={paymentPopup.remainingToPay}
                    totalDue={paymentPopup.totalDue}
                    onConfirm={handleConfirmPayment}
                />
            )}

            <div className="fixed inset-0 bg-black bg-opacity-70 z-[60] flex justify-center items-center p-4" onClick={onClose}>
                <div className="bg-app-bg rounded-xl shadow-2xl w-full max-w-6xl flex flex-col max-h-[95vh] overflow-hidden" onClick={e => e.stopPropagation()}>
                    {/* Header */}
                    <div className="p-6 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex justify-between items-start">
                        <div>
                            <h3 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-3">
                                Bảng Thanh toán Lương
                                <span className="text-sm font-medium bg-blue-100 text-blue-700 px-3 py-1 rounded-full border border-blue-200">
                                    Tháng {month}
                                </span>
                            </h3>
                            <p className="text-sm text-gray-500 mt-1">Quản lý chi tiết lương cứng, lương sản phẩm và trạng thái thanh toán.</p>
                        </div>
                        <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 text-gray-500 hover:text-gray-800 transition-colors">
                            <XMarkIcon className="h-6 w-6" />
                        </button>
                    </div>

                    {/* Summary Cards */}
                    <div className="p-6 bg-gray-50 dark:bg-gray-900/50 grid grid-cols-1 md:grid-cols-3 gap-6 border-b border-gray-200 dark:border-gray-700">
                        <StatCard
                            label="Tổng Quỹ Lương (Phải trả)"
                            value={`${grandTotals.due.toLocaleString('vi-VN')} đ`}
                            colorClass="border-blue-500 text-blue-600 bg-blue-50"
                            icon={<BanknotesIcon className="h-6 w-6 text-blue-600" />}
                        />
                        <StatCard
                            label="Đã Thanh toán"
                            value={`${grandTotals.paid.toLocaleString('vi-VN')} đ`}
                            colorClass="border-green-500 text-green-600 bg-green-50"
                            icon={<CheckBadgeIcon className="h-6 w-6 text-green-600" />}
                        />
                        <StatCard
                            label="Còn Nợ (Cần chi)"
                            value={`${grandTotals.remaining.toLocaleString('vi-VN')} đ`}
                            colorClass="border-red-500 text-red-600 bg-red-50"
                            icon={<ClockIcon className="h-6 w-6 text-red-600" />}
                        />
                    </div>

                    {/* Main Table */}
                    <div className="flex-grow overflow-x-auto bg-white dark:bg-gray-800 p-0">
                        <table className="w-full text-sm text-left text-gray-600 dark:text-gray-300">
                            <thead className="text-xs uppercase bg-gray-100 dark:bg-gray-700 text-gray-500 font-bold sticky top-0 z-10 shadow-sm">
                                <tr>
                                    <th className="px-6 py-4 whitespace-nowrap">Nhân viên</th>
                                    <th className="px-6 py-4 text-right whitespace-nowrap">Lương Cứng</th>
                                    <th className="px-6 py-4 text-right whitespace-nowrap">Phụ Cấp</th>
                                    <th className="px-6 py-4 text-right whitespace-nowrap">Lương SP</th>
                                    <th className="px-6 py-4 text-right whitespace-nowrap">Thưởng/Phạt</th>
                                    <th className="px-6 py-4 text-right bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200 whitespace-nowrap">Tổng Phải Trả</th>
                                    <th className="px-6 py-4 text-right text-green-600 whitespace-nowrap">Đã Trả</th>
                                    <th className="px-6 py-4 text-right text-red-600 whitespace-nowrap">Còn Lại</th>
                                    <th className="px-6 py-4 text-center whitespace-nowrap">Trạng thái / Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                {processedDetails.map(staff => {
                                    const staffProfile = staffList.find(s => s.id === staff.staffId);

                                    return (
                                        <tr key={staff.staffId} className="hover:bg-blue-50 dark:hover:bg-blue-900/10 transition-colors group">
                                            <td className="px-6 py-4 font-bold text-gray-800 dark:text-white flex items-center gap-3 whitespace-nowrap">
                                                <img
                                                    src={staffProfile?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(staff.staffName)}&background=random`}
                                                    alt={staff.staffName}
                                                    className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm"
                                                />
                                                {staff.staffName}
                                            </td>
                                            <td className="px-6 py-4 text-right font-mono whitespace-nowrap">{staff.baseSalary.toLocaleString('vi-VN')}</td>
                                            <td className="px-6 py-4 text-right font-mono whitespace-nowrap">{staff.allowance.toLocaleString('vi-VN')}</td>
                                            <td className="px-6 py-4 text-right font-mono whitespace-nowrap">
                                                <button
                                                    onClick={() => handleViewProductSalary(staff)}
                                                    className={`font-semibold hover:underline decoration-blue-400 decoration-2 underline-offset-2 ${staff.productSalaryTotal > 0 ? 'text-blue-600' : 'text-gray-400 cursor-default no-underline'}`}
                                                    disabled={staff.productSalaryTotal === 0}
                                                >
                                                    {staff.productSalaryTotal.toLocaleString('vi-VN')}
                                                </button>
                                            </td>
                                            <td className={`px-6 py-4 text-right font-mono whitespace-nowrap ${staff.adjustmentTotal < 0 ? 'text-red-500' : (staff.adjustmentTotal > 0 ? 'text-green-600' : 'text-gray-400')}`}>
                                                {staff.adjustmentTotal !== 0 ? (staff.adjustmentTotal > 0 ? '+' : '') + staff.adjustmentTotal.toLocaleString('vi-VN') : '-'}
                                            </td>
                                            <td className="px-6 py-4 text-right font-mono font-bold text-blue-800 bg-blue-50/50 dark:bg-blue-900/10 dark:text-blue-300 whitespace-nowrap">
                                                {staff.totalDue.toLocaleString('vi-VN')}
                                            </td>
                                            <td className="px-6 py-4 text-right font-mono text-green-600 font-medium whitespace-nowrap">
                                                {staff.totalPaid > 0 ? staff.totalPaid.toLocaleString('vi-VN') : '-'}
                                            </td>
                                            <td className="px-6 py-4 text-right font-mono text-red-600 font-bold whitespace-nowrap">
                                                {staff.remaining > 0 ? staff.remaining.toLocaleString('vi-VN') : '-'}
                                            </td>
                                            <td className="px-6 py-4 text-center whitespace-nowrap">
                                                {staff.isFullyPaid ? (
                                                    <div className="flex flex-col items-center">
                                                        <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold border border-green-200 flex items-center gap-1">
                                                            <CheckBadgeIcon className="h-3 w-3" /> Đã thanh toán
                                                        </span>
                                                        {staff.lastPaymentDate && (
                                                            <span className="text-[10px] text-gray-400 mt-1">
                                                                {new Date(staff.lastPaymentDate).toLocaleDateString('vi-VN')}
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <button
                                                        onClick={() => handleOpenPayment(staff, staff.remaining, staff.totalDue)}
                                                        className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-xs font-bold shadow-sm transition-all transform active:scale-95 flex items-center gap-2 mx-auto"
                                                    >
                                                        <BanknotesIcon className="h-4 w-4" /> Thanh toán
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Footer */}
                    <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 flex justify-end">
                        <button type="button" onClick={onClose} className="px-8 py-3 rounded-lg text-sm font-bold bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 shadow-sm transition-colors">
                            Đóng
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
};

export default SalaryPaymentDetailModal;
