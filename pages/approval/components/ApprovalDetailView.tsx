
import React, { useState, useMemo } from 'react';
import { LeaveRequest, LateEarlyRequest, Staff, Contract, Team } from '../../../types';
import SmartSearchSelect from '../../../components/SmartSearchSelect';
import { useScheduleData } from '../../../pages/schedule/useScheduleData';
import { useAuth } from '../../../contexts/AuthContext';
import { ClockIcon, CalendarDaysIcon, ExclamationTriangleIcon } from '../../contracts/components/shared/Icons';

// --- Helper Functions ---
const getDayOfWeek = (date: Date): string => {
    const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    return days[date.getDay()];
};

// Helper to parse time string "HH:mm" to minutes for comparison
const timeToMinutes = (time: string) => {
    if (!time) return 0;
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
};

const isTimeOverlap = (start1: string, end1: string, start2: string, end2: string) => {
    const s1 = timeToMinutes(start1);
    const e1 = timeToMinutes(end1);
    const s2 = timeToMinutes(start2);
    const e2 = timeToMinutes(end2);
    return Math.max(s1, s2) < Math.min(e1, e2);
};

// --- Main Component ---
type AnyRequest = LeaveRequest | LateEarlyRequest;

interface ApprovalDetailViewProps {
    request: AnyRequest;
    onBack: () => void;
    staffList: Staff[];
    // History lists
    allLeaveRequests?: LeaveRequest[];
    allLateEarlyRequests?: LateEarlyRequest[];

    contracts: Contract[];
    onApprove: (requestId: string, approverId: number) => void;
    onReject: (requestId: string, approverId: number, reason: string) => void;
    onUpdateContract: (contract: Contract) => void;
}

const ApprovalDetailView: React.FC<ApprovalDetailViewProps> = ({ request, onBack, staffList, allLeaveRequests, allLateEarlyRequests, contracts, onApprove, onReject, onUpdateContract }) => {
    const [rejectionReason, setRejectionReason] = useState('');
    const [isRejecting, setIsRejecting] = useState(false);
    const [reassignments, setReassignments] = useState<Record<string, number | undefined>>({});

    const { user, checkPermission } = useAuth();
    const requestingStaff = useMemo(() => staffList.find(s => s.id === request.staffId), [staffList, request.staffId]);

    const approver = user;
    const canApprove = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);

    const { allEvents } = useScheduleData();

    // Determine request type
    const isLeave = 'leaveType' in request;
    const requestTypeLabel = isLeave ? (request as LeaveRequest).leaveType : (request as LateEarlyRequest).type;

    // Normalize Date Range for Conflict Checking
    const { dateRangeStart, dateRangeEnd } = useMemo(() => {
        if (isLeave) {
            const r = request as LeaveRequest;
            return {
                dateRangeStart: new Date(r.startDate + 'T00:00:00'),
                dateRangeEnd: new Date(r.endDate + 'T23:59:59')
            };
        } else {
            const r = request as LateEarlyRequest;
            return {
                dateRangeStart: new Date(r.date + 'T00:00:00'),
                dateRangeEnd: new Date(r.date + 'T23:59:59')
            };
        }
    }, [request, isLeave]);

    const historyList = useMemo(() => {
        if (isLeave && allLeaveRequests) {
            return allLeaveRequests
                .filter(r => r.staffId === request.staffId && r.id !== request.id)
                .sort((a, b) => new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime());
        }
        if (!isLeave && allLateEarlyRequests) {
            return allLateEarlyRequests
                .filter(r => r.staffId === request.staffId && r.id !== request.id)
                .sort((a, b) => new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime());
        }
        return [];
    }, [isLeave, allLeaveRequests, allLateEarlyRequests, request.staffId, request.id]);

    const conflicts = useMemo(() => {
        const conflictsList: { contractId: string; eventId: string; eventDate: string; eventStartTime?: string; eventEndTime?: string; eventTitle: string; team: Team; type: string }[] = [];

        const eventsForStaff = allEvents.filter(event =>
            event.staff.some(s => s.id === request.staffId) &&
            event.type !== 'Nghỉ Phép/Vắng' // Don't conflict with other leaves
        );

        eventsForStaff.forEach(event => {
            const eventDate = new Date(event.date + 'T00:00:00');
            if (eventDate >= dateRangeStart && eventDate <= dateRangeEnd) {
                const team = staffList.find(s => s.id === request.staffId)?.team;
                if (team) {
                    conflictsList.push({
                        contractId: event.contractId,
                        eventId: event.id,
                        eventDate: event.date,
                        eventStartTime: event.startTime,
                        eventEndTime: event.endTime,
                        eventTitle: event.title,
                        team: team,
                        type: event.type
                    });
                }
            }
        });
        return conflictsList;
    }, [dateRangeStart, dateRangeEnd, request.staffId, allEvents, staffList]);

    const getAvailableStaffOptions = (conflict: (typeof conflicts)[0]) => {
        // Logic mới: Lọc người cùng Team HOẶC là Giám đốc/Phó giám đốc
        // VÀ loại bỏ tài khoản ADM (ID 999)
        return staffList
            .filter(s => (s.team === conflict.team || s.title === 'Giám Đốc' || s.title === 'Phó giám đốc')
                && s.id !== request.staffId
                && s.id !== 999) // Exclude Administrator
            .map(staff => {
                const staffEventsOnDay = allEvents.filter(event =>
                    event.date === conflict.eventDate &&
                    event.staff.some(s => s.id === staff.id) &&
                    event.type !== 'Nghỉ Phép/Vắng'
                );

                let isOverlapping = false;
                let statusLabel = "";

                if (staffEventsOnDay.length === 0) {
                    statusLabel = "🟢 Trống lịch";
                } else {
                    const busyDetails = staffEventsOnDay.map(e => {
                        if (conflict.eventStartTime && conflict.eventEndTime && e.startTime && e.endTime) {
                            if (isTimeOverlap(conflict.eventStartTime, conflict.eventEndTime, e.startTime, e.endTime)) {
                                isOverlapping = true;
                            }
                        }
                        return `${e.startTime || '?'}-${e.endTime || '?'} (${e.title})`;
                    }).join(", ");

                    if (isOverlapping) {
                        statusLabel = `🔴 Trùng giờ: ${busyDetails}`;
                    } else {
                        statusLabel = `🟡 Có lịch khác: ${busyDetails}`;
                    }
                }

                // Add role label for Directors if they are substituting
                const roleSuffix = (staff.title === 'Giám Đốc' || staff.title === 'Phó giám đốc') ? ` (${staff.title})` : '';

                return {
                    value: String(staff.id),
                    label: `${staff.name}${roleSuffix} | ${statusLabel}`,
                    disabled: isOverlapping
                };
            });
    };

    const handleReassignment = (eventId: string, newStaffId: string) => {
        setReassignments(prev => ({ ...prev, [eventId]: newStaffId ? Number(newStaffId) : undefined }));
    };

    const handleApprove = () => {
        if (!approver) {
            alert("Không tìm thấy thông tin người dùng hiện tại. Vui lòng đăng nhập lại.");
            return;
        }

        // For Leave Requests, check conflict resolution. For Late/Early, usually we just notify, but if they want to reassign, they can.
        if (conflicts.length > 0 && isLeave && conflicts.some(c => !reassignments[c.eventId])) {
            if (!window.confirm("Có lịch làm việc trùng trong thời gian nghỉ nhưng chưa được bàn giao. Bạn có chắc chắn muốn duyệt không?")) {
                return;
            }
        }

        // Create a map of contract updates to apply them in batch per contract
        const contractUpdates = new Map<string, Contract>();

        Object.entries(reassignments).forEach(([eventId]) => {
            const conflict = conflicts.find(c => c.eventId === eventId);
            if (conflict && !contractUpdates.has(conflict.contractId)) {
                const original = contracts.find(c => c.id === conflict.contractId);
                if (original) {
                    contractUpdates.set(conflict.contractId, JSON.parse(JSON.stringify(original)));
                }
            }
        });

        Object.entries(reassignments).forEach(([eventId, newStaffId]) => {
            if (typeof newStaffId !== 'number') return;
            const conflict = conflicts.find(c => c.eventId === eventId);
            if (!conflict) return;

            const updatedContract = contractUpdates.get(conflict.contractId);
            if (!updatedContract) return;

            const mainItem = updatedContract.items.find(i => i.type === 'Gói Combo');
            if (!mainItem) return;

            // Logic to update fields (Same as before)
            if (eventId.includes('shootDay')) {
                if (mainItem.shootDayInfo) mainItem.shootDayInfo.personnel[conflict.team] = newStaffId;
            } else if (eventId.includes('makeupĂn hỏi') || eventId.includes('photoĂn hỏi')) {
                if (mainItem.studioWeddingDetails?.engagementDay) {
                    if (conflict.team === 'Makeup') mainItem.studioWeddingDetails.engagementDay.makeup.staffId = newStaffId;
                    if (conflict.team === 'Photo') mainItem.studioWeddingDetails.engagementDay.photography.staffId = newStaffId;
                }
            } else if (eventId.includes('makeupCưới') || eventId.includes('photoCưới')) {
                if (mainItem.studioWeddingDetails?.weddingDay) {
                    if (conflict.team === 'Makeup') mainItem.studioWeddingDetails.weddingDay.makeup.staffId = newStaffId;
                    if (conflict.team === 'Photo') mainItem.studioWeddingDetails.weddingDay.photography.staffId = newStaffId;
                }
            }
            // Add extra makeup logic if needed...
        });

        contractUpdates.forEach(contract => {
            onUpdateContract(contract);
        });

        onApprove(request.id, approver.id);
        onBack();
    };

    const handleReject = () => {
        if (!approver) return;
        if (!rejectionReason.trim()) {
            alert('Vui lòng nhập lý do từ chối.');
            return;
        }
        onReject(request.id, approver.id, rejectionReason);
        onBack();
    };

    return (
        <div className="space-y-6">
            <button onClick={onBack} className="text-sm font-medium text-app-secondary hover:text-app-primary flex items-center gap-1">
                ← Quay lại danh sách
            </button>
            <div className="bg-app-card rounded-lg shadow-md p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="md:col-span-2 space-y-4">
                        <div className="flex items-center gap-3">
                            <h3 className="text-xl font-bold text-app-primary">
                                {isLeave ? 'Đơn Xin Nghỉ Phép' : 'Đơn Báo Đi Muộn / Về Sớm'}
                            </h3>
                            <span className={`px-2 py-0.5 rounded text-xs font-bold border ${isLeave ? 'bg-purple-100 text-purple-700 border-purple-200' : 'bg-orange-100 text-orange-700 border-orange-200'}`}>
                                {requestTypeLabel}
                            </span>
                        </div>

                        <div className="p-4 bg-app-bg rounded-md border border-app space-y-3">
                            <div className="flex justify-between">
                                <p><strong>Nhân viên:</strong> {requestingStaff?.name} ({requestingStaff?.team})</p>
                                <p className="text-sm text-gray-500">{new Date(request.requestDate).toLocaleString('vi-VN')}</p>
                            </div>

                            <div className="font-semibold text-lg flex items-center gap-2">
                                <ClockIcon className="h-5 w-5 text-blue-500" />
                                {isLeave ? (
                                    <span>
                                        {new Date((request as LeaveRequest).startDate).toLocaleDateString('vi-VN')} - {new Date((request as LeaveRequest).endDate).toLocaleDateString('vi-VN')}
                                    </span>
                                ) : (
                                    <span>
                                        {new Date((request as LateEarlyRequest).date).toLocaleDateString('vi-VN')}
                                        <span className="ml-2 font-normal text-base text-gray-600">
                                            ({(request as LateEarlyRequest).type === 'Đi muộn' ? 'Đến lúc' : 'Về lúc'} {(request as LateEarlyRequest).time} - {(request as LateEarlyRequest).minutes} phút)
                                        </span>
                                    </span>
                                )}
                            </div>

                            <div className="pt-2 border-t border-dashed border-gray-300">
                                <p className="text-sm text-gray-500 uppercase font-bold mb-1">Lý do:</p>
                                <p className="italic text-gray-800">"{request.reason}"</p>
                            </div>
                        </div>

                        {/* Conflict Warning Section */}
                        {conflicts.length > 0 ? (
                            <div className="p-4 bg-red-50 dark:bg-red-900/30 border border-red-300 dark:border-red-700 rounded-md space-y-3">
                                <h4 className="font-bold text-red-700 dark:text-red-300 flex items-center gap-2">
                                    <ExclamationTriangleIcon className="h-5 w-5" />
                                    Cảnh báo: Có lịch làm việc trong thời gian này!
                                </h4>
                                <p className="text-sm text-red-600 dark:text-red-200">
                                    Nhân viên này có lịch trùng. {isLeave ? 'Cần bàn giao công việc trước khi duyệt.' : 'Lưu ý ảnh hưởng đến công việc.'}
                                </p>
                                {conflicts.map(conflict => (
                                    <div key={conflict.eventId} className="flex flex-col p-3 bg-white dark:bg-gray-800 rounded border border-red-200 dark:border-red-800 shadow-sm">
                                        <div className="mb-2">
                                            <p className="font-semibold text-sm text-app-primary">{conflict.eventTitle}</p>
                                            <p className="text-xs text-app-secondary">HĐ: {conflict.contractId} | Ngày: {new Date(conflict.eventDate).toLocaleDateString('vi-VN')}</p>
                                            <p className="text-xs font-mono text-blue-600 dark:text-blue-400">
                                                Giờ: {conflict.eventStartTime} - {conflict.eventEndTime}
                                            </p>
                                        </div>
                                        <div className="w-full">
                                            <label className="text-xs font-bold text-gray-500 mb-1 block">Bàn giao cho nhân sự khác:</label>
                                            <SmartSearchSelect
                                                options={getAvailableStaffOptions(conflict)}
                                                value={String(reassignments[conflict.eventId] || '')}
                                                onChange={val => handleReassignment(conflict.eventId, val)}
                                                placeholder="-- Chọn người thay thế --"
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 rounded text-green-700 text-sm flex items-center gap-2">
                                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                Không có xung đột lịch trình nào trong khoảng thời gian này.
                            </div>
                        )}

                        {/* Action Buttons */}
                        {canApprove && request.status === 'Chờ duyệt' && (
                            <div className="border-t border-gray-200 pt-4 mt-4">
                                {!isRejecting ? (
                                    <div className="flex justify-end gap-4">
                                        <button onClick={() => setIsRejecting(true)} className="px-6 py-2 rounded-lg text-sm font-medium bg-red-100 text-red-700 hover:bg-red-200 border border-red-200">Từ chối</button>
                                        <button onClick={handleApprove} className="px-6 py-2 rounded-lg text-sm font-medium text-white bg-green-600 hover:bg-green-700 shadow-md">
                                            {Object.keys(reassignments).length > 0 ? 'Phê duyệt & Cập nhật Lịch' : 'Phê duyệt'}
                                        </button>
                                    </div>
                                ) : (
                                    <div className="space-y-2 bg-red-50 p-3 rounded border border-red-100">
                                        <p className="text-xs font-bold text-red-700">Lý do từ chối:</p>
                                        <textarea value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} placeholder="Nhập lý do..." rows={2} className="block w-full text-sm p-2 border rounded-md" autoFocus />
                                        <div className="flex justify-end gap-2">
                                            <button onClick={() => setIsRejecting(false)} className="px-3 py-1.5 text-xs font-medium bg-gray-200 rounded hover:bg-gray-300">Hủy</button>
                                            <button onClick={handleReject} className="px-3 py-1.5 text-xs font-bold bg-red-600 text-white rounded hover:bg-red-700">Xác nhận</button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Right Column: History */}
                    <div className="md:col-span-1 border-l border-app pl-6">
                        <h4 className="font-semibold text-app-primary mb-3 flex items-center gap-2">
                            <CalendarDaysIcon className="h-4 w-4" />
                            Lịch sử {isLeave ? 'Nghỉ' : 'Vi phạm'} gần đây
                        </h4>
                        <div className="max-h-96 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
                            {historyList.length > 0 ? historyList.map(h => {
                                let label = '';
                                let timeInfo = '';
                                if ('leaveType' in h) {
                                    label = h.leaveType;
                                    timeInfo = `${new Date(h.startDate).toLocaleDateString('vi-VN')} - ${new Date(h.endDate).toLocaleDateString('vi-VN')}`;
                                } else {
                                    label = (h as LateEarlyRequest).type;
                                    timeInfo = `${new Date((h as LateEarlyRequest).date).toLocaleDateString('vi-VN')} (${(h as LateEarlyRequest).minutes}p)`;
                                }

                                return (
                                    <div key={h.id} className={`p-3 rounded border-l-4 text-sm bg-white dark:bg-gray-800 shadow-sm ${h.status === 'Đã duyệt' ? 'border-green-500' : h.status === 'Từ chối' ? 'border-red-500' : 'border-yellow-500'}`}>
                                        <div className="flex justify-between items-start mb-1">
                                            <span className="font-bold text-gray-700 dark:text-gray-300">{label}</span>
                                            <span className={`text-[10px] px-1.5 rounded ${h.status === 'Đã duyệt' ? 'bg-green-100 text-green-700' : 'bg-gray-100'}`}>{h.status}</span>
                                        </div>
                                        <p className="text-xs text-blue-600 mb-1 font-mono">{timeInfo}</p>
                                        <p className="text-xs text-gray-500 italic line-clamp-2">"{h.reason}"</p>
                                    </div>
                                );
                            }) : <p className="text-xs text-center text-gray-400 italic py-4">Chưa có lịch sử.</p>}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ApprovalDetailView;
