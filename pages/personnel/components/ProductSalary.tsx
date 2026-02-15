
import React, { useState, useMemo, useEffect } from 'react';
import { SalaryRecord, Staff } from '../../../types';
import { getVietnamToday } from '../../../utils/dateUtils';
import SmartSearchSelect from '../../../components/SmartSearchSelect';
import { useContracts } from '../../../contexts/AppContext';
import { BanknotesIcon, ClockIcon, CalendarDaysIcon, SearchIcon, CheckBadgeIcon } from '../../contracts/components/shared/Icons';
import { extractContractNameSuffix } from '../../../utils/textUtils';

interface ProductSalaryProps {
    actualRecords: SalaryRecord[];
    estimatedRecords: SalaryRecord[];
    staffList: Staff[];
    initialFilters?: {
        staffId?: string;
        month?: string;
        isLocked?: boolean;
    } | null;
}

const ProductSalary: React.FC<ProductSalaryProps> = ({ actualRecords, estimatedRecords, staffList, initialFilters }) => {
    const { contracts } = useContracts();
    const [viewMode, setViewMode] = useState<'actual' | 'estimated'>('actual');
    
    const today = getVietnamToday();
    const defaultMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    
    // Default States
    const [timeFilterType, setTimeFilterType] = useState<'month' | 'year' | 'range'>('month');
    const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
    const [selectedYear, setSelectedYear] = useState(String(today.getFullYear()));
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    
    const [staffId, setStaffId] = useState('');
    const [contractId, setContractId] = useState(''); 
    
    const [isStaffLocked, setIsStaffLocked] = useState(false);

    // Sync state with initialFilters whenever it changes (or on mount)
    useEffect(() => {
        if (initialFilters) {
            // Apply Staff Filter
            if (initialFilters.staffId) {
                setStaffId(initialFilters.staffId);
            }
            
            // Apply Month Filter
            if (initialFilters.month) {
                setTimeFilterType('month');
                setSelectedMonth(initialFilters.month);
            }

            // Apply Lock Status
            if (initialFilters.isLocked !== undefined) {
                setIsStaffLocked(initialFilters.isLocked);
            }
            
            // Default to Actual view for Drill-down
            setViewMode('actual');
        } else {
            // If explicitly null (reset), unlock staff but keep other filters as is (or reset if desired)
            setIsStaffLocked(false);
        }
    }, [initialFilters]);

    const recordsToDisplay = viewMode === 'actual' ? actualRecords : estimatedRecords;

    const filteredRecords = useMemo(() => {
        return recordsToDisplay.filter(record => {
            if (record.staffId === 999 || record.staffId === 998) return false;

            const d = new Date(record.date);
            d.setHours(0,0,0,0);

            // Time Filter
            if (timeFilterType === 'month') {
                if (!selectedMonth) return false;
                const [y, m] = selectedMonth.split('-').map(Number);
                if (d.getFullYear() !== y || d.getMonth() + 1 !== m) return false;
            } else if (timeFilterType === 'year') {
                if (d.getFullYear() !== Number(selectedYear)) return false;
            } else if (timeFilterType === 'range') {
                const s = startDate ? new Date(startDate) : null;
                const e = endDate ? new Date(endDate) : null;
                if (s) s.setHours(0,0,0,0);
                if (e) e.setHours(23,59,59,999);
                if (s && d < s) return false;
                if (e && d > e) return false;
            }

            // Staff Filter
            if (staffId && String(record.staffId) !== staffId) return false;

            // Contract Filter
            if (contractId && !record.contractId.toLowerCase().includes(contractId.toLowerCase())) return false;
            
            return true;
        }).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [recordsToDisplay, timeFilterType, selectedMonth, selectedYear, startDate, endDate, staffId, contractId]);

    // --- GROUPING LOGIC FOR ROWSPAN ---
    // Structure: Date -> [ Contract -> [Records] ]
    const groupedData = useMemo(() => {
        const groups: {
            date: string;
            dateRowSpan: number;
            contracts: {
                contractId: string;
                contractRowSpan: number;
                records: SalaryRecord[];
                suffix: string;
            }[]
        }[] = [];

        // 1. Group by Date first
        const dateMap = new Map<string, SalaryRecord[]>();
        filteredRecords.forEach(r => {
            const d = new Date(r.date).toISOString().split('T')[0];
            if(!dateMap.has(d)) dateMap.set(d, []);
            dateMap.get(d)!.push(r);
        });

        // 2. Process each Date
        dateMap.forEach((dateRecords, date) => {
            // Group by Contract within this Date
            const contractMap = new Map<string, SalaryRecord[]>();
            dateRecords.forEach(r => {
                if(!contractMap.has(r.contractId)) contractMap.set(r.contractId, []);
                contractMap.get(r.contractId)!.push(r);
            });

            const contractGroups: {
                contractId: string;
                contractRowSpan: number;
                records: SalaryRecord[];
                suffix: string;
            }[] = [];

            contractMap.forEach((recs, cId) => {
                const contract = contracts.find(c => c.id === cId);
                const suffix = extractContractNameSuffix(contract);
                
                contractGroups.push({
                    contractId: cId,
                    contractRowSpan: recs.length,
                    records: recs,
                    suffix: suffix
                });
            });

            groups.push({
                date: date,
                dateRowSpan: dateRecords.length, // Total rows for this date
                contracts: contractGroups
            });
        });

        // Sort by Date Descending
        return groups.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [filteredRecords, contracts]);

    const totalAmount = useMemo(() => filteredRecords.reduce((sum, r) => sum + r.amount, 0), [filteredRecords]);
    const visibleStaffList = useMemo(() => staffList.filter(s => s.id !== 999 && s.id !== 998), [staffList]);
    const inputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-1.5 text-app-primary disabled:bg-gray-200 dark:disabled:bg-gray-700 disabled:cursor-not-allowed";

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header & Tabs */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h3 className="text-xl font-semibold text-app-primary">Lương Sản Phẩm</h3>
                    <p className="text-xs text-app-secondary mt-1">Theo dõi chi tiết công việc và thù lao theo đầu việc.</p>
                </div>
                
                {/* View Mode Tabs */}
                <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-lg border border-app">
                    <button
                        onClick={() => setViewMode('actual')}
                        className={`flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-md transition-all ${
                            viewMode === 'actual'
                                ? 'bg-white dark:bg-gray-700 shadow text-green-600'
                                : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                        <CheckBadgeIcon className="h-4 w-4" />
                        Thực tế (Đã nhận)
                    </button>
                    <button
                        onClick={() => setViewMode('estimated')}
                        className={`flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-md transition-all ${
                            viewMode === 'estimated'
                                ? 'bg-white dark:bg-gray-700 shadow text-blue-600'
                                : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                        <ClockIcon className="h-4 w-4" />
                        Dự kiến (Chưa xong)
                    </button>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-app-card p-4 rounded-lg border border-app flex flex-wrap gap-4 items-end shadow-sm">
                 <div className="flex items-center gap-2">
                    <CalendarDaysIcon className="h-5 w-5 text-gray-400" />
                    <select value={timeFilterType} onChange={e => setTimeFilterType(e.target.value as any)} className="text-sm border-none bg-transparent font-medium text-app-primary focus:ring-0 cursor-pointer" disabled={!!initialFilters?.month}>
                        <option value="month">Theo Tháng</option>
                        <option value="year">Theo Năm</option>
                        <option value="range">Khoảng ngày</option>
                    </select>
                    <div className="h-4 w-px bg-gray-300 mx-1"></div>
                </div>
                
                {timeFilterType === 'month' && (
                    <input type="month" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} className={inputClass + " w-auto"} disabled={!!initialFilters?.month} />
                )}
                
                {timeFilterType === 'year' && (
                    <select value={selectedYear} onChange={e => setSelectedYear(e.target.value)} className={inputClass + " w-auto"}>
                        {Array.from({length: 5}, (_, i) => new Date().getFullYear() - i).map(y => (
                            <option key={y} value={y}>Năm {y}</option>
                        ))}
                    </select>
                )}

                {timeFilterType === 'range' && (
                    <div className="flex items-center gap-2">
                        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className={inputClass} />
                        <span>-</span>
                        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className={inputClass} />
                    </div>
                )}
                
                <div className="w-48">
                    <SmartSearchSelect
                        value={staffId}
                        onChange={setStaffId}
                        options={[
                            { value: '', label: 'Tất cả nhân viên' },
                            ...visibleStaffList.map(s => ({ value: String(s.id), label: s.name }))
                        ]}
                        placeholder="Lọc theo nhân viên"
                        className={inputClass}
                        disabled={isStaffLocked} 
                    />
                </div>
                
                <div className="relative w-48">
                    <input 
                        type="text" 
                        value={contractId} 
                        onChange={e => setContractId(e.target.value)} 
                        placeholder="Tìm mã HĐ..." 
                        className={inputClass + " pl-8"}
                    />
                    <SearchIcon className="h-4 w-4 text-gray-400 absolute left-2.5 top-2" />
                </div>
            </div>
            
            {/* Total Summary */}
            <div className={`p-4 rounded-lg border flex justify-between items-center ${viewMode === 'actual' ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800' : 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800'}`}>
                <div>
                    <span className={`block text-xs font-bold uppercase ${viewMode === 'actual' ? 'text-green-700' : 'text-blue-700'}`}>
                        Tổng lương {viewMode === 'actual' ? 'thực tế' : 'dự kiến'}
                    </span>
                    <span className="text-xs text-app-secondary">
                        (Dựa trên {filteredRecords.length} đầu việc)
                    </span>
                </div>
                <span className={`text-2xl font-black ${viewMode === 'actual' ? 'text-green-600' : 'text-blue-600'}`}>
                    {totalAmount.toLocaleString('vi-VN')} đ
                </span>
            </div>

            {/* Main Table */}
            <div className="bg-app-card rounded-lg border border-app overflow-hidden shadow-sm">
                <table className="w-full text-sm text-left text-app-secondary">
                    <thead className="text-xs uppercase bg-gray-100 dark:bg-gray-700 text-gray-500 font-bold border-b border-app">
                        <tr>
                            <th className="px-4 py-3 w-[120px]">Ngày</th>
                            <th className="px-4 py-3 w-[200px]">Hợp đồng</th>
                            <th className="px-4 py-3">Công việc</th>
                            <th className="px-4 py-3 text-right w-[150px]">Số tiền (VND)</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-app">
                        {groupedData.length > 0 ? (
                            groupedData.map((dateGroup, dateIdx) => {
                                // Iterate contracts within date
                                return dateGroup.contracts.map((contractGroup, cIdx) => {
                                    // Iterate records within contract
                                    return contractGroup.records.map((record, rIdx) => {
                                        const isFirstOfDate = cIdx === 0 && rIdx === 0;
                                        const isFirstOfContract = rIdx === 0;
                                        const staff = staffList.find(s => s.id === record.staffId);
                                        const rowBg = dateIdx % 2 === 0 ? 'bg-white dark:bg-gray-800' : 'bg-gray-50/50 dark:bg-gray-800/50';

                                        return (
                                            <tr key={record.id} className={`${rowBg} hover:bg-app-hover transition-colors`}>
                                                
                                                {/* DATE COLUMN (Merged) */}
                                                {isFirstOfDate && (
                                                    <td 
                                                        className="px-4 py-3 font-mono align-top border-r border-app/30 font-medium text-gray-700 dark:text-gray-300"
                                                        rowSpan={dateGroup.dateRowSpan}
                                                    >
                                                        {new Date(dateGroup.date).toLocaleDateString('vi-VN')}
                                                    </td>
                                                )}

                                                {/* CONTRACT COLUMN (Merged) */}
                                                {isFirstOfContract && (
                                                    <td 
                                                        className="px-4 py-3 align-top border-r border-app/30"
                                                        rowSpan={contractGroup.contractRowSpan}
                                                    >
                                                        <div className="font-bold text-blue-600 dark:text-blue-400 font-mono">
                                                            {contractGroup.contractId}
                                                        </div>
                                                        {contractGroup.suffix && (
                                                            <div className="text-xs text-gray-500 italic mt-0.5 break-words">
                                                                ({contractGroup.suffix})
                                                            </div>
                                                        )}
                                                    </td>
                                                )}

                                                {/* TASK INFO */}
                                                <td className="px-4 py-2 align-top">
                                                    <div className="flex justify-between items-start gap-2">
                                                        <span className="text-app-primary">{record.description}</span>
                                                        <span className="text-[10px] bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-gray-500 font-bold whitespace-nowrap">
                                                            {staff?.name || 'Unknown'}
                                                        </span>
                                                    </div>
                                                </td>

                                                {/* AMOUNT */}
                                                <td className={`px-4 py-2 text-right font-mono font-bold align-top ${viewMode === 'actual' ? 'text-green-600' : 'text-blue-600'}`}>
                                                    {record.amount.toLocaleString('vi-VN')}
                                                </td>
                                            </tr>
                                        );
                                    });
                                });
                            })
                        ) : (
                            <tr>
                                <td colSpan={4} className="text-center p-12 text-gray-400 italic">
                                    Không có dữ liệu {viewMode === 'actual' ? 'lương thực tế' : 'lương dự kiến'} trong khoảng thời gian này.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default ProductSalary;
