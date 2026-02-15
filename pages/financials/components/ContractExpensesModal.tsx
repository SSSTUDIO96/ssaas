
import React, { useState, useMemo } from 'react';
import { Expense, ExpenseCategory, Contract, Staff } from '../../../types';
import { useContracts, usePersonnel } from '../../../contexts/AppContext';
import CurrencyInput from '../../../components/CurrencyInput';
import SmartSearchSelect from '../../../components/SmartSearchSelect';
import { getVietnamDateString } from '../../../utils/dateUtils';

const EXPENSE_CATEGORIES: ExpenseCategory[] = ['Ăn uống', 'Sửa chữa', 'Quà tặng', 'Vận chuyển', 'Marketing', 'Vật tư', 'Thuê ngoài', 'Khác'];

interface ContractExpensesModalProps {
    isOpen: boolean;
    onClose: () => void;
    contractId: string;
}

const ContractExpensesModal: React.FC<ContractExpensesModalProps> = ({ isOpen, onClose, contractId }) => {
    const { expenses, addExpense, deleteExpense } = useContracts();
    const { staffList } = usePersonnel();
    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState<ExpenseCategory>('Khác');
    const [description, setDescription] = useState('');
    const [payerId, setPayerId] = useState('');

    const contractExpenses = useMemo(() => {
        return expenses.filter(e => e.contractId === contractId);
    }, [expenses, contractId]);

    if (!isOpen) return null;

    const resetForm = () => {
        setAmount('');
        setCategory('Khác');
        setDescription('');
        setPayerId('');
    };

    const handleAdd = (e: React.FormEvent) => {
        e.preventDefault();
        if (!amount || !description || !payerId) {
            alert('Vui lòng nhập số tiền, mô tả và người thanh toán.');
            return;
        }

        const numAmount = Number(amount);

        addExpense({
            date: getVietnamDateString(),
            amount: numAmount,
            category,
            description,
            payerId: Number(payerId),
            contractId,
            status: 'Đã thanh toán',
            totalAmount: numAmount,
            paidAmount: numAmount,
            remainingAmount: 0
        });
        resetForm();
    };

    const staffOptions = useMemo(() => staffList.map(s => ({
        value: String(s.id),
        label: `${s.name} (${s.team})`
    })), [staffList]);

    const inputClass = "block w-full rounded-md border-app bg-app-bg shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-xl" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-app">
                    <h3 className="text-xl font-bold text-app-primary">Quản lý Chi phí Hợp đồng: {contractId}</h3>
                </div>
                <div className="p-6 max-h-[70vh] overflow-y-auto">
                    {/* List of expenses */}
                    <div className="space-y-2 mb-4">
                        <h4 className="text-sm font-semibold">Chi phí đã ghi nhận</h4>
                        {contractExpenses.length > 0 ? (
                            contractExpenses.map(exp => (
                                <div key={exp.id} className="flex justify-between items-center p-2 bg-app-bg rounded-md">
                                    <div>
                                        <p className="font-medium text-app-primary">{exp.description} <span className="text-xs text-app-secondary">({exp.category})</span></p>
                                        <p className="text-xs text-app-secondary">{new Date(exp.date).toLocaleDateString('vi-VN')}</p>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <p className="font-mono text-red-500">{exp.amount.toLocaleString('vi-VN')} đ</p>
                                        <button onClick={() => deleteExpense(exp.id)} className="text-red-500 hover:text-red-700">×</button>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <p className="text-sm text-app-secondary italic">Chưa có chi phí nào.</p>
                        )}
                    </div>
                    {/* Add new expense form */}
                    <form onSubmit={handleAdd} className="pt-4 border-t border-app space-y-4">
                        <h4 className="text-sm font-semibold">Thêm chi phí mới</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div><label className={labelClass}>Số tiền (VND) *</label><CurrencyInput value={amount} onChange={setAmount} /></div>
                            <div>
                                <label className={labelClass}>Hạng mục *</label>
                                <select value={category} onChange={e => setCategory(e.target.value as ExpenseCategory)} className={inputClass}>
                                    {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>
                        </div>
                        <div>
                            <label className={labelClass}>Mô tả chi tiết *</label>
                            <input type="text" value={description} onChange={e => setDescription(e.target.value)} className={inputClass} placeholder="VD: Tiền ăn trưa cho ekip..." required />
                        </div>
                        <div>
                            <label className={labelClass}>Người thanh toán *</label>
                            <SmartSearchSelect options={staffOptions} value={payerId} onChange={setPayerId} placeholder="Chọn nhân viên..." />
                        </div>
                        <div className="text-right">
                            <button type="submit" className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)]">Thêm</button>
                        </div>
                    </form>
                </div>
                <div className="flex justify-end p-4 bg-app-bg/50 border-t border-app">
                    <button type="button" onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 dark:bg-gray-600 hover:bg-gray-300">Đóng</button>
                </div>
            </div>
        </div>
    );
};

export default ContractExpensesModal;
