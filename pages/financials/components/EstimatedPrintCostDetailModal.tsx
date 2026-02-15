
import React, { useState, useMemo } from 'react';
import { EstimatedPrintDetails } from '../useFinancialData';
import { useContracts, usePersonnel, useSettings } from '../../../contexts/AppContext';
import { XMarkIcon, SearchIcon, FilterIcon, CalendarDaysIcon, CheckBadgeIcon, ExclamationTriangleIcon, PrinterIcon, CurrencyDollarIcon } from '../../contracts/components/shared/Icons';
import PaymentModal from './PaymentModal';
import { formatContractDisplayId } from '../../../utils/textUtils';

interface EstimatedPrintCostDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    details: EstimatedPrintDetails[];
    onViewContract?: (id: string) => void;
}

const EstimatedPrintCostDetailModal: React.FC<EstimatedPrintCostDetailModalProps> = ({ isOpen, onClose, details, onViewContract }) => {
    const { addPrintPayment, contracts } = useContracts();
    const { studioInfo } = useSettings();
    
    // Filters
    const [searchTerm, setSearchTerm] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [statusFilter, setStatusFilter] = useState('all'); // all, pending, sent
    const [groupFilter, setGroupFilter] = useState('all');

    // Payment Modal State
    const [paymentModalState, setPaymentModalState] = useState<{
        isOpen: boolean;
        amount: number;
        contractId: string;
        customerName: string;
    } | null>(null);

    const filteredData = useMemo(() => {
        return details.filter(item => {
            const matchesSearch = item.contractId.toLowerCase().includes(searchTerm.toLowerCase()) || 
                                  item.customerName.toLowerCase().includes(searchTerm.toLowerCase());
            
            const itemDate = new Date(item.estimatedPrintDate);
            let matchesDate = true;
            if (startDate) matchesDate = matchesDate && itemDate >= new Date(startDate);
            if (endDate) matchesDate = matchesDate && itemDate <= new Date(endDate + 'T23:59:59');

            const isSent = ['Đã gửi xưởng in', 'Đã nhận lỗi gửi in lại', 'Đã nhận kiểm tra ok', 'Bàn giao khách hàng ok'].includes(item.status);
            let matchesStatus = true;
            if (statusFilter === 'sent') matchesStatus = isSent;
            if (statusFilter === 'pending') matchesStatus = !isSent;
            if (statusFilter === 'debt') matchesStatus = item.debtAmount > 0;

            let matchesGroup = true;
            if (groupFilter !== 'all') {
                matchesGroup = item.printItems.some(pi => pi.group === groupFilter);
            }

            return matchesSearch && matchesDate && matchesStatus && matchesGroup;
        });
    }, [details, searchTerm, startDate, endDate, statusFilter, groupFilter]);

    const totalEstimated = useMemo(() => filteredData.reduce((sum, item) => sum + item.totalAmount, 0), [filteredData]);
    const totalDebt = useMemo(() => filteredData.reduce((sum, item) => sum + item.debtAmount, 0), [filteredData]);

    const handleOpenPayment = (item: EstimatedPrintDetails) => {
        setPaymentModalState({
            isOpen: true,
            amount: item.debtAmount,
            contractId: item.contractId,
            customerName: item.customerName
        });
    };

    const handleConfirmPayment = (paymentDetails: any) => {
        if (paymentModalState) {
            addPrintPayment({
                amount: paymentModalState.amount, // Or paymentDetails.amount if partial logic added to modal return
                paidForContractIds: [paymentModalState.contractId],
                notes: paymentDetails.notes,
                payerId: paymentDetails.payerId,
                method: paymentDetails.method,
                proofImageUrl: paymentDetails.proofImageUrl,
                date: paymentDetails.date,
            });
            setPaymentModalState(null);
            // Alert or toast could go here
        }
    };

    if (!isOpen) return null;

    const inputClass = "block w-full rounded-md border-app bg-white shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    
    // Generate default note based on today's date (local)
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    const todayStr = `${day}/${month}/${year}`;
    const defaultNote = `${studioInfo.name} thanh toán in ${todayStr}`;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[60] flex justify-center items-center p-4" onClick={onClose}>
            {paymentModalState && (
                <PaymentModal
                    isOpen={paymentModalState.isOpen}
                    onClose={() => setPaymentModalState(null)}
                    onSave={handleConfirmPayment}
                    amount={paymentModalState.amount}
                    title={`Thanh toán in: ${paymentModalState.customerName}`}
                    defaultNote={defaultNote}
                    initialBankInfo={undefined} // Or pass print shop bank info here if available in context
                />
            )}

            <div className="bg-app-bg rounded-lg shadow-xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="p-5 border-b border-app bg-orange-50 flex justify-between items-center">
                    <div>
                        <h3 className="text-xl font-bold text-orange-800 flex items-center gap-2">
                            <PrinterIcon className="h-6 w-6"/>
                            Chi phí In Dự kiến & Công nợ (Giá Vốn)
                        </h3>
                        <p className="text-sm text-orange-700 mt-1">
                            Tổng giá trị hiển thị: <span className="font-bold text-lg">{totalEstimated.toLocaleString('vi-VN')} đ</span> 
                            {statusFilter !== 'pending' && <span className="ml-4">| Tổng nợ: <span className="font-bold text-red-600">{totalDebt.toLocaleString('vi-VN')} đ</span></span>}
                        </p>
                    </div>
                    <button onClick={onClose}><XMarkIcon className="h-6 w-6 text-orange-400 hover:text-orange-600" /></button>
                </div>

                {/* Filters */}
                <div className="p-4 bg-white border-b border-app shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                    <div className="md:col-span-1">
                        <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">TÌM KIẾM</label>
                        <div className="relative">
                            <input 
                                type="text" 
                                value={searchTerm} 
                                onChange={e => setSearchTerm(e.target.value)} 
                                placeholder="🔍 Mã HĐ hoặc Tên khách..." 
                                className={inputClass} 
                            />
                        </div>
                    </div>
                    <div className="md:col-span-1">
                        <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">NGÀY DỰ KIẾN TRẢ</label>
                        <div className="flex gap-2 items-center">
                             <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className={inputClass} />
                             <span className="text-gray-400">-</span>
                             <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className={inputClass} />
                        </div>
                    </div>
                     <div className="md:col-span-1">
                        <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">TRẠNG THÁI GỬI</label>
                        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className={inputClass}>
                            <option value="all">Tất cả</option>
                            <option value="pending">Chưa gửi in (Dự kiến)</option>
                            <option value="sent">Đã gửi / Đang xử lý</option>
                            <option value="debt">Còn nợ tiền</option>
                        </select>
                    </div>
                    <div className="md:col-span-1">
                        <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">NHÓM SP</label>
                         <select value={groupFilter} onChange={e => setGroupFilter(e.target.value)} className={inputClass}>
                            <option value="all">Tất cả</option>
                            <option value="Ảnh Phóng">Ảnh Phóng</option>
                            <option value="Ảnh để bàn">Ảnh để bàn</option>
                            <option value="Album">Album</option>
                        </select>
                    </div>
                </div>

                {/* List Content */}
                <div className="p-4 overflow-y-auto bg-gray-50 flex-grow space-y-4">
                    {filteredData.length > 0 ? filteredData.map(item => {
                        const isSent = ['Đã gửi xưởng in', 'Đã nhận lỗi gửi in lại', 'Đã nhận kiểm tra ok', 'Bàn giao khách hàng ok'].includes(item.status);
                        const contract = contracts.find(c => c.id === item.contractId);
                        
                        return (
                            <div key={item.contractId} className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow overflow-hidden">
                                {/* Card Header */}
                                <div className="flex justify-between items-start p-4 border-b border-gray-100 bg-gray-50/50">
                                    <div className="flex gap-3">
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shadow-sm ${isSent ? 'bg-blue-500' : 'bg-yellow-400'}`}>
                                            {item.customerName.charAt(0)}
                                        </div>
                                        <div>
                                            <h4 className="text-base font-bold text-gray-800">
                                                {item.customerName} 
                                                <span className="text-gray-500 font-normal ml-2 text-sm">
                                                    ({formatContractDisplayId(contract, item.contractId)})
                                                </span>
                                                {onViewContract && (
                                                    <button onClick={() => onViewContract(item.contractId)} className="ml-2 text-xs text-blue-600 hover:underline font-medium">
                                                        Xem HĐ
                                                    </button>
                                                )}
                                            </h4>
                                            <div className="flex items-center gap-3 mt-1 text-xs">
                                                <span className={`px-2 py-0.5 rounded border ${isSent ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-yellow-50 text-yellow-700 border-yellow-200'}`}>
                                                    Trạng thái: {item.status}
                                                </span>
                                                <span className="text-gray-500 flex items-center gap-1">
                                                    <CalendarDaysIcon className="h-3 w-3"/>
                                                    Dự kiến trả: {new Date(item.estimatedPrintDate).toLocaleDateString('vi-VN')}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-gray-500 uppercase">Giá vốn dự kiến</p>
                                        <p className="text-lg font-bold text-orange-600">{item.totalAmount.toLocaleString('vi-VN')} đ</p>
                                    </div>
                                </div>
                                
                                {/* Card Body: Items */}
                                <div className="p-4">
                                    <ul className="space-y-2">
                                        {item.printItems.map((prod, idx) => (
                                            <li key={idx} className="flex justify-between text-sm py-1 border-b border-dashed border-gray-100 last:border-0">
                                                <span className="text-gray-700">
                                                    {prod.quantity} x {prod.name} 
                                                    <span className="text-gray-400 italic ml-2 text-xs">({prod.group})</span>
                                                </span>
                                                <span className="font-mono text-gray-600">{prod.totalCost.toLocaleString('vi-VN')} đ</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                
                                {/* Card Footer: Payment Action (Only if Sent/Debt) */}
                                {isSent && (
                                    <div className="bg-red-50 p-3 border-t border-red-100 flex justify-between items-center">
                                        <div className="text-xs text-red-700">
                                            <span className="font-bold">Công nợ:</span> {item.debtAmount.toLocaleString('vi-VN')} đ 
                                            {item.paidAmount > 0 && <span className="text-green-600 ml-2">(Đã trả: {item.paidAmount.toLocaleString('vi-VN')} đ)</span>}
                                        </div>
                                        
                                        {item.debtAmount > 0 ? (
                                            <button 
                                                onClick={() => handleOpenPayment(item)}
                                                className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold py-1.5 px-4 rounded shadow-sm flex items-center gap-1 transition-colors"
                                            >
                                                <CurrencyDollarIcon className="h-4 w-4"/> Thanh toán
                                            </button>
                                        ) : (
                                            <span className="text-green-600 font-bold text-xs flex items-center gap-1">
                                                <CheckBadgeIcon className="h-4 w-4"/> Đã thanh toán đủ
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    }) : (
                        <div className="text-center py-12">
                            <p className="text-gray-400 italic">Không tìm thấy dữ liệu phù hợp.</p>
                        </div>
                    )}
                </div>

                <div className="p-4 border-t border-app bg-white text-right">
                     <button onClick={onClose} className="px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-md font-bold text-sm">Đóng</button>
                </div>
            </div>
        </div>
    );
};

export default EstimatedPrintCostDetailModal;
