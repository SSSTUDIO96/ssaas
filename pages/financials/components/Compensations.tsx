
import React, { useMemo, useState } from 'react';
import { Contract } from '../../../types';
import { ExclamationTriangleIcon, CalendarDaysIcon, SearchIcon, FilterIcon } from '../../contracts/components/shared/Icons';

interface CompensationsProps {
    contracts: Contract[];
    currentDate: Date; // Keep for default filtering if needed, but we add local filter
    onViewContract: (id: string) => void;
}

const Compensations: React.FC<CompensationsProps> = ({ contracts, currentDate, onViewContract }) => {
    // Local filters
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    // Logic: Extract Compensations from Price Adjustments AND Return Logs
    // Criteria: amount > 0 AND Reason contains keywords OR explicit compensation from Inventory
    const compensationData = useMemo(() => {
        let start: Date, end: Date;
        
        if (startDate && endDate) {
             start = new Date(startDate); start.setHours(0,0,0,0);
             end = new Date(endDate); end.setHours(23,59,59,999);
        } else {
             // Default to current month if no filter
             start = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
             end = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0); end.setHours(23,59,59,999);
        }

        const list: {
            id: string; // unique key
            contractId: string;
            customerName: string;
            date: string;
            type: 'Phạt' | 'Bồi thường';
            reason: string;
            amount: number;
            source: 'Thủ công' | 'Kho (Hư hỏng/Mất)';
        }[] = [];

        contracts.forEach(c => {
            // Filter logic: Check if contract matches search term
            if (searchTerm) {
                const term = searchTerm.toLowerCase();
                if (!c.id.toLowerCase().includes(term) && !c.customerInfo.name.toLowerCase().includes(term)) return;
            }

            // 1. From Price Adjustments (Manual Entry on Contract)
            c.items.forEach(item => {
                item.priceAdjustments?.forEach((adj, idx) => {
                    const r = adj.reason.toLowerCase();
                    // Identify compensation/penalty keywords
                    if (adj.amount > 0 && (r.includes('phạt') || r.includes('bồi thường') || r.includes('đền') || r.includes('mất') || r.includes('hỏng'))) {
                        // Date approximation: Use contract creation date or current date if we don't track adj date separately
                        // In a real app, priceAdjustments should have a 'date' field. Here using creationDate as proxy for sorting/filtering.
                        // Ideally check editHistory to find when this was added.
                        const adjDateStr = c.creationDate; // Fallback
                        
                        const d = new Date(adjDateStr);
                        if (d >= start && d <= end) {
                            list.push({
                                id: `${c.id}-adj-${idx}`,
                                contractId: c.id,
                                customerName: c.customerInfo.name,
                                date: adjDateStr, 
                                type: r.includes('phạt') ? 'Phạt' : 'Bồi thường',
                                reason: adj.reason,
                                amount: adj.amount,
                                source: 'Thủ công'
                            });
                        }
                    }
                });
            });

            // 2. From Inventory Return Log (Automatic from Warehouse)
            const mainItem = c.items.find(i => i.type === 'Gói Combo');
            if (mainItem && mainItem.studioWeddingDetails) {
                 const checkItems = (items: any[]) => {
                    if (!items) return;
                    items.forEach(ci => {
                        if (ci.returnLog) {
                            ci.returnLog.forEach((log: any, logIdx: number) => {
                                if (log.compensationAmount > 0) {
                                     const logDate = new Date(log.decisionDate);
                                     if (logDate >= start && logDate <= end) {
                                         list.push({
                                            id: `${c.id}-log-${ci.variantId}-${logIdx}`,
                                            contractId: c.id,
                                            customerName: c.customerInfo.name,
                                            date: log.decisionDate,
                                            type: 'Bồi thường',
                                            reason: `Sự cố trang phục: ${ci.name} (${log.condition === 'mat' ? 'Mất' : 'Hư hỏng'})`,
                                            amount: log.compensationAmount,
                                            source: 'Kho (Hư hỏng/Mất)'
                                        });
                                     }
                                }
                            });
                        }
                    });
                };

                const details = mainItem.studioWeddingDetails;
                ['engagementDay', 'weddingDay'].forEach(k => {
                    const day = (details as any)[k];
                    if (day?.costumes) {
                        checkItems(day.costumes.bride?.items);
                        checkItems(day.costumes.groom?.items);
                        checkItems(day.costumes.bridesmaids?.items);
                        checkItems(day.costumes.groomsmen?.items);
                        checkItems(day.costumes.extraRentals);
                    }
                });
            }
        });
        
        return list.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [contracts, currentDate, startDate, endDate, searchTerm]);

    const totalAmount = compensationData.reduce((sum, item) => sum + item.amount, 0);

    const inputClass = "block w-full text-sm p-2 border rounded-md bg-app-card border-app text-app-primary";

    return (
        <div className="space-y-6 animate-fade-in">
             <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h3 className="text-xl font-semibold text-app-primary">Quản lý Bồi thường & Phạt</h3>
                    <div className="flex items-center gap-2 mt-1 text-sm text-blue-600 bg-blue-50 border border-blue-100 px-3 py-1 rounded-md">
                        <ExclamationTriangleIcon className="h-4 w-4"/>
                        <span>Danh sách ghi nhận sự cố & vi phạm (Chỉ theo dõi, không tính vào dòng tiền tại đây)</span>
                    </div>
                </div>
                
                {/* Filters */}
                <div className="flex flex-wrap items-center gap-3 bg-app-card p-2 rounded-lg border border-app shadow-sm">
                    <div className="flex items-center gap-2">
                        <CalendarDaysIcon className="h-4 w-4 text-gray-500" />
                        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className={inputClass + " w-32"} />
                        <span className="text-gray-400">-</span>
                        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className={inputClass + " w-32"} />
                    </div>
                     <div className="relative">
                        <input 
                            type="text" 
                            placeholder="Tìm HĐ, tên khách..." 
                            value={searchTerm} 
                            onChange={e => setSearchTerm(e.target.value)} 
                            className={`${inputClass} pl-8 w-48`}
                        />
                        <SearchIcon className="h-4 w-4 text-gray-400 absolute left-2 top-2.5" />
                    </div>
                </div>
             </div>
             
             {/* Summary Cards */}
             <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                 <div className="p-5 bg-white dark:bg-gray-800 rounded-lg shadow-sm border-l-4 border-red-500">
                    <p className="text-xs text-gray-500 uppercase font-bold">Tổng giá trị ghi nhận</p>
                    <p className="text-3xl font-bold text-red-600 mt-1">{totalAmount.toLocaleString('vi-VN')} đ</p>
                </div>
                <div className="p-5 bg-white dark:bg-gray-800 rounded-lg shadow-sm border-l-4 border-orange-400">
                    <p className="text-xs text-gray-500 uppercase font-bold">Số vụ việc phát sinh</p>
                    <p className="text-3xl font-bold text-orange-500 mt-1">{compensationData.length}</p>
                </div>
             </div>

             {/* List */}
             <div className="bg-app-card rounded-lg shadow-md border border-app overflow-hidden">
                <div className="p-4 border-b border-app bg-gray-50 dark:bg-gray-900/50 flex justify-between items-center">
                    <h4 className="font-bold text-gray-700 dark:text-gray-300">Danh sách chi tiết</h4>
                    <span className="text-xs text-gray-500 italic">* Dữ liệu được tổng hợp từ Hợp đồng & Kho</span>
                </div>
                {compensationData.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-white dark:bg-gray-800 text-xs uppercase text-gray-500 font-semibold border-b border-app">
                                <tr>
                                    <th className="px-4 py-3">Ngày ghi nhận</th>
                                    <th className="px-4 py-3">Hợp đồng</th>
                                    <th className="px-4 py-3">Khách hàng</th>
                                    <th className="px-4 py-3">Nguyên nhân / Chi tiết lỗi</th>
                                    <th className="px-4 py-3 text-center">Nguồn gốc</th>
                                    <th className="px-4 py-3 text-center">Loại</th>
                                    <th className="px-4 py-3 text-right">Giá trị (VND)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-app">
                                {compensationData.map((record) => (
                                    <tr key={record.id} className="hover:bg-app-hover transition-colors">
                                        <td className="px-4 py-3 font-mono text-gray-600">{new Date(record.date).toLocaleDateString('vi-VN')}</td>
                                        <td className="px-4 py-3">
                                            <button 
                                                onClick={() => onViewContract(record.contractId)}
                                                className="font-bold text-blue-600 hover:underline"
                                            >
                                                {record.contractId}
                                            </button>
                                        </td>
                                        <td className="px-4 py-3 font-medium text-app-primary">{record.customerName}</td>
                                        <td className="px-4 py-3 text-gray-600">{record.reason}</td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`text-[10px] px-2 py-1 rounded border ${record.source === 'Kho (Hư hỏng/Mất)' ? 'bg-purple-50 text-purple-700 border-purple-200' : 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                                                {record.source}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`px-2 py-1 text-xs rounded-full font-bold border ${
                                                record.type === 'Bồi thường' ? 'bg-red-100 text-red-700 border-red-200' :
                                                'bg-orange-100 text-orange-700 border-orange-200'
                                            }`}>
                                                {record.type}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono font-bold text-red-600">
                                            {record.amount.toLocaleString('vi-VN')}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="p-12 text-center text-gray-400 italic">
                        Không có dữ liệu bồi thường/phạt phù hợp với bộ lọc.
                    </div>
                )}
             </div>
        </div>
    );
};

export default Compensations;
