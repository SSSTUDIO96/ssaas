
import React, { useState, useMemo, useRef, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { Staff } from '../../../types';
import { usePersonnel } from '../../../contexts/AppContext';
import CurrencyInput from '../../../components/CurrencyInput';
import SmartSearchSelect from '../../../components/SmartSearchSelect';
import { CameraIcon, ExclamationTriangleIcon, CheckBadgeIcon, XMarkIcon, QrCodeIcon, CreditCardIcon, BanknotesIcon, TruckIcon } from '../../contracts/components/shared/Icons';
import { useAuth } from '../../../contexts/AuthContext';
import { VIETNAM_BANKS } from '../../../constants';
import { removeDiacritics } from '../../../utils/textUtils';
import { uploadImage } from '../../../services/uploadService';

interface PaymentSubItem {
    id: string;
    name: string;
    total: number;
    paid: number;
    remaining: number;
    type: 'model' | 'extra';
}

interface PaymentModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (details: {
        payerId: number;
        amount: number;
        method: 'Tiền mặt' | 'Chuyển khoản (QR)' | 'Chuyển khoản (Thường)' | 'Ship/Code';
        proofImageUrl: string | null;
        notes: string;
        date: string;
        breakdown?: { id: string, amount: number, type: string, name: string }[]
    }) => void;
    amount: number; // Remaining Debt / Amount to pay (Total)
    title: string;
    defaultNote: string;
    initialBankInfo?: {
        bankName: string;
        accountNumber: string;
        accountHolder: string;
    };
    isOrderPayment?: boolean;
    subItems?: PaymentSubItem[]; // List of detailed items to pay
}

const PaymentModal: React.FC<PaymentModalProps> = ({ isOpen, onClose, onSave, amount: totalDebt, title, defaultNote, initialBankInfo, isOrderPayment = false, subItems = [] }) => {
    const { staffList } = usePersonnel();
    const { user, checkPermission } = useAuth();

    // Payment State
    const [amountToPay, setAmountToPay] = useState(totalDebt);
    const [payerId, setPayerId] = useState('');
    const [method, setMethod] = useState<'Tiền mặt' | 'Chuyển khoản (QR)' | 'Chuyển khoản (Thường)' | 'Ship/Code'>('Chuyển khoản (QR)');
    const [codSubMethod, setCodSubMethod] = useState<'Tiền mặt' | 'Chuyển khoản'>('Tiền mặt');
    const [paymentDate, setPaymentDate] = useState('');
    const [notes, setNotes] = useState(defaultNote);
    const [proofImageUrl, setProofImageUrl] = useState<string | null>(null);

    // Breakdown State (For Concept Shoots)
    const [breakdownSelection, setBreakdownSelection] = useState<Record<string, { selected: boolean, payAmount: number }>>({});

    // QR State
    const [qrBank, setQrBank] = useState('');
    const [qrAccount, setQrAccount] = useState('');
    const [qrName, setQrName] = useState('');

    const fileInputRef = useRef<HTMLInputElement>(null);
    const cameraInputRef = useRef<HTMLInputElement>(null);

    const hasSubItems = subItems && subItems.length > 0;

    const isManager = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);

    useEffect(() => {
        if (isOpen) {
            if (user) setPayerId(String(user.id));
            setAmountToPay(totalDebt);
            setProofImageUrl(null);
            setNotes(defaultNote);

            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const day = String(now.getDate()).padStart(2, '0');
            setPaymentDate(`${year}-${month}-${day}`);

            setMethod('Chuyển khoản (QR)');

            if (initialBankInfo) {
                setQrBank(initialBankInfo.bankName || '');
                setQrAccount(initialBankInfo.accountNumber || '');
                setQrName(initialBankInfo.accountHolder || '');
            } else {
                setQrBank('');
                setQrAccount('');
                setQrName('');
            }

            // Initialize breakdown if subItems exist
            if (hasSubItems) {
                const initialBreakdown: Record<string, { selected: boolean, payAmount: number }> = {};
                let initialSum = 0;
                const initialSelectedNames: string[] = [];

                subItems.forEach(item => {
                    const isFullyPaid = item.remaining <= 0;
                    // Default select items that still need payment
                    const shouldSelect = item.remaining > 0;
                    initialBreakdown[item.id] = {
                        selected: shouldSelect,
                        payAmount: item.remaining
                    };
                    if (shouldSelect) {
                        initialSum += item.remaining;
                        initialSelectedNames.push(item.name);
                    }
                });
                setBreakdownSelection(initialBreakdown);
                setAmountToPay(initialSum);

                // Auto generate note based on initial selection if any
                if (initialSelectedNames.length > 0) {
                    setNotes(initialSelectedNames.join(' + '));
                }
            }
        }
    }, [isOpen, user, totalDebt, initialBankInfo, subItems]);

    // Update total amount and notes when breakdown changes
    const handleBreakdownChange = (id: string, field: 'selected' | 'payAmount', value: any) => {
        setBreakdownSelection(prev => {
            const newState = { ...prev };
            newState[id] = { ...newState[id], [field]: value };

            // Recalculate total
            let newTotal = 0;
            const selectedNames: string[] = [];

            subItems.forEach(item => {
                if (newState[item.id]?.selected) {
                    newTotal += newState[item.id].payAmount;
                    selectedNames.push(item.name);
                }
            });

            setAmountToPay(newTotal);

            // Auto update note to list selected items
            if (selectedNames.length > 0) {
                setNotes(selectedNames.join(' + '));
            } else {
                setNotes(defaultNote); // Revert to default if nothing selected
            }

            return newState;
        });
    };

    const handleSelectAllSubItems = (checked: boolean) => {
        setBreakdownSelection(prev => {
            const newState = { ...prev };
            let newTotal = 0;
            const selectedNames: string[] = [];

            subItems.forEach(item => {
                if (item.remaining > 0) {
                    newState[item.id] = {
                        selected: checked,
                        payAmount: item.remaining
                    };
                    if (checked) {
                        newTotal += item.remaining;
                        selectedNames.push(item.name);
                    }
                }
            });

            setAmountToPay(newTotal);
            if (selectedNames.length > 0) {
                setNotes(selectedNames.join(' + '));
            } else {
                setNotes(defaultNote);
            }

            return newState;
        });
    };

    const staffOptions = useMemo(() => staffList.map(s => ({ value: String(s.id), label: `${s.name} (${s.team})` })), [staffList]);

    const remainingAfterPay = Math.max(0, totalDebt - amountToPay);
    const progressPercent = totalDebt > 0 ? Math.min(100, (amountToPay / totalDebt) * 100) : 0;

    const qrUrl = useMemo(() => {
        if (method !== 'Chuyển khoản (QR)' || !qrBank || !qrAccount || amountToPay <= 0) return null;
        const cleanNote = removeDiacritics(notes).replace(/[^a-zA-Z0-9 ]/g, "").toUpperCase().slice(0, 50);
        const addInfo = encodeURIComponent(cleanNote);
        const accName = encodeURIComponent(qrName);
        return `https://img.vietqr.io/image/${qrBank}-${qrAccount}-compact2.png?amount=${amountToPay}&addInfo=${addInfo}&accountName=${accName}`;
    }, [method, qrBank, qrAccount, qrName, amountToPay, notes]);

    if (!isOpen) return null;

    const handleSave = () => {
        if (!payerId) {
            alert('Vui lòng chọn người thanh toán.');
            return;
        }
        if (amountToPay <= 0) {
            alert('Số tiền thanh toán không hợp lệ.');
            return;
        }
        if (!proofImageUrl) {
            alert('Vui lòng tải lên hình ảnh minh chứng thanh toán để xác thực (Bắt buộc).');
            return;
        }

        // Prepare breakdown data for return
        let breakdownData = undefined;
        if (hasSubItems) {
            breakdownData = subItems
                .filter(item => breakdownSelection[item.id]?.selected && breakdownSelection[item.id]?.payAmount > 0)
                .map(item => ({
                    id: item.id,
                    amount: breakdownSelection[item.id].payAmount,
                    type: item.type,
                    name: item.name
                }));
        }

        onSave({
            payerId: Number(payerId),
            amount: amountToPay,
            method: method === 'Ship/Code' ? `Ship/COD (${codSubMethod})` as any : method,
            proofImageUrl,
            notes,
            date: paymentDate,
            breakdown: breakdownData
        });
        onClose();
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

    const inputClass = "block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 text-gray-900 dark:text-white";
    const labelClass = "block text-xs font-bold text-gray-500 uppercase mb-1";

    const modalContent = (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-[100] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl w-full max-w-lg flex flex-col max-h-[95vh] animate-fade-in-up" onClick={e => e.stopPropagation()}>
                <div className="p-5 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-900 rounded-t-lg">
                    <h3 className="text-lg font-bold text-gray-800 dark:text-white">{title}</h3>
                    <button onClick={onClose}><XMarkIcon className="h-6 w-6 text-gray-400 hover:text-gray-600" /></button>
                </div>

                <div className="p-6 space-y-6 overflow-y-auto">

                    {/* SUB-ITEMS SELECTION (If Available) */}
                    {hasSubItems && (
                        <div className="space-y-2 mb-4 bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg border border-blue-100 dark:border-blue-800">
                            <div className="flex justify-between items-center border-b border-blue-200 pb-2 mb-2">
                                <label className="block text-sm font-bold text-blue-800 dark:text-blue-300">CHI TIẾT KHOẢN TRẢ</label>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        id="selectAll"
                                        checked={subItems.every(i => i.remaining <= 0 || breakdownSelection[i.id]?.selected)}
                                        onChange={(e) => handleSelectAllSubItems(e.target.checked)}
                                        className="rounded text-blue-600 focus:ring-blue-500"
                                    />
                                    <label htmlFor="selectAll" className="text-xs font-semibold text-blue-700 cursor-pointer">Chọn tất cả</label>
                                </div>
                            </div>

                            <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                                {subItems.map(item => {
                                    const isSelected = breakdownSelection[item.id]?.selected;
                                    return (
                                        <div key={item.id} className={`flex items-center justify-between p-2 rounded border ${isSelected ? 'bg-white shadow-sm border-blue-300' : 'bg-gray-100 border-gray-200 opacity-80'}`}>
                                            <div className="flex items-center gap-2 flex-grow min-w-0">
                                                <input
                                                    type="checkbox"
                                                    checked={isSelected}
                                                    onChange={e => handleBreakdownChange(item.id, 'selected', e.target.checked)}
                                                    className="rounded text-blue-600 focus:ring-blue-500"
                                                    disabled={item.remaining <= 0}
                                                />
                                                <div className="text-xs truncate">
                                                    <p className="font-bold text-gray-800 truncate" title={item.name}>{item.name}</p>
                                                    <p className="text-gray-500 flex gap-2">
                                                        <span>Nợ: <strong className="text-red-500">{item.remaining.toLocaleString()}đ</strong></span>
                                                        {item.paid > 0 && <span className="text-green-600">(Đã trả: {item.paid.toLocaleString()})</span>}
                                                    </p>
                                                </div>
                                            </div>
                                            {isSelected && (
                                                <div className="w-24 flex-shrink-0">
                                                    <CurrencyInput
                                                        value={String(breakdownSelection[item.id]?.payAmount || 0)}
                                                        onChange={val => handleBreakdownChange(item.id, 'payAmount', Number(val))}
                                                        className="block w-full text-right p-1 text-sm border rounded font-bold text-blue-700 bg-white"
                                                        placeholder="Nhập số tiền"
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Main Payment Input */}
                    <div className="space-y-2">
                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">TỔNG TIỀN THANH TOÁN (Lần này)</label>
                        <div className="relative">
                            <CurrencyInput
                                value={String(amountToPay)}
                                onChange={(val) => {
                                    // Only allow manual change if NO sub-items, otherwise it's read-only calculated
                                    if (!hasSubItems) setAmountToPay(Number(val));
                                }}
                                className={`block w-full rounded-lg border-2 border-green-500 text-3xl font-bold text-green-600 p-3 text-right focus:ring-0 focus:border-green-600 bg-green-50 dark:bg-green-900/10 ${hasSubItems ? 'cursor-not-allowed opacity-80' : ''}`}
                                placeholder="0"
                                disabled={hasSubItems} // Disable direct edit if calculated from breakdown
                            />
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-green-700 font-medium">VND</span>
                        </div>

                        {/* Progress Visuals */}
                        {!hasSubItems && (
                            <>
                                <div className="flex justify-between items-end text-xs text-gray-500 mb-1 mt-3">
                                    <span>Tỷ lệ trả nợ</span>
                                    <span className="font-bold text-blue-600">{progressPercent.toFixed(0)}%</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
                                    <div className="bg-green-500 h-2 rounded-full transition-all duration-300" style={{ width: `${progressPercent}%` }}></div>
                                </div>
                                <div className="flex gap-4 mt-3 bg-red-50 dark:bg-red-900/20 p-3 rounded-md border border-red-100 dark:border-red-800">
                                    <div className="flex-1">
                                        <p className="text-xs text-red-600 font-semibold uppercase">Tổng nợ gốc</p>
                                        <p className="text-lg font-bold text-gray-800 dark:text-white">{totalDebt.toLocaleString('vi-VN')}</p>
                                    </div>
                                    <div className="w-px bg-red-200"></div>
                                    <div className="flex-1">
                                        <p className="text-xs text-red-600 font-semibold uppercase">Còn nợ sau trả</p>
                                        <p className="text-lg font-bold text-red-500">{remainingAfterPay.toLocaleString('vi-VN')}</p>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    <hr className="border-gray-200 dark:border-gray-700 border-dashed" />

                    {/* Method Selection */}
                    <div>
                        <label className={labelClass}>Hình thức thanh toán</label>
                        <div className="grid grid-cols-2 gap-2 mt-2">
                            <label className={`flex flex-col items-center justify-center p-3 rounded-lg border cursor-pointer transition-all ${method === 'Chuyển khoản (QR)' ? 'bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500' : 'border-gray-200 hover:bg-gray-50'}`}>
                                <input type="radio" checked={method === 'Chuyển khoản (QR)'} onChange={() => setMethod('Chuyển khoản (QR)')} className="hidden" />
                                <QrCodeIcon className="h-6 w-6 mb-1" />
                                <span className="text-xs font-bold text-center">Quét mã QR</span>
                            </label>

                            <label className={`flex flex-col items-center justify-center p-3 rounded-lg border cursor-pointer transition-all ${method === 'Chuyển khoản (Thường)' ? 'bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500' : 'border-gray-200 hover:bg-gray-50'}`}>
                                <input type="radio" checked={method === 'Chuyển khoản (Thường)'} onChange={() => setMethod('Chuyển khoản (Thường)')} className="hidden" />
                                <CreditCardIcon className="h-6 w-6 mb-1" />
                                <span className="text-xs font-bold text-center">CK Thường</span>
                            </label>

                            <label className={`flex flex-col items-center justify-center p-3 rounded-lg border cursor-pointer transition-all ${method === 'Tiền mặt' ? 'bg-green-50 border-green-500 text-green-700 ring-1 ring-green-500' : 'border-gray-200 hover:bg-gray-50'}`}>
                                <input type="radio" checked={method === 'Tiền mặt'} onChange={() => setMethod('Tiền mặt')} className="hidden" />
                                <BanknotesIcon className="h-6 w-6 mb-1" />
                                <span className="text-xs font-bold text-center">Tiền mặt</span>
                            </label>

                            {isOrderPayment && (
                                <label className={`flex flex-col items-center justify-center p-3 rounded-lg border cursor-pointer transition-all ${method === 'Ship/Code' ? 'bg-orange-50 border-orange-500 text-orange-700 ring-1 ring-orange-500' : 'border-gray-200 hover:bg-gray-50'}`}>
                                    <input type="radio" checked={method === 'Ship/Code'} onChange={() => setMethod('Ship/Code')} className="hidden" />
                                    <TruckIcon className="h-6 w-6 mb-1" />
                                    <span className="text-xs font-bold text-center">Ship/Code</span>
                                </label>
                            )}
                            {/* Sub-option for Ship/COD */}
                            {method === 'Ship/Code' && (
                                <div className="col-span-2 flex items-center gap-3 p-2 bg-orange-50 dark:bg-orange-900/10 rounded border border-orange-200 dark:border-orange-700 mt-1">
                                    <span className="text-[10px] font-bold text-orange-700 dark:text-orange-300 whitespace-nowrap">Nhận lại bằng:</span>
                                    <label className={`flex items-center gap-1.5 px-3 py-1 rounded cursor-pointer text-[10px] font-bold ${codSubMethod === 'Tiền mặt' ? 'bg-green-100 text-green-700 border border-green-400' : 'bg-white text-gray-500 border border-gray-200'}`}>
                                        <input type="radio" checked={codSubMethod === 'Tiền mặt'} onChange={() => setCodSubMethod('Tiền mặt')} className="hidden" />
                                        💵 Tiền mặt
                                    </label>
                                    <label className={`flex items-center gap-1.5 px-3 py-1 rounded cursor-pointer text-[10px] font-bold ${codSubMethod === 'Chuyển khoản' ? 'bg-blue-100 text-blue-700 border border-blue-400' : 'bg-white text-gray-500 border border-gray-200'}`}>
                                        <input type="radio" checked={codSubMethod === 'Chuyển khoản'} onChange={() => setCodSubMethod('Chuyển khoản')} className="hidden" />
                                        🏦 Chuyển khoản
                                    </label>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Payer & Date */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={labelClass}>Người Chi</label>
                            {isManager ? (
                                <SmartSearchSelect
                                    options={staffOptions}
                                    value={payerId}
                                    onChange={setPayerId}
                                    placeholder="Chọn nhân viên..."
                                    className={inputClass}
                                />
                            ) : (
                                <input type="text" value={user?.name} disabled className={`${inputClass} bg-gray-100 cursor-not-allowed`} />
                            )}
                        </div>
                        <div>
                            <label className={labelClass}>Ngày thanh toán</label>
                            <input type="date" value={paymentDate} onChange={e => setPaymentDate(e.target.value)} className={inputClass} />
                        </div>
                    </div>
                    <div>
                        <label className={labelClass}>Nội dung / Ghi chú</label>
                        <input type="text" value={notes} onChange={e => setNotes(e.target.value)} className={inputClass} placeholder="VD: Thanh toán đợt 1..." />
                    </div>

                    {/* QR Code Section */}
                    {method === 'Chuyển khoản (QR)' && (
                        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800 animate-fade-in relative">
                            <label className="block text-xs font-bold text-blue-800 dark:text-blue-300 mb-2 uppercase">THÔNG TIN CHUYỂN KHOẢN</label>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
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
                        <label className={`text-sm font-bold mb-1 block text-app-primary`}>Minh chứng (Bắt buộc) *</label>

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

                {/* Footer */}
                <div className="flex-shrink-0 flex justify-end p-4 bg-app-bg/50 border-t border-app space-x-3">
                    <button onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500">Đóng</button>
                    <button
                        onClick={handleSave}
                        disabled={!proofImageUrl}
                        className={`px-6 py-2 rounded-lg text-sm font-medium text-white shadow-md transition-colors ${!proofImageUrl ? 'bg-gray-400 cursor-not-allowed' : 'bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)]'}`}
                    >
                        Thêm thanh toán
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PaymentModal;
