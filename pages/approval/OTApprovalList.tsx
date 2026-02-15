
import React, { useState, useMemo, useEffect } from 'react';
import { OTRequest, Staff } from '../../types';
import { useContracts, usePersonnel } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { ClockIcon, CheckCircleIcon, XMarkIcon, FilterIcon, CalendarDaysIcon } from '../contracts/components/shared/Icons';
import SmartSearchSelect from '../../components/SmartSearchSelect';

const getStatusClass = (status: string) => {
    switch (status) {
        case 'Chờ duyệt': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300 border border-yellow-200';
        case 'Đã duyệt': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 border border-green-200';
        case 'Từ chối': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300 border border-red-200';
        default: return 'bg-gray-100 text-gray-800';
    }
}

// --- OT Action Modal ---
const OTDecisionModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    type: 'approve' | 'reject';
    request: OTRequest | null;
    onConfirm: (data: any) => void;
    canEditTime: boolean;
    staffName?: string;
}> = ({ isOpen, onClose, type, request, onConfirm, canEditTime, staffName }) => {
    const [minutes, setMinutes] = useState(0);
    const [reason, setReason] = useState('');

    useEffect(() => {
        if (isOpen && request) {
            setMinutes(request.minutes);
            setReason('');
        }
    }, [isOpen, request]);

    if (!isOpen || !request) return null;

    const handleSubmit = () => {
        if (type === 'approve') {
             if (minutes < 0) { alert('Số phút không hợp lệ'); return; }
             onConfirm({ finalMinutes: minutes });
        } else {
             if (!reason.trim()) { alert('Vui lòng nhập lý do từ chối'); return; }
             onConfirm({ reason });
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[100] flex justify-center items-center p-4 animate-fade-in" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
                <h3 className={`text-xl font-bold mb-4 flex items-center gap-2 ${type === 'approve' ? 'text-green-600' : 'text-red-600'}`}>
                    {type === 'approve' ? <CheckCircleIcon className="h-6 w-6"/> : <XMarkIcon className="h-6 w-6"/>}
                    {type === 'approve' ? 'Phê duyệt OT' : 'Từ chối OT'}
                </h3>
                
                <div className="space-y-4">
                    <div className="text-sm bg-gray-50 dark:bg-gray-900 p-3 rounded-md border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 space-y-1">
                        <p><strong>Nhân viên:</strong> {staffName}</p>
                        <p><strong>Ngày:</strong> {new Date(request.date).toLocaleDateString('vi-VN')}</p>
                        <p><strong>Đăng ký:</strong> {request.minutes} phút ({request.startTime} - {request.endTime})</p>
                        <p><strong>Lý do:</strong> {request.reason}</p>
                    </div>

                    {type === 'approve' ? (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                                Số phút được tính lương {canEditTime ? '(Có thể sửa)' : '(Cố định)'}
                            </label>
                            <input 
                                type="number" 
                                value={minutes} 
                                onChange={e => setMinutes(Number(e.target.value))}
                                className={`w-full p-2 border rounded-md font-bold text-lg text-center ${canEditTime ? 'border-green-500 text-green-700 focus:ring-green-500' : 'bg-gray-100 text-gray-500 cursor-not-allowed'}`}
                                disabled={!canEditTime}
                            />
                            {canEditTime && <p className="text-xs text-gray-500 mt-1 italic">Giám đốc/Phó GĐ có quyền điều chỉnh thời gian thực tế.</p>}
                        </div>
                    ) : (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                                Lý do từ chối <span className="text-red-500">*</span>
                            </label>
                            <textarea 
                                value={reason}
                                onChange={e => setReason(e.target.value)}
                                className="w-full p-2 border rounded-md focus:ring-red-500 focus:border-red-500"
                                rows={3}
                                placeholder="Nhập lý do..."
                                autoFocus
                            />
                        </div>
                    )}

                    <div className="flex justify-end gap-3 pt-2">
                        <button onClick={onClose} className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 rounded text-gray-700 dark:text-gray-200 font-medium transition-colors">Hủy</button>
                        <button 
                            onClick={handleSubmit} 
                            className={`px-6 py-2 rounded text-white font-bold shadow-md transition-colors ${type === 'approve' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}
                        >
                            Xác nhận
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

const OTApprovalList: React.FC = () => {
    const { user, checkPermission } = useAuth();
    const { staffList } = usePersonnel();
    const { otRequests, approveOTRequest, rejectOTRequest } = useContracts();
    
    const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
    
    // --- Filters State ---
    const [filterStaffId, setFilterStaffId] = useState<string>('');
    const [timeFilterType, setTimeFilterType] = useState<'month' | 'range' | 'date'>('month');
    const [filterMonth, setFilterMonth] = useState(() => new Date().toISOString().slice(0, 7)); // YYYY-MM
    const [filterDate, setFilterDate] = useState('');
    const [filterStartDate, setFilterStartDate] = useState('');
    const [filterEndDate, setFilterEndDate] = useState('');

    // Modal State
    const [modalConfig, setModalConfig] = useState<{
        isOpen: boolean;
        type: 'approve' | 'reject';
        request: OTRequest | null;
    }>({ isOpen: false, type: 'approve', request: null });
    
    // Quyền: Leader, Phó GĐ, GĐ được duyệt. GĐ/Phó GĐ được sửa thời gian.
    const isManager = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);
    const canApprove = isManager;
    const canEditTime = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);

    const staffMap = useMemo(() => new Map<number, Staff>(staffList.map(s => [s.id, s])), [staffList]);

    // Derived Lists
    const filteredRequests = useMemo(() => {
        let list = otRequests;

        // 1. Role Filtering
        if (!isManager && user) {
            // Normal staff only see their own requests
            list = list.filter(r => r.staffId === user.id);
        }

        // 2. Tab Filtering
        if (activeTab === 'pending') {
            list = list.filter(r => r.status === 'Chờ duyệt');
        } else {
            list = list.filter(r => r.status !== 'Chờ duyệt');
            
            // 3. Advanced Filtering (Only for History Tab)
            
            // Filter by Staff (Manager only)
            if (isManager && filterStaffId) {
                list = list.filter(r => String(r.staffId) === filterStaffId);
            }

            // Filter by Time
            if (timeFilterType === 'month' && filterMonth) {
                list = list.filter(r => r.date.startsWith(filterMonth));
            } else if (timeFilterType === 'date' && filterDate) {
                 list = list.filter(r => r.date === filterDate);
            } else if (timeFilterType === 'range' && filterStartDate && filterEndDate) {
                list = list.filter(r => r.date >= filterStartDate && r.date <= filterEndDate);
            }
        }

        // Sort by Date Descending
        return list.sort((a, b) => new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime());
    }, [otRequests, activeTab, isManager, user, filterStaffId, timeFilterType, filterMonth, filterDate, filterStartDate, filterEndDate]);

    const openModal = (type: 'approve' | 'reject', req: OTRequest) => {
        setModalConfig({ isOpen: true, type, request: req });
    };

    const handleConfirmAction = (data: any) => {
        if (!user || !modalConfig.request) return;
        
        if (modalConfig.type === 'approve') {
            approveOTRequest(modalConfig.request.id, user.id, data.finalMinutes);
        } else {
            rejectOTRequest(modalConfig.request.id, user.id, data.reason);
        }
        setModalConfig({ ...modalConfig, isOpen: false });
    };

    const renderList = (requests: OTRequest[]) => {
        if (requests.length === 0) return <p className="text-center text-app-secondary p-8 bg-gray-50 dark:bg-gray-800 rounded-lg border border-dashed border-gray-300 dark:border-gray-700">Không có dữ liệu phù hợp.</p>;

        return (
            <div className="overflow-x-auto border border-app rounded-lg bg-app-card shadow-sm animate-fade-in">
                <table className="w-full text-sm text-left text-app-secondary">
                    <thead className="text-xs uppercase bg-app-bg/50 border-b border-app font-semibold">
                        <tr>
                            <th className="px-4 py-3">Nhân viên</th>
                            <th className="px-4 py-3">Thời gian OT</th>
                            <th className="px-4 py-3">Lý do / Hợp đồng</th>
                            <th className="px-4 py-3 text-center">Đăng ký</th>
                            <th className="px-4 py-3 text-center">Duyệt</th>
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
                                    <div className="font-semibold text-blue-600 dark:text-blue-400">
                                        {new Date(req.date).toLocaleDateString('vi-VN')}
                                    </div>
                                    <div className="text-xs flex items-center gap-1 mt-0.5">
                                        <ClockIcon className="h-3 w-3" />
                                        {req.startTime} - {req.endTime}
                                    </div>
                                </td>
                                <td className="px-4 py-3 max-w-[200px]">
                                    <p className="truncate font-medium text-app-primary" title={req.reason}>{req.reason}</p>
                                    {req.contractId && (
                                        <span className="inline-block bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-1.5 py-0.5 rounded text-[10px] border border-gray-200 dark:border-gray-600 mt-1">
                                            HĐ: {req.contractId}
                                        </span>
                                    )}
                                </td>
                                <td className="px-4 py-3 text-center">
                                    <span className="font-mono text-gray-700 dark:text-gray-300 font-bold">{req.minutes}p</span>
                                </td>
                                <td className="px-4 py-3 text-center">
                                    {req.status === 'Đã duyệt' ? (
                                        <span className={`font-mono font-bold ${req.finalMinutes !== req.minutes ? 'text-orange-600' : 'text-green-600'}`}>
                                            {req.finalMinutes}p
                                        </span>
                                    ) : (
                                        <span className="text-gray-400 text-xs">--</span>
                                    )}
                                </td>
                                <td className="px-4 py-3 text-center">
                                     <span className={`px-2 py-1 text-[10px] font-bold uppercase rounded-full ${getStatusClass(req.status)}`}>
                                        {req.status}
                                    </span>
                                    {req.rejectionReason && (
                                        <p className="text-[10px] text-red-500 mt-1 italic max-w-[100px] truncate" title={req.rejectionReason}>
                                            Lý do: {req.rejectionReason}
                                        </p>
                                    )}
                                </td>
                                <td className="px-4 py-3 text-center">
                                     {req.status === 'Chờ duyệt' && canApprove ? (
                                        <div className="flex gap-2 justify-center">
                                            <button 
                                                onClick={() => openModal('approve', req)} 
                                                className="flex items-center gap-1 text-green-700 bg-green-50 hover:bg-green-100 border border-green-200 px-3 py-1.5 rounded text-xs font-bold transition-colors shadow-sm"
                                                title={canEditTime ? "Duyệt & Điều chỉnh thời gian" : "Duyệt"}
                                            >
                                                <CheckCircleIcon className="h-3 w-3"/> {canEditTime ? 'Duyệt/Sửa' : 'Duyệt'}
                                            </button>
                                            <button 
                                                onClick={() => openModal('reject', req)} 
                                                className="flex items-center gap-1 text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded text-xs font-bold transition-colors shadow-sm"
                                                title="Từ chối"
                                            >
                                                <XMarkIcon className="h-3 w-3"/> Từ chối
                                            </button>
                                        </div>
                                    ) : (
                                        <span className="text-xs text-gray-400 italic">
                                            {req.approvedBy ? `Duyệt bởi: ${staffMap.get(req.approvedBy)?.name}` : '--'}
                                        </span>
                                    )}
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
             <OTDecisionModal 
                isOpen={modalConfig.isOpen}
                onClose={() => setModalConfig({...modalConfig, isOpen: false})}
                type={modalConfig.type}
                request={modalConfig.request}
                onConfirm={handleConfirmAction}
                canEditTime={canEditTime}
                staffName={modalConfig.request ? staffMap.get(modalConfig.request.staffId)?.name : ''}
             />

             <div className="border-b border-app flex flex-col sm:flex-row justify-between items-end gap-4">
                <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                    <button
                        onClick={() => setActiveTab('pending')}
                        className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors relative
                            ${activeTab === 'pending'
                                ? 'border-[var(--color-accent-500)] text-[var(--color-accent-600)] dark:text-[var(--color-accent-400)]'
                                : 'border-transparent text-app-secondary hover:text-app-primary'
                            }
                        `}
                    >
                        Chờ duyệt
                        {otRequests.filter(r => r.status === 'Chờ duyệt').length > 0 && (
                            <span className="ml-2 px-2 py-0.5 text-xs font-bold text-white bg-red-500 rounded-full">{otRequests.filter(r => r.status === 'Chờ duyệt').length}</span>
                        )}
                    </button>
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors relative
                            ${activeTab === 'history'
                                ? 'border-[var(--color-accent-500)] text-[var(--color-accent-600)] dark:text-[var(--color-accent-400)]'
                                : 'border-transparent text-app-secondary hover:text-app-primary'
                            }
                        `}
                    >
                        Lịch sử
                    </button>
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

export default OTApprovalList;
