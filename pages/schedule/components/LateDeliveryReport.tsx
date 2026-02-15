
import React, { useMemo, useState } from 'react';
import { Contract, SelectedContractItem, Staff, ComboPackage } from '../../../types';
import { getVietnamDateString, getVietnamTimeLogString } from '../../../utils/dateUtils';
import { ExclamationTriangleIcon, UserGroupIcon, CalendarDaysIcon, SearchIcon, FilterIcon, CheckBadgeIcon, XMarkIcon } from '../../contracts/components/shared/Icons';
import { formatContractDisplayId, extractContractNameSuffix } from '../../../utils/textUtils';
import SmartSearchSelect from '../../../components/SmartSearchSelect';

interface LateDeliveryReportProps {
    contracts: Contract[];
    staffList: Staff[];
    onViewContract: (id: string) => void;
}

interface LateRecord {
    contractId: string;
    contractSuffix: string; // New field for Zalo name suffix
    customerName: string;
    type: 'Edited Photo' | 'Printed Product';
    dueDate: string;
    actualDate: string; // Or current date if not done
    daysLate: number;
    staffId?: number;
    staffName: string;
    status: string;
    isDone: boolean;
}

const LateDeliveryReport: React.FC<LateDeliveryReportProps> = ({ contracts, staffList, onViewContract }) => {
    // --- FILTERS STATE ---
    const [dateRange, setDateRange] = useState<{ start: string, end: string }>(() => {
        const todayStr = getVietnamDateString();
        const [year, month] = todayStr.split('-').map(Number);
        const start = `${year}-${String(month).padStart(2, '0')}-01`;
        const lastDay = new Date(year, month, 0).getDate();
        const end = `${year}-${String(month).padStart(2, '0')}-${lastDay}`;
        return { start, end };
    });

    const [selectedType, setSelectedType] = useState<string>('all'); // all, edited, printed
    const [selectedStaffId, setSelectedStaffId] = useState<string>(''); // empty for all
    const [keyword, setKeyword] = useState<string>('');

    // Modal state for Staff List
    const [isStaffListModalOpen, setIsStaffListModalOpen] = useState(false);

    const staffMap = useMemo(() => new Map(staffList.map(s => [s.id, s.name])), [staffList]);

    const lateRecords = useMemo(() => {
        const records: LateRecord[] = [];
        const todayStr = getVietnamDateString();
        const today = new Date(todayStr); // 00:00 Vietnam Time

        // Filter contracts by Date Range (based on Due Date)
        const filterStart = new Date(dateRange.start); filterStart.setHours(0, 0, 0, 0);
        const filterEnd = new Date(dateRange.end); filterEnd.setHours(23, 59, 59, 999);

        contracts.forEach(contract => {
            if (contract.status === 'Đã hủy') return;

            // Keyword Filter (Contract ID or Customer Name)
            if (keyword) {
                const lowerKey = keyword.toLowerCase();
                if (!contract.id.toLowerCase().includes(lowerKey) && !contract.customerInfo.name.toLowerCase().includes(lowerKey)) {
                    return;
                }
            }

            const mainItem = contract.items.find(i => i.type === 'Gói Combo') as SelectedContractItem;
            if (!mainItem || !mainItem.productHandoverInfo) return;

            const handover = mainItem.productHandoverInfo;
            const history = handover.progressHistory || [];
            const suffix = extractContractNameSuffix(contract);

            // 1. Check Edited Photos
            if (selectedType === 'all' || selectedType === 'edited') {
                if (handover.editedPhotoInfo.returnDate) {
                    const dueDate = new Date(handover.editedPhotoInfo.returnDate);
                    dueDate.setHours(0, 0, 0, 0);

                    // Check if deadline is in selected range
                    if (dueDate >= filterStart && dueDate <= filterEnd) {
                        // Find completion time
                        const doneEntry = [...history].reverse().find(h =>
                            h.status === 'Đã sửa chờ kiểm tra' ||
                            h.status === 'Sửa OK Chờ gửi in' ||
                            h.status === 'Bàn giao khách hàng ok'
                        );

                        let actualDate = today;
                        let isDone = false;

                        if (doneEntry) {
                            actualDate = new Date(doneEntry.date);
                            actualDate.setHours(0, 0, 0, 0);
                            isDone = true;
                        }

                        // STAFF FILTER CHECK
                        const responsibleStaffId = handover.assignedStaffId;
                        if (selectedStaffId && String(responsibleStaffId) !== selectedStaffId) {
                            // Skip if filtering by staff and this task is not theirs
                        } else {
                            if (actualDate > dueDate) {
                                const diffTime = Math.abs(actualDate.getTime() - dueDate.getTime());
                                const daysLate = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                                records.push({
                                    contractId: contract.id,
                                    contractSuffix: suffix,
                                    customerName: contract.customerInfo.name,
                                    type: 'Edited Photo',
                                    dueDate: handover.editedPhotoInfo.returnDate,
                                    actualDate: isDone ? doneEntry!.date : getVietnamTimeLogString(),
                                    daysLate,
                                    staffId: handover.assignedStaffId,
                                    staffName: staffMap.get(handover.assignedStaffId || 0) || 'Chưa phân công',
                                    status: handover.productHandoverStatus || 'Mới tạo',
                                    isDone
                                });
                            }
                        }
                    }
                }
            }

            // 2. Check Printed Products
            if (selectedType === 'all' || selectedType === 'printed') {
                const pkg = mainItem.item as ComboPackage;
                const hasPrints = (pkg.productInfo?.includedPrints?.length || 0) > 0 || (handover.printedProductInfo?.addedProducts?.length || 0) > 0;

                if (hasPrints && handover.printedProductInfo.returnDate) {
                    const dueDate = new Date(handover.printedProductInfo.returnDate);
                    dueDate.setHours(0, 0, 0, 0);

                    if (dueDate >= filterStart && dueDate <= filterEnd) {
                        const doneEntry = [...history].reverse().find(h => h.status === 'Bàn giao khách hàng ok');
                        let actualDate = today;
                        let isDone = false;

                        if (doneEntry) {
                            actualDate = new Date(doneEntry.date);
                            actualDate.setHours(0, 0, 0, 0);
                            isDone = true;
                        }

                        if (selectedStaffId) {
                            // Skip print records when filtering by specific staff ID for now
                        } else {
                            if (actualDate > dueDate) {
                                const diffTime = Math.abs(actualDate.getTime() - dueDate.getTime());
                                const daysLate = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                                records.push({
                                    contractId: contract.id,
                                    contractSuffix: suffix,
                                    customerName: contract.customerInfo.name,
                                    type: 'Printed Product',
                                    dueDate: handover.printedProductInfo.returnDate,
                                    actualDate: isDone ? doneEntry!.date : getVietnamTimeLogString(),
                                    daysLate,
                                    staffId: undefined,
                                    staffName: 'Lễ Tân / Xưởng in',
                                    status: handover.productHandoverStatus || '...',
                                    isDone
                                });
                            }
                        }
                    }
                }
            }

        });

        return records.sort((a, b) => b.daysLate - a.daysLate);
    }, [contracts, dateRange, selectedType, selectedStaffId, keyword, staffMap]);

    // --- Summary Statistics ---
    const summaryStats = useMemo(() => {
        const totalLate = lateRecords.length;
        const uniqueContracts = new Set(lateRecords.map(r => r.contractId)).size;

        // Fix: Use type predicate to ensure ID is number to prevent Typescript error
        const uniqueStaff = new Set(
            lateRecords
                .map(r => r.staffId)
                .filter((id): id is number => id !== undefined)
        );

        // Group Late Counts by Staff for Modal
        const staffLateCounts: Record<number, number> = {};
        lateRecords.forEach(rec => {
            if (rec.staffId) {
                staffLateCounts[rec.staffId] = (staffLateCounts[rec.staffId] || 0) + 1;
            }
        });

        const staffListDetails = Array.from(uniqueStaff).map(unknownId => {
            const id = unknownId as number;
            return {
                id,
                name: staffMap.get(id) || 'Unknown',
                count: staffLateCounts[id] || 0
            };
        }).sort((a, b) => b.count - a.count);

        return { totalLate, uniqueContracts, uniqueStaff: uniqueStaff.size, staffListDetails };
    }, [lateRecords, staffMap]);

    const handleStaffClick = (staffId: number) => {
        setSelectedStaffId(String(staffId));
        setIsStaffListModalOpen(false);
    };

    const inputClass = "block w-full rounded-md border-app bg-white dark:bg-gray-800 shadow-sm focus:border-orange-500 focus:ring-orange-500 sm:text-sm p-2 text-app-primary border border-gray-300 dark:border-gray-600";

    return (
        <div className="space-y-6 animate-fade-in flex flex-col h-full">
            {/* Staff List Modal */}
            {isStaffListModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-60 z-[100] flex justify-center items-center p-4" onClick={() => setIsStaffListModalOpen(false)}>
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md overflow-hidden" onClick={e => e.stopPropagation()}>
                        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-900">
                            <h3 className="font-bold text-lg text-gray-800 dark:text-white">Nhân sự có việc trễ hạn</h3>
                            <button onClick={() => setIsStaffListModalOpen(false)} className="text-gray-400 hover:text-gray-600"><XMarkIcon className="h-6 w-6" /></button>
                        </div>
                        <div className="p-4 max-h-[60vh] overflow-y-auto space-y-2">
                            {summaryStats.staffListDetails.length > 0 ? (
                                summaryStats.staffListDetails.map(staff => (
                                    <button
                                        key={staff.id}
                                        onClick={() => handleStaffClick(staff.id)}
                                        className="w-full flex justify-between items-center p-3 rounded-lg border border-gray-100 dark:border-gray-700 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors text-left"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-bold text-xs">
                                                {staff.name.charAt(0)}
                                            </div>
                                            <span className="font-medium text-gray-700 dark:text-gray-200">{staff.name}</span>
                                        </div>
                                        <span className="bg-red-100 text-red-600 px-2 py-1 rounded-full text-xs font-bold">
                                            {staff.count} trễ
                                        </span>
                                    </button>
                                ))
                            ) : (
                                <p className="text-center text-gray-500 italic">Không có nhân sự nào được ghi nhận.</p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* SUMMARY CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 shrink-0">
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border-l-4 border-red-500 flex items-center justify-between">
                    <div>
                        <p className="text-xs text-gray-500 font-bold uppercase">Tổng vụ việc trễ hạn</p>
                        <p className="text-2xl font-bold text-red-600">{summaryStats.totalLate}</p>
                    </div>
                    <div className="p-3 bg-red-50 rounded-full text-red-500"><ExclamationTriangleIcon className="h-6 w-6" /></div>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border-l-4 border-orange-500 flex items-center justify-between">
                    <div>
                        <p className="text-xs text-gray-500 font-bold uppercase">Số Hợp đồng bị ảnh hưởng</p>
                        <p className="text-2xl font-bold text-orange-600">{summaryStats.uniqueContracts}</p>
                    </div>
                    <div className="p-3 bg-orange-50 rounded-full text-orange-500"><CalendarDaysIcon className="h-6 w-6" /></div>
                </div>
                <div
                    className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border-l-4 border-blue-500 flex items-center justify-between cursor-pointer hover:shadow-md transition-shadow group"
                    onClick={() => setIsStaffListModalOpen(true)}
                >
                    <div>
                        <p className="text-xs text-gray-500 font-bold uppercase group-hover:text-blue-600">Nhân sự liên quan</p>
                        <p className="text-2xl font-bold text-blue-600">{summaryStats.uniqueStaff}</p>
                        <p className="text-[10px] text-blue-500 underline mt-1">Xem danh sách</p>
                    </div>
                    <div className="p-3 bg-blue-50 rounded-full text-blue-500 group-hover:bg-blue-100 transition-colors"><UserGroupIcon className="h-6 w-6" /></div>
                </div>
            </div>

            {/* FILTERS */}
            <div className="bg-app-card p-4 rounded-lg border border-app shadow-sm shrink-0">
                <div className="flex flex-col md:flex-row gap-4 items-end">
                    <div className="flex-grow grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 w-full">
                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Từ ngày</label>
                            <input type="date" value={dateRange.start} onChange={e => setDateRange(prev => ({ ...prev, start: e.target.value }))} className={inputClass} />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Đến ngày</label>
                            <input type="date" value={dateRange.end} onChange={e => setDateRange(prev => ({ ...prev, end: e.target.value }))} className={inputClass} />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Loại vi phạm</label>
                            <select value={selectedType} onChange={e => setSelectedType(e.target.value)} className={inputClass}>
                                <option value="all">Tất cả</option>
                                <option value="edited">Trả File sửa</option>
                                <option value="printed">Trả Ảnh in</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Nhân sự phụ trách</label>
                            <SmartSearchSelect
                                value={selectedStaffId}
                                onChange={setSelectedStaffId}
                                options={[{ value: '', label: 'Tất cả nhân sự' }, ...staffList.map(s => ({ value: String(s.id), label: s.name }))]}
                                placeholder="Chọn nhân viên..."
                                className={inputClass}
                            />
                        </div>
                    </div>
                    <div className="w-full md:w-64">
                        <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Tìm kiếm</label>
                        <div className="relative">
                            <input
                                type="text"
                                value={keyword}
                                onChange={e => setKeyword(e.target.value)}
                                placeholder="Mã HĐ, Tên khách..."
                                className={`${inputClass} pl-8`}
                            />
                            <SearchIcon className="h-4 w-4 text-gray-400 absolute left-2.5 top-2.5" />
                        </div>
                    </div>
                </div>
            </div>

            {/* TABLE */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 flex flex-col flex-grow overflow-hidden min-h-[400px]">
                <div className="overflow-auto flex-grow custom-scrollbar">
                    <table className="w-full text-sm text-left relative">
                        <thead className="bg-gray-50 dark:bg-gray-900 text-gray-500 font-bold border-b border-gray-200 dark:border-gray-700 sticky top-0 z-10 shadow-sm">
                            <tr>
                                <th className="p-3">Hợp đồng</th>
                                <th className="p-3">Loại vi phạm</th>
                                <th className="p-3">Nhân sự phụ trách</th>
                                <th className="p-3 text-center">Ngày hẹn</th>
                                <th className="p-3 text-center">Ngày xong / Hiện tại</th>
                                <th className="p-3 text-center">Trễ (Ngày)</th>
                                <th className="p-3 text-center">Tình trạng</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                            {lateRecords.map((rec, idx) => (
                                <tr key={`${rec.contractId}-${rec.type}-${idx}`} className="hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors">
                                    <td className="p-3">
                                        <button onClick={() => onViewContract(rec.contractId)} className="font-bold text-blue-600 hover:underline block">
                                            {rec.contractId}
                                        </button>
                                        <div className="text-[10px] text-gray-500 italic mt-0.5 max-w-[150px] truncate">
                                            ({rec.contractSuffix})
                                        </div>
                                        <p className="text-xs text-gray-500 mt-0.5">{rec.customerName}</p>
                                    </td>
                                    <td className="p-3">
                                        <span className={`px-2 py-1 rounded text-xs font-bold ${rec.type === 'Edited Photo' ? 'bg-cyan-100 text-cyan-800' : 'bg-purple-100 text-purple-800'}`}>
                                            {rec.type === 'Edited Photo' ? 'Trả File sửa' : 'Trả Ảnh in'}
                                        </span>
                                    </td>
                                    <td className="p-3">
                                        <div className="flex items-center gap-2">
                                            <UserGroupIcon className="h-4 w-4 text-gray-400" />
                                            <span className={rec.staffId ? 'font-medium' : 'italic text-gray-500'}>{rec.staffName}</span>
                                        </div>
                                    </td>
                                    <td className="p-3 text-center font-mono">{new Date(rec.dueDate).toLocaleDateString('vi-VN')}</td>
                                    <td className="p-3 text-center font-mono">
                                        {new Date(rec.actualDate).toLocaleDateString('vi-VN')}
                                        {!rec.isDone && <span className="block text-[10px] text-red-500 font-bold">(Chưa xong)</span>}
                                    </td>
                                    <td className="p-3 text-center">
                                        <span className="font-bold text-red-600 text-lg">{rec.daysLate}</span>
                                    </td>
                                    <td className="p-3 text-center">
                                        <span className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded">{rec.status}</span>
                                    </td>
                                </tr>
                            ))}
                            {lateRecords.length === 0 && (
                                <tr><td colSpan={7} className="p-12 text-center text-gray-400 italic">
                                    <div className="flex flex-col items-center gap-2">
                                        <CheckBadgeIcon className="h-10 w-10 text-green-500 opacity-50" />
                                        <span>Tuyệt vời! Không có trường hợp trễ hạn nào trong khoảng thời gian này.</span>
                                    </div>
                                </td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default LateDeliveryReport;
