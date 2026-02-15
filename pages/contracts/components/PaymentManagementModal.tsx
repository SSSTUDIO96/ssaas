
import React, { useState, useMemo, useRef, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { Contract, PaymentHistoryEntry, EditHistoryRecord } from '../../../types';
import { usePersonnel, useSettings, useContracts } from '../../../contexts/AppContext'; // Import useContracts
import { useAuth } from '../../../contexts/AuthContext';
import CurrencyInput from '../../../components/CurrencyInput';
import SmartSearchSelect from '../../../components/SmartSearchSelect';
import { getVietnamDateString } from '../../../utils/dateUtils';
import { CameraIcon, CheckBadgeIcon, ExclamationTriangleIcon, XMarkIcon, TrashIcon, QrCodeIcon, CreditCardIcon, BanknotesIcon, ArrowPathIcon, CalendarDaysIcon, UserGroupIcon, ClockIcon } from './shared/Icons';
import { VIETNAM_BANKS } from '../../../constants';
import { removeDiacritics } from '../../../utils/textUtils';
import ImageDetailLightbox from '../../../components/ImageDetailLightbox';
import { uploadImage } from '../../../services/uploadService';


interface PaymentManagementModalProps {
    contract: Contract;
    isOpen: boolean;
    onClose: () => void;
    onUpdateContract: (contract: Contract) => void;
    suggestedAmount?: number; // Pre-fill amount from payment schedule
    suggestedNote?: string; // Pre-fill note from payment schedule
}

const formatDateForDisplay = (dateString: string) => {
    let dateObj;
    if (dateString.includes('T') || dateString.includes('Z')) {
        dateObj = new Date(dateString);
    } else {
        const [year, month, day] = dateString.split('-').map(Number);
        dateObj = new Date(year, month - 1, day);
    }
    return dateObj.toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' });
};

// Helper to display detailed timestamp for audit
const formatAuditTimestamp = (isoString?: string) => {
    if (!isoString) return '---';
    try {
        const date = new Date(isoString);
        return date.toLocaleString('vi-VN', {
            hour: '2-digit', minute: '2-digit', second: '2-digit',
            day: '2-digit', month: '2-digit', year: 'numeric'
        });
    } catch {
        return isoString;
    }
};


const PaymentManagementModal: React.FC<PaymentManagementModalProps> = ({ contract, isOpen, onClose, onUpdateContract, suggestedAmount, suggestedNote }) => {
    const { staffList } = usePersonnel();
    const { user, checkPermission } = useAuth();
    const { studioInfo } = useSettings();
    const { addExpense } = useContracts(); // Need addExpense

    const [amount, setAmount] = useState('');
    const [paymentDate, setPaymentDate] = useState(getVietnamDateString()); // New State for Date
    const [method, setMethod] = useState<'Tiền mặt' | 'Chuyển khoản (QR)' | 'Chuyển khoản (Thường)'>('Chuyển khoản (QR)');
    const [recipientId, setRecipientId] = useState<string>('');
    const [notes, setNotes] = useState('');
    const [proofImageUrl, setProofImageUrl] = useState<string | null>(null);

    // Lightbox State
    const [lightboxImage, setLightboxImage] = useState<string | null>(null);
    const [lightboxTitle, setLightboxTitle] = useState('');

    // Refund State
    const [isRefundMode, setIsRefundMode] = useState(false);

    // QR State
    const [qrBank, setQrBank] = useState('');
    const [qrAccount, setQrAccount] = useState('');
    const [qrName, setQrName] = useState('');

    const fileInputRef = useRef<HTMLInputElement>(null);
    const cameraInputRef = useRef<HTMLInputElement>(null);

    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);
    const userTeam = (isDirector ? 'Giám Đốc' : user?.team) || 'System';

    useEffect(() => {
        if (isOpen) {
            if (user) setRecipientId(String(user.id));
            // Use suggested amount if provided, otherwise empty
            if (suggestedAmount && suggestedAmount > 0) {
                setAmount(String(suggestedAmount));
            } else {
                setAmount('');
            }
            setPaymentDate(getVietnamDateString()); // Reset date to today
            setMethod('Chuyển khoản (QR)');
            setIsRefundMode(false);

            // Auto-calculate Note based on history and include Contract ID with dots
            const nextIndex = contract.paymentHistory.length + 1;
            // Use suggested note if provided, otherwise default format
            if (suggestedNote) {
                setNotes(suggestedNote);
            } else {
                setNotes(`${contract.id} TT DOT ${nextIndex}`);
            }

            setProofImageUrl(null);

            // Auto-fill Studio Bank Info if available
            if (studioInfo.bankAccount && studioInfo.bankAccount.bankName) {
                setQrBank(studioInfo.bankAccount.bankName);
                setQrAccount(studioInfo.bankAccount.accountNumber);
                setQrName(studioInfo.bankAccount.accountHolder);
            }
        }
    }, [isOpen, user, studioInfo, contract.paymentHistory.length, contract.id, suggestedAmount, suggestedNote]);

    const totalPaid = useMemo(() => contract.paymentHistory.reduce((sum, p) => sum + p.amount, 0), [contract.paymentHistory]);
    const remainingAmount = contract.finalAmount - totalPaid;

    const staffNameMap = useMemo(() => new Map(staffList.map(s => [s.id, s.name])), [staffList]);

    // QR Generation Logic
    const qrUrl = useMemo(() => {
        const numAmount = Number(amount);
        if (method !== 'Chuyển khoản (QR)' || !qrBank || !qrAccount || numAmount <= 0) return null;

        // Clean note but ALLOW DOTS for Contract ID
        const cleanNote = removeDiacritics(notes).replace(/[^a-zA-Z0-9 .\-_]/g, " ").trim().toUpperCase();

        const content = cleanNote.slice(0, 50);
        const addInfo = encodeURIComponent(content);
        const accName = encodeURIComponent(qrName);
        const bankCode = qrBank;

        return `https://img.vietqr.io/image/${bankCode}-${qrAccount}-compact2.png?amount=${numAmount}&addInfo=${addInfo}&accountName=${accName}`;
    }, [method, qrBank, qrAccount, qrName, amount, notes]);


    const resetForm = () => {
        setAmount('');
        setPaymentDate(getVietnamDateString());
        setMethod('Chuyển khoản (QR)');
        if (user) setRecipientId(String(user.id)); else setRecipientId('');

        const nextIndex = contract.paymentHistory.length + 2;
        setNotes(`${contract.id} TT DOT ${nextIndex}`);

        setProofImageUrl(null);
        setIsRefundMode(false);
    };

    const handleRefund = () => {
        // Auto-fill refund amount (absolute value of remaining)
        setAmount(Math.abs(remainingAmount).toString());
        setNotes(`HOAN TIEN ${contract.id}`);
        setIsRefundMode(true);
    };

    const handleConfirmTransaction = () => {
        const numAmount = Number(amount);
        if (numAmount <= 0 || !recipientId) {
            alert('Vui lòng nhập số tiền hợp lệ và chọn người thực hiện.');
            return;
        }

        if (!proofImageUrl) {
            alert('Vui lòng tải lên ảnh xác thực giao dịch (Bắt buộc).');
            return;
        }

        const methodString = method === 'Chuyển khoản (QR)' ? 'Chuyển khoản (QR)' : (method === 'Chuyển khoản (Thường)' ? 'Chuyển khoản' : 'Tiền mặt');
        // Use user selected date instead of "now" for record
        const recordDate = paymentDate || getVietnamDateString();

        // Exact timestamp for audit log
        const nowISO = new Date().toISOString();
        const createdBy = user?.name || 'Unknown';

        if (isRefundMode) {
            // --- REFUND LOGIC ---
            // 1. Create Expense (Money Out)
            const expenseDesc = `Hoàn tiền HĐ ${contract.id}: ${notes}`;
            addExpense({
                date: recordDate,
                amount: numAmount,
                category: 'Hoàn tiền',
                description: expenseDesc,
                payerId: Number(recipientId),
                status: 'Đã thanh toán',
                totalAmount: numAmount,
                paidAmount: numAmount,
                remainingAmount: 0,
                contractId: contract.id,
                sourceType: 'Manual',
                payments: [{
                    id: `pay-refund-${Date.now()}`,
                    date: recordDate,
                    amount: numAmount,
                    method: methodString,
                    payerId: Number(recipientId),
                    notes: notes,
                    proofImageUrl: proofImageUrl
                }]
            });

            // 2. Add Negative Payment to Contract (To balance totals)
            const refundPayment: PaymentHistoryEntry & { createdAt?: string; createdBy?: string } = {
                id: `refund-${Date.now()}`,
                date: recordDate,
                amount: -numAmount, // Negative to reduce totalPaid
                method: methodString,
                recipientId: Number(recipientId),
                notes: `(Hoàn tiền) ${notes}`,
                proofImageUrl: proofImageUrl,
                createdAt: nowISO,
                createdBy: createdBy
            };

            const newPaymentHistory = [...contract.paymentHistory, refundPayment];
            const historyRecord: EditHistoryRecord = {
                date: nowISO,
                user: createdBy,
                team: userTeam,
                field: 'Tài chính',
                oldValue: `Dư ${Math.abs(remainingAmount).toLocaleString()}đ`,
                newValue: `Hoàn trả ${numAmount.toLocaleString()}đ`
            };

            const updatedContract = {
                ...contract,
                paymentHistory: newPaymentHistory,
                editHistory: [...contract.editHistory, historyRecord]
            };
            onUpdateContract(updatedContract);

        } else {
            // --- NORMAL PAYMENT LOGIC ---
            const newPayment: PaymentHistoryEntry & { createdAt?: string; createdBy?: string } = {
                id: `payment-${Date.now()}`,
                date: recordDate,
                amount: numAmount,
                method: methodString,
                recipientId: Number(recipientId),
                notes: notes || (contract.paymentHistory.length === 0 ? 'Đặt cọc' : 'Thanh toán đợt'),
                proofImageUrl: proofImageUrl || undefined,
                createdAt: nowISO, // Store creation time for audit
                createdBy: createdBy // Store operator name
            };

            const newPaymentHistory = [...contract.paymentHistory, newPayment];
            const newRemainingAmount = contract.finalAmount - (totalPaid + numAmount);

            const historyRecord: EditHistoryRecord = {
                date: nowISO,
                user: createdBy,
                team: userTeam,
                field: 'Thanh toán',
                oldValue: '...',
                newValue: `Thêm: ${numAmount.toLocaleString('vi-VN')}đ (${methodString})`
            };

            const updatedContract = {
                ...contract,
                paymentHistory: newPaymentHistory,
                paymentSchedule: newRemainingAmount <= 0 ? [] : contract.paymentSchedule,
                editHistory: [...contract.editHistory, historyRecord]
            };
            onUpdateContract(updatedContract);
        }

        resetForm();
    };

    const handleDeletePayment = (paymentId: string) => {
        if (window.confirm('Bạn có chắc chắn muốn xóa lần thanh toán này?')) {
            const paymentToDelete = contract.paymentHistory.find(p => p.id === paymentId);

            const historyRecord: EditHistoryRecord = {
                date: new Date().toISOString(),
                user: user?.name || 'Unknown',
                team: userTeam,
                field: 'Thanh toán',
                oldValue: paymentToDelete ? `${paymentToDelete.amount.toLocaleString('vi-VN')}đ` : '...',
                newValue: 'Đã xóa'
            };

            const updatedContract = {
                ...contract,
                paymentHistory: contract.paymentHistory.filter(p => p.id !== paymentId),
                editHistory: [...contract.editHistory, historyRecord]
            };
            onUpdateContract(updatedContract);
        }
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

    // Open Lightbox Handler
    const openLightbox = (imageUrl: string, title: string) => {
        setLightboxImage(imageUrl);
        setLightboxTitle(title);
    };

    if (!isOpen) return null;

    const inputClass = "block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 text-gray-900 dark:text-white";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-[60] flex justify-center items-center p-4" onClick={onClose}>

            {/* LIGHTBOX COMPONENT */}
            {lightboxImage && (
                <ImageDetailLightbox
                    isOpen={!!lightboxImage}
                    onClose={() => setLightboxImage(null)}
                    imageUrl={lightboxImage}
                    title={lightboxTitle}
                    subtitle={`Hợp đồng: ${contract.id}`}
                    details={[]}
                />
            )}

            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-2xl h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="flex-shrink-0 flex justify-between items-center p-4 border-b border-app">
                    <h3 className="text-lg font-bold text-app-primary">Quản lý thanh toán: {contract.id}</h3>
                    <button onClick={onClose} className="text-app-secondary hover:text-app-primary"><XMarkIcon className="h-6 w-6" /></button>
                </div>

                {/* Body */}
                <div className="flex-grow p-6 space-y-6 overflow-y-auto">
                    {/* Summary */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="p-3 rounded-lg bg-app-card border-l-4 border-blue-500 shadow">
                            <p className="text-sm text-app-secondary">Tổng cộng</p>
                            <p className="font-bold text-xl text-blue-600 dark:text-blue-400">{contract.finalAmount.toLocaleString('vi-VN')} đ</p>
                        </div>
                        <div className="p-3 rounded-lg bg-app-card border-l-4 border-green-500 shadow">
                            <p className="text-sm text-app-secondary">Đã thanh toán</p>
                            <p className="font-bold text-xl text-green-600 dark:text-green-400">{totalPaid.toLocaleString('vi-VN')} đ</p>
                        </div>
                        <div className={`p-3 rounded-lg bg-app-card border-l-4 shadow ${remainingAmount < 0 ? 'border-purple-500' : 'border-red-500'}`}>
                            <p className="text-sm text-app-secondary">{remainingAmount < 0 ? 'Khách thừa' : 'Còn lại'}</p>
                            <p className={`font-bold text-xl ${remainingAmount < 0 ? 'text-purple-600' : 'text-red-500 dark:text-red-400'}`}>
                                {Math.abs(remainingAmount).toLocaleString('vi-VN')} đ
                            </p>
                        </div>
                    </div>

                    {/* History */}
                    <div>
                        <h4 className="font-semibold text-app-primary mb-2">Lịch sử thanh toán</h4>
                        <div className="space-y-3">
                            {contract.paymentHistory.length > 0 ? [...contract.paymentHistory].reverse().map((p: any, index) => (
                                <div key={p.id} className={`p-4 rounded-lg border shadow-sm flex flex-col gap-2 ${p.amount < 0 ? 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800' : 'bg-app-bg border-app dark:bg-gray-900/50'}`}>
                                    <div className="flex justify-between items-start">
                                        <div className="space-y-1">
                                            <p className={`font-bold text-lg ${p.amount < 0 ? 'text-red-600' : 'text-green-600 dark:text-green-400'}`}>
                                                {p.amount > 0 ? '+' : ''}{p.amount.toLocaleString('vi-VN')} đ
                                                {p.amount < 0 && <span className="text-xs font-normal text-gray-500 ml-2">(Hoàn tiền)</span>}
                                            </p>
                                            <p className="text-xs text-app-secondary">
                                                Ngày: {formatDateForDisplay(p.date)} | {p.method}
                                            </p>
                                            {p.notes && (
                                                <p className="text-sm text-app-secondary">
                                                    Ghi chú: <span className="italic">{p.notes}</span>
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex flex-col items-end gap-2">
                                            <button onClick={() => handleDeletePayment(p.id)} className="text-red-500 hover:text-red-700 p-1"><TrashIcon className="h-4 w-4" /></button>
                                            {p.proofImageUrl && (
                                                <button
                                                    onClick={() => openLightbox(p.proofImageUrl!, `Ảnh thanh toán - ${formatDateForDisplay(p.date)}`)}
                                                    className="text-xs text-blue-500 hover:underline flex items-center gap-1 bg-blue-50 px-2 py-1 rounded border border-blue-100 hover:bg-blue-100 transition-colors"
                                                >
                                                    <CameraIcon className="h-3 w-3" /> Xem ảnh
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Audit Trail Footer */}
                                    <div className="mt-2 pt-2 border-t border-dashed border-gray-300 dark:border-gray-700 flex items-center gap-1 text-[10px] text-gray-400 dark:text-gray-500 justify-end">
                                        <ClockIcon className="h-3 w-3" />
                                        <span>
                                            Ghi nhận lúc: {formatAuditTimestamp(p.createdAt || p.date)}
                                            {p.createdBy && <span> • Bởi: <strong>{p.createdBy}</strong></span>}
                                        </span>
                                    </div>
                                </div>
                            )) : <p className="text-sm text-app-secondary text-center italic py-4">Chưa có thanh toán nào.</p>}
                        </div>
                    </div>

                    {/* Add Payment / Refund Form */}
                    <div className={`p-4 border rounded-md space-y-4 ${isRefundMode ? 'bg-purple-50 border-purple-200' : 'bg-app-bg border-app'}`}>
                        <div className="flex justify-between items-center">
                            <h4 className={`font-semibold ${isRefundMode ? 'text-purple-800' : 'text-app-primary'}`}>
                                {isRefundMode ? 'Hoàn tiền cho Khách hàng' : 'Thêm thanh toán mới'}
                            </h4>
                            {!isRefundMode && remainingAmount < 0 && (
                                <button
                                    onClick={handleRefund}
                                    className="text-xs bg-purple-600 text-white px-3 py-1.5 rounded hover:bg-purple-700 flex items-center gap-1 font-bold animate-pulse shadow-md"
                                >
                                    <ArrowPathIcon className="h-3 w-3" /> Hoàn tiền thừa
                                </button>
                            )}
                            {isRefundMode && (
                                <button onClick={() => { setIsRefundMode(false); setAmount(''); setNotes(''); }} className="text-xs text-gray-500 hover:text-gray-700">Hủy hoàn tiền</button>
                            )}
                        </div>

                        {/* 1. Method Selection */}
                        <div>
                            <label className={labelClass}>Hình thức {isRefundMode ? 'hoàn tiền' : 'thanh toán'}</label>
                            <div className="grid grid-cols-3 gap-2 mt-1">
                                {!isRefundMode && (
                                    <label className={`flex flex-col items-center justify-center p-2 rounded-lg border cursor-pointer transition-all ${method === 'Chuyển khoản (QR)' ? 'bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500' : 'border-gray-200 hover:bg-gray-50'}`}>
                                        <input type="radio" checked={method === 'Chuyển khoản (QR)'} onChange={() => setMethod('Chuyển khoản (QR)')} className="hidden" />
                                        <QrCodeIcon className="h-5 w-5 mb-1" />
                                        <span className="text-[10px] font-bold text-center">QR Code</span>
                                    </label>
                                )}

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

                        {/* 2. Amount, Date & Payer */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className={labelClass}>Số tiền (VND)</label>
                                <CurrencyInput value={amount} onChange={setAmount} placeholder={`Số tiền...`} className={`${inputClass} ${isRefundMode ? 'text-red-600 font-bold' : ''}`} />
                            </div>
                            {/* Date Input */}
                            <div>
                                <label className={labelClass}>Ngày thanh toán</label>
                                <div className="relative">
                                    <input
                                        type="date"
                                        value={paymentDate}
                                        onChange={(e) => setPaymentDate(e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className={labelClass}>{isRefundMode ? 'Người chi tiền' : 'Người nhận tiền'}</label>
                                <SmartSearchSelect options={staffList.map(s => ({ value: String(s.id), label: `${s.name} (${s.team})` }))} value={recipientId} onChange={setRecipientId} placeholder="Chọn nhân viên..." className={inputClass} />
                            </div>
                        </div>

                        <div>
                            <label className={labelClass}>Ghi chú (Nội dung)</label>
                            <input type="text" value={notes} onChange={e => setNotes(e.target.value)} className={inputClass} placeholder={isRefundMode ? "Lý do hoàn tiền..." : "VD: Thanh toán đợt 2..."} />
                        </div>

                        {/* 3. QR Code Section (Only for Incoming Payment) */}
                        {!isRefundMode && (method === 'Chuyển khoản (QR)' || method === 'Chuyển khoản (Thường)') && (
                            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800 animate-fade-in relative">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="block text-xs font-bold text-blue-800 dark:text-blue-300 mb-1 uppercase">THÔNG TIN CHUYỂN KHOẢN (Studio)</label>
                                        <select value={qrBank} onChange={e => setQrBank(e.target.value)} className="block w-full p-2 text-xs border rounded bg-white dark:bg-gray-800 border-blue-200">
                                            <option value="">-- Ngân hàng --</option>
                                            {VIETNAM_BANKS.map(b => <option key={b.value} value={b.value}>{b.label}</option>)}
                                        </select>
                                        <input type="text" placeholder="Số tài khoản" value={qrAccount} onChange={e => setQrAccount(e.target.value)} className="block w-full p-2 text-xs border rounded bg-white dark:bg-gray-800 border-blue-200" />
                                        <input type="text" placeholder="Chủ tài khoản" value={qrName} onChange={e => setQrName(e.target.value)} className="block w-full p-2 text-xs border rounded bg-white dark:bg-gray-800 border-blue-200 uppercase" />
                                    </div>
                                    <div className="flex items-center justify-center bg-white p-2 rounded border border-gray-200">
                                        {qrUrl && method === 'Chuyển khoản (QR)' ? (
                                            <img src={qrUrl} alt="VietQR" className="w-80 h-auto object-contain shadow-lg border-2 border-gray-100 rounded-lg" />
                                        ) : (
                                            <div className="h-32 w-32 flex items-center justify-center text-xs text-gray-400 text-center italic">
                                                {method === 'Chuyển khoản (QR)' ? 'Nhập thông tin & Số tiền để hiện QR' : 'Thông tin chuyển khoản'}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 4. Proof Image Section - Mandatory */}
                        <div>
                            <label className={`text-sm font-bold mb-1 block ${isRefundMode ? 'text-purple-700' : 'text-app-primary'}`}>Minh chứng (Bắt buộc) *</label>

                            {!proofImageUrl && (
                                <div className="flex items-center gap-2 mb-2 text-xs text-red-500 font-medium">
                                    <ExclamationTriangleIcon className="h-4 w-4" />
                                    <span>Vui lòng tải ảnh xác thực giao dịch</span>
                                </div>
                            )}

                            <div className="flex items-center gap-4">
                                <input type="file" ref={cameraInputRef} onChange={handleFileChange} accept="image/*" capture="environment" className="hidden" />
                                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
                                <button type="button" onClick={() => cameraInputRef.current?.click()} className="text-sm px-3 py-2 border rounded-md bg-white hover:bg-gray-100 dark:bg-gray-700 dark:hover:bg-gray-600 border-app flex items-center gap-1 shadow-sm">
                                    <CameraIcon className="h-4 w-4" /> Chụp ảnh
                                </button>
                                <button type="button" onClick={() => fileInputRef.current?.click()} className="text-sm px-3 py-2 border rounded-md bg-white hover:bg-gray-100 dark:bg-gray-700 dark:hover:bg-gray-600 border-app shadow-sm">
                                    Tải ảnh lên
                                </button>
                                {proofImageUrl && (
                                    <div className="relative group">
                                        <img src={proofImageUrl} alt="Proof" className="h-16 w-16 object-cover rounded-md border border-green-300" />
                                        <div className="absolute -top-2 -right-2 bg-green-500 text-white rounded-full p-0.5 shadow-sm">
                                            <CheckBadgeIcon className="h-3 w-3" />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                    </div>
                </div>

                {/* Footer */}
                <div className="flex-shrink-0 flex justify-end p-4 bg-app-bg/50 border-t border-app space-x-3">
                    <button onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500">Đóng</button>
                    <button
                        onClick={handleConfirmTransaction}
                        disabled={!proofImageUrl}
                        className={`px-6 py-2 rounded-lg text-sm font-medium text-white shadow-md transition-colors ${!proofImageUrl ? 'bg-gray-400 cursor-not-allowed' : (isRefundMode ? 'bg-purple-600 hover:bg-purple-700' : 'bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)]')}`}
                    >
                        {isRefundMode ? 'Xác nhận Hoàn tiền' : 'Thêm thanh toán'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PaymentManagementModal;
