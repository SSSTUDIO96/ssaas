
import React, { useState, useMemo } from 'react';
import { PayablePrintDetails } from '../useFinancialData';
import { XMarkIcon, CalendarDaysIcon, PrinterIcon, SearchIcon, CheckBadgeIcon } from '../../contracts/components/shared/Icons';
import { useContracts } from '../../../contexts/AppContext';
import { formatContractDisplayId } from '../../../utils/textUtils';

interface PrintCostDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    details: PayablePrintDetails[];
    onViewContract?: (id: string) => void;
}

const PrintCostDetailModal: React.FC<PrintCostDetailModalProps> = ({ isOpen, onClose, details, onViewContract }) => {
    const { contracts } = useContracts();
    const [searchTerm, setSearchTerm] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [groupFilter, setGroupFilter] = useState('all');

    const filteredData = useMemo(() => {
        return details.filter(item => {
            const matchesSearch = item.contractId.toLowerCase().includes(searchTerm.toLowerCase()) || 
                                  item.customerName.toLowerCase().includes(searchTerm.toLowerCase());
            
            let matchesDate = true;
            if (item.sentToPrintDate) {
                const itemDate = new Date(item.sentToPrintDate);
                if (startDate) matchesDate = matchesDate && itemDate >= new Date(startDate);
                if (endDate) matchesDate = matchesDate && itemDate <= new Date(endDate + 'T23:59:59');
            } else if (startDate || endDate) {
                // If filtering by date but item has no date, exclude it (or include depending on logic, here excluding for strict filtering)
                matchesDate = false; 
            }

            let matchesGroup = true;
            if (groupFilter !== 'all') {
                matchesGroup = item.printItems.some(pi => pi.group === groupFilter);
            }

            return matchesSearch && matchesDate && matchesGroup;
        });
    }, [details, searchTerm, startDate, endDate, groupFilter]);

    const grandTotal = useMemo(() => {
        return filteredData.reduce((sum, contract) => 
            sum + contract.printItems.reduce((itemSum, item) => itemSum + item.totalCost, 0), 0);
    }, [filteredData]);

    if (!isOpen) return null;

    const inputClass = "block w-full rounded-md border-app bg-white shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[60] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-bg rounded-lg shadow-xl w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="p-5 border-b border-app bg-blue-50 flex justify-between items-center">
                    <div>
                        <h3 className="text-xl font-bold text-blue-800 flex items-center gap-2">
                            <PrinterIcon className="h-6 w-6"/>
                            Chi phí In Cần thanh toán (Thực tế)
                        </h3>
                        <p className="text-sm text-blue-700 mt-1">
                            Tổng tiền cần trả: <span className="font-bold text-lg text-red-600">{grandTotal.toLocaleString('vi-VN')} đ</span>
                            <span className="ml-2 text-xs text-blue-600">(Dựa trên {filteredData.length} hợp đồng)</span>
                        </p>
                    </div>
                    <button onClick={onClose}><XMarkIcon className="h-6 w-6 text-blue-400 hover:text-blue-600" /></button>
                </div>

                {/* Filters */}
                <div className="p-4 bg-white border-b border-app shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    <div>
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
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">NGÀY GỬI IN</label>
                        <div className="flex gap-2 items-center">
                             <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className={inputClass} />
                             <span className="text-gray-400">-</span>
                             <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className={inputClass} />
                        </div>
                    </div>
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">NHÓM SP</label>
                         <select value={groupFilter} onChange={e => setGroupFilter(e.target.value)} className={inputClass}>
                            <option value="all">Tất cả</option>
                            <option value="Ảnh Phóng">Ảnh Phóng</option>
                            <option value="Ảnh để bàn">Ảnh để bàn</option>
                            <option value="Album">Album</option>
                            <option value="Ảnh treo tường">Ảnh treo tường</option>
                        </select>
                    </div>
                </div>

                {/* List Content */}
                <div className="p-4 overflow-y-auto bg-gray-50 flex-grow space-y-4">
                    {filteredData.length > 0 ? filteredData.map(item => {
                        const totalCost = item.printItems.reduce((sum, i) => sum + i.totalCost, 0);
                        const sentDate = item.sentToPrintDate ? new Date(item.sentToPrintDate).toLocaleDateString('vi-VN') : 'Chưa cập nhật';
                        const contract = contracts.find(c => c.id === item.contractId);

                        return (
                            <div key={item.contractId} className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow overflow-hidden">
                                {/* Card Header */}
                                <div className="flex justify-between items-start p-4 border-b border-gray-100 bg-gray-50/50">
                                    <div className="flex gap-3">
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shadow-sm bg-blue-500`}>
                                            {item.customerName.charAt(0)}
                                        </div>
                                        <div>
                                            <h4 className="text-base font-bold text-gray-800 flex items-center gap-2">
                                                {item.customerName} 
                                                <span className="text-gray-500 font-normal text-sm font-mono">
                                                    ({formatContractDisplayId(contract, item.contractId)})
                                                </span>
                                                <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200 font-semibold">{item.status}</span>
                                            </h4>
                                            
                                            <div className="flex items-center gap-3 mt-1 text-xs">
                                                <span className="text-gray-500 flex items-center gap-1">
                                                    <CalendarDaysIcon className="h-3 w-3"/>
                                                    Gửi in: {sentDate}
                                                </span>
                                                {onViewContract && (
                                                    <button onClick={() => onViewContract(item.contractId)} className="text-blue-600 hover:underline font-medium">
                                                        Xem Hợp đồng
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-gray-500 uppercase">Tổng tiền in</p>
                                        <p className="text-lg font-bold text-red-600">{totalCost.toLocaleString('vi-VN')} đ</p>
                                    </div>
                                </div>
                                
                                {/* Card Body: Items */}
                                <div className="p-4">
                                    <ul className="space-y-2">
                                        {item.printItems.map((prod, idx) => (
                                            <li key={idx} className="flex justify-between text-sm py-1 border-b border-dashed border-gray-100 last:border-0">
                                                <span className="text-gray-700">
                                                    <span className="font-bold mr-1">{prod.quantity}x</span> 
                                                    {prod.name} 
                                                    <span className="text-gray-400 italic ml-2 text-xs">({prod.group})</span>
                                                </span>
                                                <span className="font-mono text-gray-600">{prod.totalCost.toLocaleString('vi-VN')} đ</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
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

export default PrintCostDetailModal;
