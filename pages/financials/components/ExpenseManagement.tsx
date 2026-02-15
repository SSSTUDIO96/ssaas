
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Expense, ExpenseCategory, Contract, Staff, ExpensePayment } from '../../../types';
import { useContracts, usePersonnel } from '../../../contexts/AppContext';
import { useAuth } from '../../../contexts/AuthContext';
import CurrencyInput from '../../../components/CurrencyInput';
import SmartSearchSelect from '../../../components/SmartSearchSelect';
import { getVietnamDateString } from '../../../utils/dateUtils';
import { CameraIcon, CheckBadgeIcon, ClockIcon, ExclamationTriangleIcon, XMarkIcon, QrCodeIcon, CreditCardIcon, BanknotesIcon, TruckIcon } from '../../contracts/components/shared/Icons';
import PaymentModal from './PaymentModal';
import ImageDetailLightbox from '../../../components/ImageDetailLightbox'; // IMPORT LIGHTBOX
import { uploadImage } from '../../../services/uploadService';

// Constants
export const EXPENSE_CATEGORIES: ExpenseCategory[] = ['Ăn uống', 'Giải trí', 'Vận chuyển', 'Sửa chữa', 'Marketing', 'Quà tặng', 'Vật tư', 'Đầu tư', 'Thuê ngoài', 'Khác'];

export interface ExpenseModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: any) => void;
    contracts: Contract[];
    staffList: Staff[];
}

export const ExpenseModal: React.FC<ExpenseModalProps> = ({ isOpen, onClose, onSave, contracts, staffList }) => {
    // ... (Existing Form Content) ...
    const { user, checkPermission } = useAuth();
    const [date, setDate] = useState(getVietnamDateString());
    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState<ExpenseCategory>('Ăn uống');
    const [description, setDescription] = useState('');
    const [contractId, setContractId] = useState('');
    const [payerId, setPayerId] = useState('');
    const [initialPaid, setInitialPaid] = useState('');
    const [isFullyPaid, setIsFullyPaid] = useState(true);
    const [proofImageUrl, setProofImageUrl] = useState<string | null>(null);
    const [method, setMethod] = useState<'Tiền mặt' | 'Chuyển khoản (QR)' | 'Chuyển khoản (Thường)'>('Chuyển khoản (QR)');

    const fileInputRef = useRef<HTMLInputElement>(null);
    const cameraInputRef = useRef<HTMLInputElement>(null);

    const isManager = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);

    // Auto-set payerId to current user when modal opens
    useEffect(() => {
        if (isOpen) {
            if (user) setPayerId(String(user.id));
            setProofImageUrl(null); // Reset proof
            setAmount('');
            setInitialPaid('');
            setDescription('');
            setMethod('Chuyển khoản (QR)');
        }
    }, [isOpen, user]);

    // Handle Amount Change to auto-update Paid Amount if checked
    useEffect(() => {
        if (isFullyPaid) {
            setInitialPaid(amount);
        }
    }, [amount, isFullyPaid]);

    if (!isOpen) return null;

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        const numAmount = Number(amount);
        if (numAmount <= 0) {
            alert('Vui lòng nhập số tiền hợp lệ.');
            return;
        }

        if (!payerId) {
            alert('Vui lòng chọn người chi tiền.');
            return;
        }

        // Check proof if there is any payment made
        const paid = isFullyPaid ? numAmount : (Number(initialPaid) || 0);
        if (paid > 0 && !proofImageUrl) {
            alert('Vui lòng tải lên ảnh hóa đơn/chuyển khoản để xác thực chi phí (Bắt buộc).');
            return;
        }

        // Construct Data
        onSave({
            date,
            amount: numAmount,
            category,
            description,
            payerId: Number(payerId),
            contractId: contractId || undefined,
            initialPaid: paid,
            proofImageUrl: proofImageUrl || undefined,
            method: method // Pass Method
        });
        onClose();
    };

    const [uploading, setUploading] = useState(false);
    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setUploading(true);
            try {
                const url = await uploadImage(e.target.files[0], 'expenses');
                setProofImageUrl(url);
            } catch (error) {
                console.error('Upload failed:', error);
                alert('Upload ảnh thất bại. Vui lòng thử lại.');
            } finally {
                setUploading(false);
            }
        }
    };

    const contractOptions = contracts.map(c => ({ value: c.id, label: `${c.id} - ${c.customerInfo.name}` }));
    const staffOptions = staffList.map(s => ({ value: String(s.id), label: `${s.name} (${s.team})` }));

    const inputClass = "block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 text-gray-900 dark:text-white";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[80] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl w-full max-w-lg m-4" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSave}>
                    {/* ... (Existing Form Content) ... */}
                    <div className="p-5 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                        <h3 className="text-xl font-bold text-gray-800 dark:text-white">Thêm Chi Phí Mới</h3>
                        <button type="button" onClick={onClose}><XMarkIcon className="h-6 w-6 text-gray-400" /></button>
                    </div>
                    <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
                        <div className="space-y-2">
                            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">TỔNG CHI PHÍ (Hóa đơn)</label>
                            <div className="relative">
                                <CurrencyInput value={amount} onChange={setAmount} className="block w-full rounded-lg border-2 border-green-500 text-3xl font-bold text-green-600 p-3 text-right focus:ring-0 focus:border-green-600 bg-green-50 dark:bg-green-900/10" placeholder="0" required />
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-green-700 font-medium">VND</span>
                            </div>
                            <div className="flex items-center justify-between p-2 bg-gray-50 border border-gray-200 rounded mt-2">
                                <label className="flex items-center gap-2 text-sm cursor-pointer font-medium text-gray-700">
                                    <input type="checkbox" checked={isFullyPaid} onChange={e => setIsFullyPaid(e.target.checked)} className="h-4 w-4 text-green-600 rounded" />
                                    <span>Đã thanh toán đủ</span>
                                </label>
                                {!isFullyPaid && (<div className="w-32"><CurrencyInput value={initialPaid} onChange={setInitialPaid} className="h-8 text-sm p-1 border rounded text-right" placeholder="Đã trả..." /></div>)}
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className={labelClass}>Ngày chi</label><input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputClass} required /></div>
                            <div><label className={labelClass}>Hạng mục</label><select value={category} onChange={e => setCategory(e.target.value as ExpenseCategory)} className={inputClass}>{EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                        </div>
                        <div><label className={labelClass}>Mô tả chi tiết</label><input type="text" value={description} onChange={e => setDescription(e.target.value)} className={inputClass} required placeholder="VD: Mua văn phòng phẩm..." /></div>

                        {/* Standardized Payment Method UI */}
                        <div>
                            <label className={labelClass}>Hình thức thanh toán</label>
                            <div className="grid grid-cols-3 gap-2 mt-1">
                                <label className={`flex flex-col items-center justify-center p-2 rounded-lg border cursor-pointer transition-all ${method === 'Chuyển khoản (QR)' ? 'bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500' : 'border-gray-200 hover:bg-gray-50'}`}>
                                    <input type="radio" checked={method === 'Chuyển khoản (QR)'} onChange={() => setMethod('Chuyển khoản (QR)')} className="hidden" />
                                    <QrCodeIcon className="h-5 w-5 mb-1" />
                                    <span className="text-[10px] font-bold text-center">QR Code</span>
                                </label>
                                <label className={`flex flex-col items-center justify-center p-2 rounded-lg border cursor-pointer transition-all ${method === 'Chuyển khoản (Thường)' ? 'bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500' : 'border-gray-200 hover:bg-gray-50'}`}>
                                    <input type="radio" checked={method === 'Chuyển khoản (Thường)'} onChange={() => setMethod('Chuyển khoản (Thường)')} className="hidden" />
                                    <CreditCardIcon className="h-5 w-5 mb-1" />
                                    <span className="text-[10px] font-bold text-center">CK Thường</span>
                                </label>
                                <label className={`flex flex-col items-center justify-center p-2 rounded-lg border cursor-pointer transition-all ${method === 'Tiền mặt' ? 'bg-green-50 border-green-500 text-green-700 ring-1 ring-green-500' : 'border-gray-200 hover:bg-gray-50'}`}>
                                    <input type="radio" checked={method === 'Tiền mặt'} onChange={() => setMethod('Tiền mặt')} className="hidden" />
                                    <BanknotesIcon className="h-5 w-5 mb-1" />
                                    <span className="text-[10px] font-bold text-center">Tiền mặt</span>
                                </label>
                            </div>
                        </div>

                        <div>
                            <label className={labelClass}>Người thanh toán</label>
                            {isManager ? (
                                <SmartSearchSelect options={staffOptions} value={payerId} onChange={setPayerId} placeholder="Chọn nhân viên..." className={inputClass} />
                            ) : (
                                <input type="text" value={user?.name} disabled className={`${inputClass} bg-gray-100 cursor-not-allowed`} />
                            )}
                        </div>

                        <div><label className={labelClass}>Gắn với HĐ (nếu có)</label><SmartSearchSelect options={contractOptions} value={contractId} onChange={setContractId} placeholder="Chọn hợp đồng..." className={inputClass} /></div>

                        <div className={`p-4 rounded-lg border-2 border-dashed ${!proofImageUrl ? 'border-red-300 bg-red-50 dark:bg-red-900/20' : 'border-green-300 bg-green-50 dark:bg-green-900/20'}`}>
                            <div className="flex justify-between items-center mb-2"><label className={`text-sm font-bold ${!proofImageUrl ? 'text-red-600' : 'text-green-600'}`}>Minh chứng chi tiêu (Bắt buộc) *</label>{proofImageUrl && <span className="text-xs text-green-600 bg-white px-2 py-0.5 rounded border border-green-200 flex items-center gap-1"><CheckBadgeIcon className="h-3 w-3" /> Đã tải</span>}</div>
                            <div className="flex items-center gap-4"><input type="file" ref={cameraInputRef} onChange={handleFileChange} accept="image/*" capture="environment" className="hidden" /><input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" /><button type="button" onClick={() => cameraInputRef.current?.click()} className="flex-1 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded text-sm font-medium hover:bg-gray-50 flex items-center justify-center gap-2"><CameraIcon className="h-4 w-4" /> Chụp ảnh</button><button type="button" onClick={() => fileInputRef.current?.click()} className="flex-1 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded text-sm font-medium hover:bg-gray-50">Tải ảnh lên</button></div>
                            {proofImageUrl && <div className="mt-3"><img src={proofImageUrl} alt="Proof" className="w-full h-40 object-cover rounded-md border border-gray-300" /></div>}
                        </div>
                    </div>
                    <div className="flex justify-end items-center p-5 bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 space-x-3 rounded-b-lg">
                        <button type="button" onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600">Hủy</button>
                        <button type="submit" disabled={!proofImageUrl && (isFullyPaid || (Number(initialPaid) > 0))} className={`px-6 py-2 rounded-lg text-sm font-bold text-white shadow-sm transition-colors ${(!proofImageUrl && (isFullyPaid || (Number(initialPaid) > 0))) ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}>Lưu Chi Phí</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// ... (ExpenseHistoryModal) ...
const ExpenseHistoryModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    expense: Expense;
    staffMap: Map<number, string>;
}> = ({ isOpen, onClose, expense, staffMap }) => {
    // Lightbox State
    const [lightboxImage, setLightboxImage] = useState<string | null>(null);
    const [lightboxTitle, setLightboxTitle] = useState<string>('');

    if (!isOpen) return null;

    // Handler to open lightbox
    const openLightbox = (url: string, title: string) => {
        setLightboxImage(url);
        setLightboxTitle(title);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[60] flex justify-center items-center p-4" onClick={onClose}>
            {/* LIGHTBOX */}
            {lightboxImage && (
                <ImageDetailLightbox
                    isOpen={!!lightboxImage}
                    onClose={() => setLightboxImage(null)}
                    imageUrl={lightboxImage}
                    title={lightboxTitle}
                    subtitle={`Chi tiết chứng từ`}
                    details={[]}
                />
            )}
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-lg m-4 flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-app">
                    <h3 className="text-lg font-bold text-app-primary">Lịch sử thanh toán chi tiết</h3>
                    <p className="text-sm text-app-secondary truncate">{expense.description}</p>
                </div>
                <div className="p-4 overflow-y-auto max-h-[60vh] space-y-3">
                    {expense.payments && expense.payments.map((p, idx) => (
                        <div key={idx} className="p-3 border border-app rounded bg-app-bg text-sm">
                            <div className="flex justify-between"><span className="font-bold text-green-600">+{p.amount.toLocaleString('vi-VN')} đ</span><span className="text-xs text-gray-500">{new Date(p.date).toLocaleDateString('vi-VN')}</span></div>
                            <div className="mt-1 flex justify-between items-start"><div className="text-xs text-app-secondary"><p>Người chi: <span className="font-semibold text-app-primary">{staffMap.get(p.payerId || 0) || 'N/A'}</span></p><p>Hình thức: <span className="font-medium">{p.method}</span></p></div></div>
                            {p.proofImageUrl && (
                                <div className="mt-2 text-right">
                                    <button
                                        onClick={() => openLightbox(p.proofImageUrl!, `Chứng từ - ${p.notes || 'Thanh toán'}`)}
                                        className="text-xs text-blue-500 hover:underline flex items-center justify-end gap-1 w-full"
                                    >
                                        <CameraIcon className="h-3 w-3" /> Xem ảnh
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
                <div className="p-3 border-t border-app flex justify-end"><button onClick={onClose} className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded text-sm">Đóng</button></div>
            </div>
        </div>
    );
}

// ExpenseManagement Component
interface ExpenseManagementProps {
    expenses: Expense[];
    contracts: Contract[];
    onAdd: (expense: any) => void;
    onDelete: (id: string) => void;
    onViewContract: (id: string) => void; // New Prop
}

const ExpenseManagement: React.FC<ExpenseManagementProps> = ({ expenses, contracts, onAdd, onDelete, onViewContract }) => {
    const { staffList } = usePersonnel();
    const { addExpense, addExpensePayment } = useContracts();
    const { user, checkPermission } = useAuth();

    // Filter State
    const [filterCategory, setFilterCategory] = useState('all');
    const [filterStatus, setFilterStatus] = useState('all');
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    // Modal States
    const [paymentModalData, setPaymentModalData] = useState<{ isOpen: boolean, expense: Expense | null }>({ isOpen: false, expense: null });
    const [historyModalData, setHistoryModalData] = useState<{ isOpen: boolean, expense: Expense | null }>({ isOpen: false, expense: null });

    const staffMap = useMemo(() => new Map<number, string>(staffList.map(s => [s.id, s.name])), [staffList]);

    const isManager = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);
    const viewerId = user?.id;

    const filteredExpenses = useMemo(() => {
        let filtered = expenses;
        if (!isManager && viewerId) { filtered = filtered.filter(e => e.payerId === viewerId); }
        if (filterCategory !== 'all') { filtered = filtered.filter(e => e.category === filterCategory); }
        if (filterStatus !== 'all') { if (filterStatus === 'debt') { filtered = filtered.filter(e => e.status !== 'Đã thanh toán'); } else { filtered = filtered.filter(e => e.status === filterStatus); } }
        if (startDate) { filtered = filtered.filter(e => new Date(e.date) >= new Date(startDate)); }
        if (endDate) { filtered = filtered.filter(e => new Date(e.date) <= new Date(endDate)); }
        return filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [expenses, filterCategory, filterStatus, startDate, endDate, isManager, viewerId]);

    const totalDebt = useMemo(() => filteredExpenses.reduce((sum, e) => sum + e.remainingAmount, 0), [filteredExpenses]);

    const handleSaveExpense = (data: any) => {
        // THIS IS WHERE WE CONSTRUCT THE PAYMENTS ARRAY
        const newExpenseData = {
            date: data.date,
            amount: data.amount,
            category: data.category,
            description: data.description,
            payerId: data.payerId,
            contractId: data.contractId,
            paidAmount: data.initialPaid,
            // CRITICAL FIX: Ensure payments array is populated
            payments: data.initialPaid > 0 ? [{
                id: `pay-${Date.now()}`,
                date: data.date,
                amount: data.initialPaid,
                method: data.method || 'Tiền mặt',
                payerId: data.payerId,
                proofImageUrl: data.proofImageUrl
            }] : [],
            status: data.initialPaid >= data.amount ? 'Đã thanh toán' : 'Thanh toán 1 phần',
            totalAmount: data.amount,
            remainingAmount: Math.max(0, data.amount - data.initialPaid)
        };
        onAdd(newExpenseData);
    };

    return (
        <div className="space-y-6">
            {isAddModalOpen && (<ExpenseModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} onSave={handleSaveExpense} contracts={contracts} staffList={staffList} />)}

            {paymentModalData.isOpen && paymentModalData.expense && (
                <PaymentModal
                    isOpen={paymentModalData.isOpen}
                    onClose={() => setPaymentModalData({ isOpen: false, expense: null })}
                    onSave={(details) => {
                        if (paymentModalData.expense) {
                            // CORRECT FIX: Use details.amount, NOT expense.remainingAmount
                            addExpensePayment(paymentModalData.expense.id, { ...details, amount: details.amount });
                        }
                        setPaymentModalData({ isOpen: false, expense: null });
                    }}
                    amount={paymentModalData.expense.remainingAmount}
                    title={`Thanh toán nợ: ${paymentModalData.expense.description}`}
                    defaultNote="Thanh toán phần còn lại"
                />
            )}

            {historyModalData.isOpen && historyModalData.expense && (<ExpenseHistoryModal isOpen={historyModalData.isOpen} onClose={() => setHistoryModalData({ isOpen: false, expense: null })} expense={historyModalData.expense} staffMap={staffMap} />)}

            <div className="flex flex-wrap justify-between items-center gap-4"><h3 className="text-xl font-semibold text-app-primary">Quản lý Chi phí</h3><button onClick={() => setIsAddModalOpen(true)} className="bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white font-bold py-2 px-4 rounded-lg shadow-md transition-colors">+ Thêm chi phí</button></div>

            {/* ... Filters & Table (Uses ActualExpenseList for unified view usually, but this is the management table) ... */}
            {/* To save space, assuming the rest of ExpenseManagement is rendering the table as per original, but now powered by correct data */}

            {/* Reusing existing table rendering for now, or replace with ActualExpenseList if unified view is preferred here too. 
                Keeping original table but ensuring it reflects data. */}
            <div className="bg-app-card rounded-lg border border-app overflow-x-auto shadow-sm">
                <table className="w-full text-sm text-left text-app-secondary">
                    <thead className="text-xs uppercase bg-app-bg/50">
                        <tr>
                            <th className="px-4 py-3">Ngày</th>
                            <th className="px-4 py-3">Mô tả</th>
                            <th className="px-4 py-3">Hạng mục</th>
                            <th className="px-4 py-3">Người tạo</th>
                            <th className="px-4 py-3 text-right">Tổng tiền</th>
                            <th className="px-4 py-3 text-right">Đã trả</th>
                            <th className="px-4 py-3 text-right text-red-600">Còn nợ</th>
                            <th className="px-4 py-3 text-center">Trạng thái</th>
                            <th className="px-4 py-3 text-center">Thao tác</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-app">
                        {filteredExpenses.map(exp => (
                            <tr key={exp.id} className="hover:bg-app-hover">
                                <td className="px-4 py-3">{new Date(exp.date).toLocaleDateString('vi-VN')}</td>
                                <td className="px-4 py-3">
                                    <p className="font-medium text-app-primary">{exp.description}</p>
                                    {exp.contractId && (
                                        <button
                                            onClick={() => onViewContract(exp.contractId!)}
                                            className="text-xs text-blue-500 hover:underline cursor-pointer font-mono"
                                        >
                                            HĐ: {exp.contractId}
                                        </button>
                                    )}
                                </td>
                                <td className="px-4 py-3"><span className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-xs">{exp.category}</span></td>
                                <td className="px-4 py-3">{staffMap.get(exp.payerId) || 'N/A'}</td>
                                <td className="px-4 py-3 text-right font-mono font-semibold">{(exp.totalAmount || exp.amount).toLocaleString('vi-VN')}</td>
                                <td className="px-4 py-3 text-right font-mono text-green-600">{(exp.paidAmount || exp.amount).toLocaleString('vi-VN')}</td>
                                <td className="px-4 py-3 text-right font-mono text-red-500 font-bold">{exp.remainingAmount > 0 ? exp.remainingAmount.toLocaleString('vi-VN') : '-'}</td>
                                <td className="px-4 py-3 text-center">
                                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${exp.status === 'Đã thanh toán' ? 'bg-green-100 text-green-700' : exp.status === 'Thanh toán 1 phần' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>{exp.status || 'Đã thanh toán'}</span>
                                </td>
                                <td className="px-4 py-3 text-center">
                                    <div className="flex items-center justify-end gap-2">
                                        {exp.remainingAmount > 0 && (<button onClick={() => setPaymentModalData({ isOpen: true, expense: exp })} className="text-xs bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700 font-bold whitespace-nowrap">Thanh toán</button>)}
                                        <button onClick={() => setHistoryModalData({ isOpen: true, expense: exp })} className="text-blue-500 hover:text-blue-700 p-1" title="Xem lịch sử"><ClockIcon className="h-4 w-4" /></button>
                                        <button onClick={() => onDelete(exp.id)} className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50" title="Xóa"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default ExpenseManagement;
