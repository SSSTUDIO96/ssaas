
import React, { useState, useEffect, useMemo } from 'react';
import { Staff, LeaveRequest, LeaveType, LateEarlyRequest, OTRequest } from '../../../types';
import { TimeInput } from '../../contracts/components/shared/FormControls';
import { useContracts } from '../../../contexts/AppContext';
import { useAuth } from '../../../contexts/AuthContext';
import SmartSearchSelect from '../../../components/SmartSearchSelect';

interface LeaveRequestFormProps {
    staffList: Staff[];
    onAddLeaveRequest: (request: Omit<LeaveRequest, 'id' | 'status' | 'requestDate'>) => void;
    // Handlers for other types are pulled from context inside
}

const leaveTypes: LeaveType[] = ['Nghỉ Phép', 'Nghỉ không lương', 'Nghỉ Ốm hưởng bảo hiểm'];

const getStatusBadge = (status: string) => {
    switch (status) {
        case 'Chờ duyệt': return <span className="px-2 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-800 border border-yellow-200">Chờ duyệt</span>;
        case 'Đã duyệt': return <span className="px-2 py-1 rounded-full text-xs font-bold bg-green-100 text-green-800 border border-green-200">Đã duyệt</span>;
        case 'Từ chối': return <span className="px-2 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200">Từ chối</span>;
        default: return <span className="px-2 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-800">{status}</span>;
    }
};

const LeaveRequestForm: React.FC<LeaveRequestFormProps> = ({ staffList, onAddLeaveRequest }) => {
    const { addLateEarlyRequest, addOTRequest, leaveRequests, lateEarlyRequests, otRequests, contracts } = useContracts();
    const { user } = useAuth();
    
    const [requestType, setRequestType] = useState<'leave' | 'late_early' | 'ot'>('leave');
    const [staffId, setStaffId] = useState<string>(user ? String(user.id) : '');
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    useEffect(() => {
        if (user) {
            setStaffId(String(user.id));
        }
    }, [user]);
    
    // Leave State
    const [leaveType, setLeaveType] = useState<LeaveType>('Nghỉ Phép');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    
    // Late/Early State
    const [lateEarlyType, setLateEarlyType] = useState<'Đi muộn' | 'Về sớm'>('Đi muộn');
    const [date, setDate] = useState('');
    const [time, setTime] = useState('08:00');
    const [minutes, setMinutes] = useState<number>(30);

    // OT State
    const [otDate, setOtDate] = useState('');
    const [otStartTime, setOtStartTime] = useState('17:30');
    const [otEndTime, setOtEndTime] = useState('19:30');
    const [otContractId, setOtContractId] = useState('');

    const [reason, setReason] = useState('');

    const contractOptions = useMemo(() => contracts.filter(c => c.status !== 'Đã hủy').map(c => ({
        value: c.id,
        label: `${c.id} - ${c.customerInfo.name}`
    })), [contracts]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (isSubmitting) return;

        if (!staffId || !reason) {
            alert('Vui lòng điền đầy đủ thông tin.');
            return;
        }
        
        // Validation per type
        if (requestType === 'leave' && (!startDate || !endDate)) {
            alert('Vui lòng chọn ngày nghỉ.');
            return;
        } else if (requestType === 'late_early' && (!date || !time || minutes <= 0)) {
            alert('Vui lòng nhập đầy đủ thông tin thời gian.');
            return;
        } else if (requestType === 'ot') {
            if (!otDate || !otStartTime || !otEndTime) {
                alert('Vui lòng nhập đầy đủ thời gian OT.');
                return;
            }
             const [sh, sm] = otStartTime.split(':').map(Number);
            const [eh, em] = otEndTime.split(':').map(Number);
            const totalMins = (eh * 60 + em) - (sh * 60 + sm);
            if (totalMins <= 0) {
                alert('Thời gian kết thúc phải sau thời gian bắt đầu.');
                return;
            }
        }

        setIsSubmitting(true);

        // Simulate network delay
        setTimeout(() => {
            if (requestType === 'leave') {
                onAddLeaveRequest({
                    staffId: Number(staffId),
                    leaveType,
                    startDate,
                    endDate,
                    reason
                });
                alert('Đã gửi đơn xin nghỉ phép thành công!');
            } else if (requestType === 'late_early') {
                addLateEarlyRequest({
                    staffId: Number(staffId),
                    type: lateEarlyType,
                    date,
                    time,
                    minutes,
                    reason
                });
                alert('Đã gửi đơn xin đi muộn/về sớm thành công!');
            } else if (requestType === 'ot') {
                 // Re-calc minutes to be safe inside callback
                const [sh, sm] = otStartTime.split(':').map(Number);
                const [eh, em] = otEndTime.split(':').map(Number);
                const totalMins = (eh * 60 + em) - (sh * 60 + sm);
                
                addOTRequest({
                    staffId: Number(staffId),
                    date: otDate,
                    startTime: otStartTime,
                    endTime: otEndTime,
                    minutes: totalMins,
                    contractId: otContractId || undefined,
                    reason
                });
                alert('Đã gửi yêu cầu OT thành công!');
            }

            // Reset form common fields
            setReason('');
            setIsSubmitting(false);
        }, 1500);
    };

    // --- History Logic ---
    const myHistory = useMemo(() => {
        const currentStaffId = Number(staffId);
        if (!currentStaffId) return [];

        const myLeaves = leaveRequests
            .filter(r => r.staffId === currentStaffId)
            .map(r => ({
                id: r.id,
                type: r.leaveType,
                category: 'Nghỉ phép',
                timeInfo: `${new Date(r.startDate).toLocaleDateString('vi-VN')} - ${new Date(r.endDate).toLocaleDateString('vi-VN')}`,
                reason: r.reason,
                status: r.status,
                requestDate: r.requestDate,
                rejectionReason: r.rejectionReason,
                finalMinutes: undefined // Explicitly undefined for union consistency
            }));

        const myLateEarly = lateEarlyRequests
            .filter(r => r.staffId === currentStaffId)
            .map(r => ({
                id: r.id,
                type: r.type,
                category: r.type === 'Đi muộn' ? 'Đi muộn' : 'Về sớm',
                timeInfo: `${new Date(r.date).toLocaleDateString('vi-VN')} lúc ${r.time} (${r.minutes} phút)`,
                reason: r.reason,
                status: r.status,
                requestDate: r.requestDate,
                rejectionReason: r.rejectionReason,
                finalMinutes: undefined // Explicitly undefined for union consistency
            }));
            
        const myOTs = otRequests
            .filter(r => r.staffId === currentStaffId)
            .map(r => ({
                id: r.id,
                type: 'Làm thêm giờ',
                category: 'OT (Làm thêm)',
                timeInfo: `${new Date(r.date).toLocaleDateString('vi-VN')} (${r.startTime} - ${r.endTime})`,
                reason: r.reason + (r.contractId ? ` (HĐ: ${r.contractId})` : ''),
                status: r.status,
                requestDate: r.requestDate,
                rejectionReason: r.rejectionReason,
                finalMinutes: r.finalMinutes
            }));

        return [...myLeaves, ...myLateEarly, ...myOTs].sort((a, b) => new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime());
    }, [leaveRequests, lateEarlyRequests, otRequests, staffId]);

    const inputClass = "block w-full rounded-md border-app bg-app-bg shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column: Form */}
            <div className="space-y-6">
                <div className="bg-app-card p-6 rounded-lg border border-app shadow-sm">
                    <h3 className="text-xl font-semibold text-app-primary mb-4">Tạo yêu cầu / Đơn từ</h3>
                    
                    {/* Tab Switcher with Colors */}
                    <div className="flex space-x-2 bg-app-bg p-1 rounded-lg mb-6 overflow-x-auto">
                        <button
                            type="button"
                            onClick={() => setRequestType('leave')}
                            className={`flex-1 py-2 px-2 text-sm font-medium rounded-md whitespace-nowrap transition-all border ${
                                requestType === 'leave'
                                    ? 'bg-purple-100 text-purple-700 border-purple-200 shadow-sm'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                            }`}
                        >
                            Xin Nghỉ Phép
                        </button>
                        <button
                            type="button"
                            onClick={() => setRequestType('late_early')}
                            className={`flex-1 py-2 px-2 text-sm font-medium rounded-md whitespace-nowrap transition-all border ${
                                requestType === 'late_early'
                                    ? 'bg-orange-100 text-orange-700 border-orange-200 shadow-sm'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                            }`}
                        >
                            Đi muộn / Về sớm
                        </button>
                        <button
                            type="button"
                            onClick={() => setRequestType('ot')}
                            className={`flex-1 py-2 px-2 text-sm font-medium rounded-md whitespace-nowrap transition-all border ${
                                requestType === 'ot'
                                    ? 'bg-blue-100 text-blue-700 border-blue-200 shadow-sm'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                            }`}
                        >
                            Đăng ký OT (Làm thêm)
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label htmlFor="staffId" className={labelClass}>Người gửi đơn</label>
                            <select 
                                id="staffId" 
                                value={staffId} 
                                onChange={e => setStaffId(e.target.value)} 
                                className={`${inputClass} bg-gray-100 dark:bg-gray-700 cursor-not-allowed opacity-80`} 
                                disabled={true}
                                required
                            >
                                <option value="">-- Chọn nhân viên --</option>
                                {staffList.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </div>

                        {requestType === 'leave' ? (
                            <>
                                <div>
                                    <label htmlFor="leaveType" className={labelClass}>Loại nghỉ</label>
                                    <select id="leaveType" value={leaveType} onChange={e => setLeaveType(e.target.value as LeaveType)} className={inputClass} required>
                                        {leaveTypes.map(t => <option key={t} value={t}>{t}</option>)}
                                    </select>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label htmlFor="startDate" className={labelClass}>Ngày bắt đầu</label>
                                        <input type="date" id="startDate" value={startDate} onChange={e => setStartDate(e.target.value)} className={inputClass} required />
                                    </div>
                                    <div>
                                        <label htmlFor="endDate" className={labelClass}>Ngày kết thúc</label>
                                        <input type="date" id="endDate" value={endDate} onChange={e => setEndDate(e.target.value)} className={inputClass} required />
                                    </div>
                                </div>
                            </>
                        ) : requestType === 'late_early' ? (
                            <>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className={labelClass}>Loại hình</label>
                                        <select value={lateEarlyType} onChange={e => setLateEarlyType(e.target.value as any)} className={inputClass}>
                                            <option value="Đi muộn">Xin đi muộn</option>
                                            <option value="Về sớm">Xin về sớm</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className={labelClass}>Ngày</label>
                                        <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputClass} required />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className={labelClass}>Giờ {lateEarlyType === 'Đi muộn' ? 'đến' : 'về'} (dự kiến)</label>
                                        <TimeInput value={time} onChange={setTime} />
                                    </div>
                                    <div>
                                        <label className={labelClass}>Số phút xin phép</label>
                                        <input type="number" value={minutes} onChange={e => setMinutes(Number(e.target.value))} className={inputClass} min="5" step="5" />
                                        <p className="text-[10px] text-app-secondary mt-1">* Sẽ được trừ vào thời gian phạt.</p>
                                    </div>
                                </div>
                            </>
                        ) : (
                            // OT Form
                            <>
                                <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md">
                                    <p className="text-xs text-blue-800 dark:text-blue-300">
                                        <strong>Lưu ý:</strong> Đăng ký OT cần được Leader/Quản lý phê duyệt. Thời gian thực tế được tính lương có thể được điều chỉnh bởi quản lý.
                                    </p>
                                </div>
                                <div>
                                    <label className={labelClass}>Ngày làm thêm</label>
                                    <input type="date" value={otDate} onChange={e => setOtDate(e.target.value)} className={inputClass} required />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className={labelClass}>Từ giờ</label>
                                        <TimeInput value={otStartTime} onChange={setOtStartTime} />
                                    </div>
                                    <div>
                                        <label className={labelClass}>Đến giờ</label>
                                        <TimeInput value={otEndTime} onChange={setOtEndTime} />
                                    </div>
                                </div>
                                <div>
                                    <label className={labelClass}>Hợp đồng liên quan (nếu có)</label>
                                    <SmartSearchSelect
                                        value={otContractId}
                                        onChange={setOtContractId}
                                        options={contractOptions}
                                        placeholder="Chọn hợp đồng đang xử lý..."
                                        className={inputClass}
                                    />
                                </div>
                            </>
                        )}
                    
                        <div>
                            <label htmlFor="reason" className={labelClass}>Lý do / Nguyên nhân</label>
                            <textarea id="reason" value={reason} onChange={e => setReason(e.target.value)} rows={4} className={inputClass} required placeholder="VD: Khách đến muộn, Cần xử lý gấp sự cố..."></textarea>
                        </div>
                        <div className="flex justify-end pt-4">
                            <button 
                                type="submit" 
                                disabled={isSubmitting}
                                className={`bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white font-bold py-2 px-6 rounded-lg shadow-md transition-all flex items-center gap-2 ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
                            >
                                {isSubmitting && (
                                    <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                )}
                                {isSubmitting ? 'Đang gửi...' : 'Gửi yêu cầu'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Right Column: History */}
            <div className="space-y-6">
                <div className="bg-app-card p-6 rounded-lg border border-app shadow-sm h-full flex flex-col">
                    <h3 className="text-xl font-semibold text-app-primary mb-4 flex items-center justify-between">
                        Lịch sử yêu cầu của tôi
                        <span className="text-sm font-normal text-app-secondary bg-app-bg px-2 py-1 rounded-full">{myHistory.length} đơn</span>
                    </h3>
                    
                    <div className="flex-grow overflow-y-auto max-h-[600px] pr-2">
                        {myHistory.length > 0 ? (
                            <div className="space-y-3">
                                {myHistory.map(req => (
                                    <div key={req.id} className="p-3 bg-app-bg rounded-lg border border-app transition-colors hover:bg-gray-50 dark:hover:bg-gray-800">
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <span className={`text-xs font-bold uppercase tracking-wider ${
                                                    req.category === 'Nghỉ phép' ? 'text-purple-600' : 
                                                    req.category === 'OT (Làm thêm)' ? 'text-blue-600' : 'text-orange-600'
                                                }`}>
                                                    {req.category}
                                                </span>
                                                <p className="text-sm font-semibold text-app-primary mt-0.5">{req.timeInfo}</p>
                                            </div>
                                            <div>
                                                {getStatusBadge(req.status)}
                                            </div>
                                        </div>
                                        <div className="text-xs text-app-secondary">
                                            <p><span className="font-medium text-app-primary">Lý do:</span> {req.reason}</p>
                                            {req.finalMinutes !== undefined && (
                                                <p className="text-green-600 font-bold mt-1">
                                                    Đã duyệt: {Math.floor(req.finalMinutes / 60)}h {req.finalMinutes % 60}p
                                                </p>
                                            )}
                                            <p className="mt-1 text-[10px] text-gray-400">Gửi lúc: {new Date(req.requestDate).toLocaleString('vi-VN')}</p>
                                            {req.status === 'Từ chối' && req.rejectionReason && (
                                                <div className="mt-2 p-2 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded border border-red-200 dark:border-red-800">
                                                    <strong>Phản hồi:</strong> {req.rejectionReason}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center text-app-secondary py-10 flex flex-col items-center">
                                <svg className="w-12 h-12 text-gray-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <p>Bạn chưa gửi yêu cầu nào.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LeaveRequestForm;
