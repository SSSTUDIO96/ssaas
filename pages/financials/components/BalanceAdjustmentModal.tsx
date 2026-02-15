
import React, { useState } from 'react';
import CurrencyInput from '../../../components/CurrencyInput';
import { useAuth } from '../../../contexts/AuthContext';
import { useContracts } from '../../../contexts/AppContext';
import { useNotification } from '../../../contexts/NotificationContext';

interface BalanceAdjustmentModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentMonth: Date;
    currentOpeningBalance: number;
}

const BalanceAdjustmentModal: React.FC<BalanceAdjustmentModalProps> = ({ isOpen, onClose, currentMonth, currentOpeningBalance }) => {
    const { user, checkPermission } = useAuth();
    const { saveBalanceAdjustment } = useContracts();
    const { addNotification } = useNotification();

    const [cashAmount, setCashAmount] = useState(0);
    const [transferAmount, setTransferAmount] = useState(0);
    const [reason, setReason] = useState('');

    // Only Director can edit
    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);

    if (!isOpen) return null;

    const monthKey = `${currentMonth.getFullYear()}-${currentMonth.getMonth() + 1}`;
    const monthLabel = `${currentMonth.getMonth() + 1}/${currentMonth.getFullYear()}`;
    const totalAmount = cashAmount + transferAmount;

    const fmt = (n: number) => n.toLocaleString('vi-VN');

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();

        if (!reason.trim()) {
            alert('Vui lòng nhập lý do/nguyên nhân điều chỉnh số dư.');
            return;
        }

        // Save with cash/transfer breakdown
        (saveBalanceAdjustment as any)(monthKey, totalAmount, reason, user?.name || 'Admin', cashAmount, transferAmount);

        // Send notification about balance change
        const oldTotal = currentOpeningBalance;
        const diff = totalAmount - oldTotal;
        addNotification({
            title: `Điều chỉnh Số Dư Đầu Kỳ - T${monthLabel}`,
            message: `${user?.name || 'Admin'} đã thay đổi số dư đầu kỳ.\n` +
                `💵 Tiền mặt: ${fmt(cashAmount)} đ\n` +
                `🏦 Chuyển khoản: ${fmt(transferAmount)} đ\n` +
                `📊 Tổng: ${fmt(totalAmount)} đ (${diff >= 0 ? '+' : ''}${fmt(diff)} đ)\n` +
                `📝 Lý do: ${reason}`,
            type: 'info',
            department: 'Chung',
            action: 'system',
        });

        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[100] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
                <div className="mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">
                    <h3 className="text-xl font-bold text-gray-800 dark:text-white">Điều chỉnh Số Dư Đầu Kỳ</h3>
                    <p className="text-sm text-gray-500">Tháng {monthLabel}</p>
                </div>

                {isDirector ? (
                    <form onSubmit={handleSave} className="space-y-4">
                        {/* Cash Amount */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                💵 Tiền mặt (VND)
                            </label>
                            <CurrencyInput
                                value={String(cashAmount)}
                                onChange={(val) => setCashAmount(Number(val))}
                                className={`w-full p-2 border rounded font-bold text-lg text-yellow-600 border-yellow-300 focus:ring-yellow-500`}
                                placeholder="0"
                            />
                        </div>

                        {/* Transfer Amount */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                🏦 Chuyển khoản (VND)
                            </label>
                            <CurrencyInput
                                value={String(transferAmount)}
                                onChange={(val) => setTransferAmount(Number(val))}
                                className={`w-full p-2 border rounded font-bold text-lg text-blue-600 border-blue-300 focus:ring-blue-500`}
                                placeholder="0"
                            />
                        </div>

                        {/* Total Display */}
                        <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg border border-purple-200 dark:border-purple-700">
                            <p className="text-sm text-gray-600 dark:text-gray-400">Tổng số dư đầu kỳ:</p>
                            <p className={`text-2xl font-bold ${totalAmount < 0 ? 'text-red-600' : 'text-purple-600'}`}>
                                {fmt(totalAmount)} đ
                            </p>
                            {currentOpeningBalance !== 0 && (
                                <p className="text-xs text-gray-500 mt-1">
                                    Trước đó: {fmt(currentOpeningBalance)} đ
                                    ({totalAmount - currentOpeningBalance >= 0 ? '+' : ''}{fmt(totalAmount - currentOpeningBalance)} đ)
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nguyên nhân điều chỉnh *</label>
                            <textarea
                                value={reason}
                                onChange={e => setReason(e.target.value)}
                                className="w-full p-2 border rounded text-sm bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                rows={3}
                                placeholder="VD: Nhập số dư từ sổ quỹ cũ, Điều chỉnh sai sót..."
                                required
                            />
                        </div>

                        <div className="bg-yellow-50 p-3 rounded border border-yellow-200 text-xs text-yellow-800">
                            Lưu ý: Hành động này sẽ được ghi lại và gửi thông báo. Số dư cuối kỳ sẽ thay đổi tương ứng.
                        </div>

                        <div className="flex justify-end gap-3 pt-2">
                            <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded text-sm font-medium text-gray-800">Hủy</button>
                            <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded text-sm font-bold text-white">Lưu điều chỉnh</button>
                        </div>
                    </form>
                ) : (
                    <div className="text-center py-4">
                        <p className="text-red-500 font-bold mb-2">Truy cập bị từ chối</p>
                        <p className="text-sm text-gray-600">Chỉ Giám đốc mới có quyền điều chỉnh số dư đầu kỳ.</p>
                        <button onClick={onClose} className="mt-4 px-4 py-2 bg-gray-200 rounded text-sm">Đóng</button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default BalanceAdjustmentModal;
