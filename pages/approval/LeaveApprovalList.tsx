
import React, { useState, useMemo } from 'react';
import { LeaveRequest, LateEarlyRequest, Staff } from '../../types';
import { useContracts, usePersonnel } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import ApprovalDetailView from './components/ApprovalDetailView';
import { ClockIcon, CheckCircleIcon, XMarkIcon, EyeIcon, FilterIcon, CalendarDaysIcon } from '../contracts/components/shared/Icons';
import SmartSearchSelect from '../../components/SmartSearchSelect';

const getStatusClass = (status: string) => {
    switch (status) {
        case 'Chờ duyệt': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300 border border-yellow-200';
        case 'Đã duyệt': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 border border-green-200';
        case 'Từ chối': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300 border border-red-200';
        default: return 'bg-gray-100 text-gray-800';
    }
}

// Generic type to handle both request kinds in the list
type AnyRequest = (LeaveRequest & { kind: 'leave' }) | (LateEarlyRequest & { kind: 'late_early' });

const LeaveApprovalList: React.FC = () => {
    const { user, checkPermission } = useAuth();
    const { staffList } = usePersonnel();
    const { leaveRequests, approveLeaveRequest, rejectLeaveRequest, lateEarlyRequests, approveLateEarlyRequest, rejectLateEarlyRequest, contracts, updateContract } = useContracts();
    
    // Change state to hold AnyRequest (not just LeaveRequest)
    const [selectedRequest, setSelectedRequest] = useState<AnyRequest | null>(null); 
    
    const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');

    // --- Filters State ---
    const [filterStaffId, setFilterStaffId] = useState<string>('');
    const [timeFilterType, setTimeFilterType] = useState<'month' | 'range' | 'date'>('month');
    const [filterMonth, setFilterMonth] = useState(() => new Date().toISOString().slice(0, 7)); // YYYY-MM
    const [filterDate, setFilterDate] = useState('');
    const [filterStartDate, setFilterStartDate] = useState('');
    const [filterEndDate, setFilterEndDate] = useState('');

    const isManager = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);
    const canApprove = isManager;

    const staffMap = useMemo(() => new Map<number, Staff>(staffList.map(s => [s.id, s])), [staffList]);
    
    const filteredRequests = useMemo<AnyRequest[]>(() => {
        const leaves = leaveRequests.map(r => ({ ...r, kind: 'leave' as const }));
        const lateEarly = lateEarlyRequests.map(r => ({ ...r, kind: 'late_early' as const }));
        let all: AnyRequest[] = [...leaves, ...lateEarly];

        // 1. Role Filtering
        if (!isManager && user) {
            all = all.filter(r => r.staffId === user.id);
        }

        // 2. Tab Filtering
        if (activeTab === 'pending') {
            all = all.filter(r => r.status === 'Chờ duyệt');
        } else {
            all = all.filter(r => r.status !== 'Chờ duyệt');

            // 3. Advanced Filtering (Only for History Tab)
            
            // Filter by Staff
            if (isManager && filterStaffId) {
                all = all.filter(r => String(r.staffId) === filterStaffId);
            }

            // Filter by Time
            const checkDate = (req: AnyRequest) => {
                const dateStr = req.kind === 'leave' ? req.startDate : req.date;
                
                if (timeFilterType === 'month' && filterMonth) {
                    return dateStr.startsWith(filterMonth);
                } else if (timeFilterType === 'date' && filterDate) {
                     // For Leave (range), check if filterDate is within range
                     if (req.kind === 'leave') {
                         return filterDate >= req.startDate && filterDate <= req.endDate;
                     }
                     return dateStr === filterDate;
                } else if (timeFilterType === 'range' && filterStartDate && filterEndDate) {
                    // Simple check: Start date of request falls in range
                     return dateStr >= filterStartDate && dateStr <= filterEndDate;
                }
                return true;
            };
            all = all.filter(checkDate);
        }

        return all.sort((a, b) => {
            const dateA = a.requestDate;
            const dateB = b.requestDate;
            return new Date(dateB).getTime() - new Date(dateA).getTime();
        });
    }, [leaveRequests, lateEarlyRequests, activeTab, isManager, user, filterStaffId, timeFilterType, filterMonth, filterDate, filterStartDate, filterEndDate]);

    const tabs = [
        { id: 'pending', label: 'Chờ duyệt', count: leaveRequests.filter(r=>r.status==='Chờ duyệt').length + lateEarlyRequests.filter(r=>r.status==='Chờ duyệt').length },
        { id: 'history', label: 'Lịch sử' },
    ];
    
    // Wrapper handlers to route approval based on type
    const handleDetailApprove = (requestId: string, approverId: number) => {
        if (!selectedRequest) return;
        if (selectedRequest.kind === 'leave') {
            approveLeaveRequest(requestId, approverId);
        } else {
            approveLateEarlyRequest(requestId, approverId);
        }
    };

    const handleDetailReject = (requestId: string, approverId: number, reason: string) => {
         if (!selectedRequest) return;
         if (selectedRequest.kind === 'leave') {
            rejectLeaveRequest(requestId, approverId, reason);
        } else {
            rejectLateEarlyRequest(requestId, approverId, reason);
        }
    };

    if (selectedRequest) {
        return (
            <ApprovalDetailView 
                request={selectedRequest}
                onBack={() => setSelectedRequest(null)}
                staffList={staffList}
                // Pass respective history lists
                allLeaveRequests={leaveRequests}
                allLateEarlyRequests={lateEarlyRequests}
                contracts={contracts}
                onApprove={handleDetailApprove}
                onReject={handleDetailReject}
                onUpdateContract={updateContract}
            />
        );
    }

    const renderList = (requests: AnyRequest[]) => {
        if (requests.length === 0) {
            return <p className="text-center text-app-secondary p-8 bg-gray-50 dark:bg-gray-800 rounded-lg border border-dashed border-gray-300 dark:border-gray-700">Không có đơn nào phù hợp.</p>;
        }

        return (
            <div className="overflow-x-auto border border-app rounded-lg bg-app-card shadow-sm animate-fade-in">
                <table className="w-full text-sm text-left text-app-secondary">
                    <thead className="text-xs uppercase bg-app-bg/50 border-b border-app font-semibold">
                        <tr>
                            <th className="px-4 py-3">Nhân viên</th>
                            <th className="px-4 py-3">Loại đơn</th>
                            <th className="px-4 py-3">Thời gian</th>
                            <th className="px-4 py-3">Lý do</th>
                            <th className="px-4 py-3 text-center">Trạng thái</th>
                            <th className="px-4 py-3 text-center">Thao tác</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-app">
                        {requests.map(req => (
                            <tr key={req.id} className="hover:bg-app-hover transition-colors">
                                <td className="px-4 py-3">
                                    <div className="font-bold text-app-primary">{staffMap.get(req.staffId)?.name || 'N/A'}</div>
                                    <div className="text-xs font-normal text-gray-500">{staffMap.get(req.staffId)?.team}</div>
                                </td>
                                <td className="px-4 py-3">
                                    {req.kind === 'leave' ? (
                                        <span className="text-purple-600 font-bold bg-purple-50 px-2 py-0.5 rounded border border-purple-100 text-xs">{(req as LeaveRequest).leaveType}</span>
                                    ) : (
                                        <span className="text-orange-600 font-bold bg-orange-50 px-2 py-0.5 rounded border border-orange-100 text-xs">{(req as LateEarlyRequest).type}</span>
                                    )}
                                </td>
                                <td className="px-4 py-3">
                                     {req.kind === 'leave' ? (
                                         <div className="flex flex-col">
                                             <span className="font-medium text-gray-700 dark:text-gray-300">{new Date((req as LeaveRequest).startDate).toLocaleDateString('vi-VN')}</span>
                                             <span className="text-xs text-gray-500">đến {new Date((req as LeaveRequest).endDate).toLocaleDateString('vi-VN')}</span>
                                         </div>
                                     ) : (
                                         <div>
                                             <div className="font-medium text-gray-700 dark:text-gray-300">{new Date((req as LateEarlyRequest).date).toLocaleDateString('vi-VN')}</div>
                                             <div className="text-xs font-bold text-blue-600 flex items-center gap-1 mt-0.5">
                                                 <ClockIcon className="h-3 w-3"/>
                                                 {(req as LateEarlyRequest).time} ({(req as LateEarlyRequest).minutes}p)
                                             </div>
                                         </div>
                                     )}
                                </td>
                                <td className="px-4 py-3 max-w-xs truncate" title={req.reason}>
                                    {req.reason}
                                </td>
                                <td className="px-4 py-3 text-center">
                                    <span className={`px-2 py-1 text-[10px] font-bold uppercase rounded-full ${getStatusClass(req.status)}`}>
                                        {req.status}
                                    </span>
                                </td>
                                <td className="px-4 py-3 text-center">
                                    <button 
                                        onClick={() => setSelectedRequest(req)}
                                        className="bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200 text-xs font-bold py-1.5 px-3 rounded shadow-sm transition-colors flex items-center justify-center gap-1 mx-auto"
                                    >
                                        <EyeIcon className="h-3 w-3"/> Chi tiết
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    };

    const inputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";

    return (
        <div className="space-y-4">
             <div className="border-b border-app">
                <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as any)}
                            className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors relative
                                ${activeTab === tab.id
                                    ? 'border-[var(--color-accent-500)] text-[var(--color-accent-600)] dark:text-[var(--color-accent-400)]'
                                    : 'border-transparent text-app-secondary hover:text-app-primary'
                                }
                            `}
                        >
                            {tab.label}
                            {/* Show count only for Pending tab and only if there are pending items */}
                            {tab.id === 'pending' && tab.count! > 0 && (
                                <span className="ml-2 px-2 py-0.5 text-[10px] font-bold text-white bg-red-500 rounded-full shadow-sm">
                                    {tab.count}
                                </span>
                            )}
                        </button>
                    ))}
                </nav>
            </div>

            {/* Filter Bar for History Tab */}
            {activeTab === 'history' && (
                <div className="bg-app-card p-3 rounded-lg border border-app flex flex-wrap gap-4 items-center animate-fade-in-up">
                    <div className="flex items-center gap-2">
                        <FilterIcon className="h-4 w-4 text-gray-500" />
                        <span className="text-sm font-semibold text-app-secondary">Bộ lọc:</span>
                    </div>
                    
                    {isManager && (
                         <div className="w-48">
                            <SmartSearchSelect 
                                value={filterStaffId}
                                onChange={setFilterStaffId}
                                options={[{value: '', label: 'Tất cả nhân viên'}, ...staffList.map(s => ({ value: String(s.id), label: s.name }))]}
                                placeholder="Lọc theo nhân viên"
                                className={inputClass}
                            />
                        </div>
                    )}

                    <div className="flex bg-app-bg rounded-md p-1 border border-app">
                        <select value={timeFilterType} onChange={e => setTimeFilterType(e.target.value as any)} className="bg-transparent border-none text-sm font-medium focus:ring-0 cursor-pointer text-app-primary py-1">
                            <option value="month">Theo Tháng</option>
                            <option value="date">Theo Ngày</option>
                            <option value="range">Khoảng ngày</option>
                        </select>
                    </div>

                    {timeFilterType === 'month' && (
                        <input type="month" value={filterMonth} onChange={e => setFilterMonth(e.target.value)} className={inputClass + " w-auto"} />
                    )}
                    {timeFilterType === 'date' && (
                        <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} className={inputClass + " w-auto"} />
                    )}
                    {timeFilterType === 'range' && (
                        <div className="flex items-center gap-2">
                            <input type="date" value={filterStartDate} onChange={e => setFilterStartDate(e.target.value)} className={inputClass + " w-auto"} />
                            <span className="text-gray-400">-</span>
                            <input type="date" value={filterEndDate} onChange={e => setFilterEndDate(e.target.value)} className={inputClass + " w-auto"} />
                        </div>
                    )}
                </div>
            )}

            {renderList(filteredRequests)}
        </div>
    );
};

export default LeaveApprovalList;
