


import React, { useState, useMemo, useRef } from 'react';
import { Withdrawal } from '../../../types';
import CurrencyInput from '../../../components/CurrencyInput';
import { getVietnamDateString } from '../../../utils/dateUtils';
import { CameraIcon, CheckBadgeIcon, ExclamationTriangleIcon, BanknotesIcon, ClockIcon, CalendarDaysIcon, CreditCardIcon } from '../../contracts/components/shared/Icons';
import { useFinancialOverview } from '../hooks/useFinancialOverview';
import { uploadImage } from '../../../services/uploadService';

interface WithdrawalManagementProps {
    withdrawals: Withdrawal[];
    onAddWithdrawal: (withdrawal: Omit<Withdrawal, 'id'>) => void;
    previousMonthProfit: number;
}

const WithdrawalManagement: React.FC<WithdrawalManagementProps> = ({ withdrawals, onAddWithdrawal, previousMonthProfit }) => {
    const [amount, setAmount] = useState('');
    const [notes, setNotes] = useState('');
    const [method, setMethod] = useState<'Tiền mặt' | 'Chuyển khoản'>('Tiền mặt');
    const [proofImageUrl, setProofImageUrl] = useState<string | null>(null);

    // State for filtering withdrawal history
    const [filterType, setFilterType] = useState<'month' | 'range' | 'all'>('all');
    const [selectedMonth, setSelectedMonth] = useState(() => {
        const today = new Date();
        return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    });

    const fileInputRef = useRef<HTMLInputElement>(null);
    const cameraInputRef = useRef<HTMLInputElement>(null);

    // Get closing balance from financial overview
    const overview = useFinancialOverview({ selectedDate: new Date() });
    const closingBalance = overview.kpis?.closingBalance || 0;
    const closingCash = overview.kpis?.closingCash || 0;
    const closingTransfer = overview.kpis?.closingTransfer || 0;

    // 1. Tính toán ngân sách rút tiền (Ví dụ: 50% Lợi nhuận tháng trước)
    // Nếu tháng trước lỗ (lợi nhuận < 0), ngân sách = 0
    const withdrawalBudgetFromProfit = useMemo(() => {
        return previousMonthProfit > 0 ? previousMonthProfit * 0.5 : 0;
    }, [previousMonthProfit]);

    const currentMonthDate = new Date();
    const currentMonth = currentMonthDate.getMonth();
    const currentYear = currentMonthDate.getFullYear();

    // 2. Tính tổng tiền đã rút trong tháng này
    const withdrawnThisMonth = useMemo(() => {
        return withdrawals
            .filter(w => {
                const wDate = new Date(w.date);
                return wDate.getMonth() === currentMonth && wDate.getFullYear() === currentYear;
            })
            .reduce((sum, w) => sum + w.amount, 0);
    }, [withdrawals, currentMonth, currentYear]);

    // Hạn mức rút: MIN(50% LN tháng trước, số dư thực tế theo hình thức)
    const maxWithdrawable = useMemo(() => {
        const budgetRemaining = Math.max(0, withdrawalBudgetFromProfit - withdrawnThisMonth);
        const balanceByMethod = method === 'Tiền mặt' ? closingCash : closingTransfer;
        // Hạn mức = min(ngân sách còn lại, số dư theo hình thức)
        return Math.max(0, Math.min(budgetRemaining, balanceByMethod));
    }, [withdrawalBudgetFromProfit, withdrawnThisMonth, method, closingCash, closingTransfer]);

    const remainingBudget = Math.max(0, withdrawalBudgetFromProfit - withdrawnThisMonth);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const numAmount = Number(amount);

        if (numAmount <= 0) {
            alert('Vui lòng nhập số tiền hợp lệ.');
            return;
        }

        // Validation: Không cho rút quá hạn mức
        if (numAmount > maxWithdrawable) {
            alert(`Số tiền rút vượt quá hạn mức cho phép (${maxWithdrawable.toLocaleString('vi-VN')} đ). Vui lòng rút ít hơn.`);
            return;
        }

        if (!proofImageUrl) {
            alert('Vui lòng tải lên minh chứng rút tiền (UNC/Biên lai chuyển khoản).');
            return;
        }

        // Mặc định ngày rút là hôm nay
        const withdrawalDate = getVietnamDateString();

        onAddWithdrawal({
            date: withdrawalDate,
            amount: numAmount,
            notes: notes || 'Rút lợi nhuận',
            method: method,
            proofImageUrl: proofImageUrl || undefined
        });

        // Reset form
        setAmount('');
        setNotes('');
        setProofImageUrl(null);
        alert("Đã tạo phiếu rút tiền thành công!");
    };

    const [uploading, setUploading] = useState(false);
    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setUploading(true);
            try {
                const url = await uploadImage(e.target.files[0], 'payments');
                setProofImageUrl(url);
            } catch (error) {
                console.error('Upload failed:', error);
                alert('Upload ảnh thất bại. Vui lòng thử lại.');
            } finally {
                setUploading(false);
            }
        }
    };

    const filteredWithdrawals = useMemo(() => {
        let filtered = withdrawals;
        switch (filterType) {
            case 'month':
                const [year, month] = selectedMonth.split('-').map(Number);
                filtered = withdrawals.filter(w => {
                    const d = new Date(w.date);
                    return d.getFullYear() === year && d.getMonth() + 1 === month;
                });
                break;
            case 'all':
            default:
                break;
        }
        return filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [withdrawals, filterType, selectedMonth]);

    const totalWithdrawnInPeriod = useMemo(() => {
        return filteredWithdrawals.reduce((sum, w) => sum + w.amount, 0);
    }, [filteredWithdrawals]);

    const inputClass = "block w-full rounded-md border-app bg-app-bg shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";

    return (
        <div className="space-y-6">
            <h3 className="text-xl font-semibold text-app-primary">Quản lý Rút tiền & Phân chia Lợi nhuận</h3>
            <p className="text-sm text-app-secondary italic">
                * Lưu ý: Tiền rút này sẽ trừ vào Số dư thực tế (Cash Balance) nhưng không tính vào Chi phí vận hành của Studio.
            </p>

            {/* STATS CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-4 bg-app-card rounded-lg shadow border-l-4 border-blue-500">
                    <p className="text-xs text-app-secondary uppercase font-bold">Lợi nhuận tháng trước</p>
                    <p className="text-2xl font-bold text-blue-600">{(previousMonthProfit || 0).toLocaleString('vi-VN')} đ</p>
                </div>
                <div className="p-4 bg-app-card rounded-lg shadow border-l-4 border-green-500">
                    <p className="text-xs text-app-secondary uppercase font-bold">Ngân sách được rút (50%)</p>
                    <p className="text-2xl font-bold text-green-600">{(withdrawalBudgetFromProfit || 0).toLocaleString('vi-VN')} đ</p>
                    <p className="text-[10px] text-app-secondary mt-1">Đã rút tháng này: <strong className="text-red-500">{withdrawnThisMonth.toLocaleString('vi-VN')} đ</strong></p>
                </div>
                <div className="p-4 bg-app-card rounded-lg shadow border-l-4 border-purple-500">
                    <p className="text-xs text-app-secondary uppercase font-bold">Số dư thực tế hiện tại</p>
                    <p className="text-2xl font-bold text-purple-600">{(closingBalance || 0).toLocaleString('vi-VN')} đ</p>
                    <div className="flex gap-3 text-[10px] mt-1">
                        <span>💵 TM: <strong className="text-yellow-600">{closingCash.toLocaleString('vi-VN')} đ</strong></span>
                        <span>🏦 CK: <strong className="text-blue-600">{closingTransfer.toLocaleString('vi-VN')} đ</strong></span>
                    </div>
                </div>
            </div>

            {/* Hạn mức rút hiện tại */}
            <div className="bg-orange-50 dark:bg-orange-900/10 p-4 rounded-lg border border-orange-200 dark:border-orange-800">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-xs text-orange-700 dark:text-orange-300 uppercase font-bold">Hạn mức rút còn lại (theo hình thức: {method})</p>
                        <p className="text-2xl font-bold text-orange-600">{maxWithdrawable.toLocaleString('vi-VN')} đ</p>
                    </div>
                    <div className="text-right text-[10px] text-app-secondary space-y-0.5">
                        <p>Ngân sách còn: <strong>{remainingBudget.toLocaleString('vi-VN')} đ</strong></p>
                        <p>Số dư {method === 'Tiền mặt' ? '💵 TM' : '🏦 CK'}: <strong>{(method === 'Tiền mặt' ? closingCash : closingTransfer).toLocaleString('vi-VN')} đ</strong></p>
                        <p className="italic text-orange-600">= Min(Ngân sách, Số dư)</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* FORM RÚT TIỀN */}
                <div className="bg-app-card p-6 rounded-lg border border-app shadow-sm h-fit">
                    <h4 className="font-bold text-lg text-app-primary mb-4 flex items-center gap-2">
                        <BanknotesIcon className="h-5 w-5 text-green-600" /> Tạo lệnh rút tiền
                    </h4>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {/* Hình thức rút */}
                        <div>
                            <label className={labelClass}>Hình thức rút</label>
                            <div className="grid grid-cols-2 gap-3 mt-1">
                                <label className={`flex flex-col items-center justify-center p-3 rounded-lg border-2 cursor-pointer transition-all ${method === 'Tiền mặt' ? 'bg-green-50 border-green-500 text-green-700 ring-1 ring-green-500 shadow-sm' : 'border-gray-200 hover:bg-gray-50'}`}>
                                    <input type="radio" checked={method === 'Tiền mặt'} onChange={() => setMethod('Tiền mặt')} className="hidden" />
                                    <BanknotesIcon className="h-6 w-6 mb-1" />
                                    <span className="text-xs font-bold">💵 Tiền mặt</span>
                                    <span className="text-[10px] text-app-secondary mt-1">Dư: {closingCash.toLocaleString('vi-VN')} đ</span>
                                </label>
                                <label className={`flex flex-col items-center justify-center p-3 rounded-lg border-2 cursor-pointer transition-all ${method === 'Chuyển khoản' ? 'bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500 shadow-sm' : 'border-gray-200 hover:bg-gray-50'}`}>
                                    <input type="radio" checked={method === 'Chuyển khoản'} onChange={() => setMethod('Chuyển khoản')} className="hidden" />
                                    <CreditCardIcon className="h-6 w-6 mb-1" />
                                    <span className="text-xs font-bold">🏦 Chuyển khoản</span>
                                    <span className="text-[10px] text-app-secondary mt-1">Dư: {closingTransfer.toLocaleString('vi-VN')} đ</span>
                                </label>
                            </div>
                        </div>

                        <div>
                            <label className={labelClass}>Số tiền cần rút</label>
                            <CurrencyInput
                                value={String(amount)}
                                onChange={setAmount}
                                placeholder={`Tối đa: ${(maxWithdrawable || 0).toLocaleString('vi-VN')}`}
                                className={`font-bold text-lg text-orange-600 ${inputClass}`}
                            />
                            {Number(amount) > maxWithdrawable && (
                                <p className="text-xs text-red-500 mt-1 font-medium">
                                    ⚠️ Vượt quá hạn mức! (Max: {maxWithdrawable.toLocaleString('vi-VN')} đ)
                                </p>
                            )}
                            {Number(amount) > 0 && Number(amount) <= maxWithdrawable && (
                                <p className="text-xs text-green-600 mt-1">
                                    ✅ Số dư {method === 'Tiền mặt' ? 'TM' : 'CK'} sau rút: {((method === 'Tiền mặt' ? closingCash : closingTransfer) - Number(amount)).toLocaleString('vi-VN')} đ
                                </p>
                            )}
                        </div>
                        <div>
                            <label className={labelClass}>Ghi chú / Lý do</label>
                            <input type="text" value={notes} onChange={e => setNotes(e.target.value)} placeholder="VD: Rút lợi nhuận tháng 10, Ứng trước..." className={inputClass} required />
                        </div>

                        {/* Proof Image Upload */}
                        <div>
                            <label className={labelClass}>Minh chứng (UNC/Biên lai) <span className="text-red-500">*</span></label>

                            {!proofImageUrl && (
                                <div className="flex items-center gap-2 mb-2 text-xs text-red-500 font-medium bg-red-50 p-2 rounded">
                                    <ExclamationTriangleIcon className="h-4 w-4" />
                                    <span>Vui lòng tải ảnh xác thực giao dịch chuyển tiền</span>
                                </div>
                            )}

                            <div className="flex items-center gap-4">
                                <input type="file" ref={cameraInputRef} onChange={handleFileChange} accept="image/*" capture="environment" className="hidden" />
                                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
                                <button type="button" onClick={() => cameraInputRef.current?.click()} className="text-sm px-3 py-2 border rounded-md bg-white hover:bg-gray-100 dark:bg-gray-700 dark:hover:bg-gray-600 border-app flex items-center gap-1 shadow-sm transition-colors">
                                    <CameraIcon className="h-4 w-4" /> Chụp ảnh
                                </button>
                                <button type="button" onClick={() => fileInputRef.current?.click()} className="text-sm px-3 py-2 border rounded-md bg-white hover:bg-gray-100 dark:bg-gray-700 dark:hover:bg-gray-600 border-app shadow-sm transition-colors">
                                    Tải ảnh lên
                                </button>
                                {proofImageUrl && (
                                    <div className="relative group">
                                        <img src={proofImageUrl} alt="Proof" className="h-12 w-12 object-cover rounded-md border border-green-300" />
                                        <div className="absolute -top-2 -right-2 bg-green-500 text-white rounded-full p-0.5 shadow-sm">
                                            <CheckBadgeIcon className="h-3 w-3" />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="text-right pt-4 border-t border-app">
                            <button
                                type="submit"
                                disabled={!proofImageUrl || Number(amount) <= 0 || Number(amount) > maxWithdrawable}
                                className={`px-6 py-2.5 rounded-lg text-sm font-bold text-white transition-all shadow-md transform active:scale-95 ${!proofImageUrl || Number(amount) <= 0 || Number(amount) > maxWithdrawable
                                    ? 'bg-gray-400 cursor-not-allowed'
                                    : 'bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)]'
                                    }`}
                            >
                                Xác nhận Rút
                            </button>
                        </div>
                    </form>
                </div>

                {/* LỊCH SỬ RÚT TIỀN */}
                <div className="bg-app-card p-6 rounded-lg border border-app flex flex-col h-[500px]">
                    <div className="flex justify-between items-center mb-4 border-b border-app pb-2">
                        <h4 className="font-semibold text-lg text-app-primary flex items-center gap-2">
                            <ClockIcon className="h-5 w-5 text-gray-500" /> Lịch sử Rút tiền
                        </h4>
                        <div className="text-right">
                            <p className="text-xs text-app-secondary">Tổng đã rút</p>
                            <p className="font-bold text-lg text-red-500">{(totalWithdrawnInPeriod || 0).toLocaleString('vi-VN')} đ</p>
                        </div>
                    </div>

                    <div className="mb-4 flex gap-2">
                        <select
                            value={filterType}
                            onChange={e => setFilterType(e.target.value as any)}
                            className="text-xs p-1.5 rounded border border-app bg-app-bg"
                        >
                            <option value="all">Tất cả</option>
                            <option value="month">Theo tháng</option>
                        </select>
                        {filterType === 'month' && (
                            <input
                                type="month"
                                value={selectedMonth}
                                onChange={e => setSelectedMonth(e.target.value)}
                                className="text-xs p-1.5 rounded border border-app bg-app-bg"
                            />
                        )}
                    </div>

                    <div className="space-y-2 flex-grow overflow-y-auto pr-1">
                        {filteredWithdrawals.length > 0 ? filteredWithdrawals.map(w => (
                            <div key={w.id} className="flex justify-between items-start p-3 bg-app-bg rounded-md border border-app hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                                <div className="space-y-1">
                                    <p className="font-bold text-app-primary text-sm">{w.notes}</p>
                                    <p className="text-xs text-app-secondary flex items-center gap-1">
                                        <CalendarDaysIcon className="h-3 w-3" />
                                        {new Date(w.date).toLocaleDateString('vi-VN')}
                                        {w.method && (
                                            <span className={`ml-2 px-1.5 py-0.5 rounded text-[10px] font-bold ${w.method === 'Tiền mặt' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                                                {w.method === 'Tiền mặt' ? '💵 TM' : '🏦 CK'}
                                            </span>
                                        )}
                                    </p>
                                    {w.proofImageUrl && (
                                        <a href={w.proofImageUrl} target="_blank" rel="noreferrer" className="text-[10px] text-blue-500 hover:underline inline-flex items-center gap-1 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                                            <CameraIcon className="h-3 w-3" /> Xem chứng từ
                                        </a>
                                    )}
                                </div>
                                <p className="font-mono font-bold text-red-600 text-sm">-{(w.amount || 0).toLocaleString('vi-VN')} đ</p>
                            </div>
                        )) : (
                            <div className="h-full flex flex-col items-center justify-center text-gray-400">
                                <BanknotesIcon className="h-10 w-10 mb-2 opacity-20" />
                                <p className="text-sm italic">Chưa có giao dịch rút tiền nào.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default WithdrawalManagement;