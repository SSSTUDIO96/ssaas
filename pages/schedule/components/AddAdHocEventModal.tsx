
import React, { useState, useEffect } from 'react';
import { AdHocEvent, AdHocEventType, Staff, Contract } from '../../../types';
import SmartSearchSelect from '../../../components/SmartSearchSelect';

interface AddAdHocEventModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (event: AdHocEvent) => void;
    staffList: Staff[];
    currentDate: Date;
    contracts: Contract[];
}

const eventTypes: AdHocEventType[] = ['Khách hàng tham khảo', 'Cô dâu chú rể qua thử đồ', 'Đi du lịch', 'Đi học', 'Off Team', 'Khác'];

const TimeInput: React.FC<{
    value: string;
    onChange: (value: string) => void;
}> = ({ value, onChange }) => {
    const [hour, minute] = value.split(':');

    const handleTimeChange = (part: 'hour' | 'minute', val: string) => {
        if (part === 'hour') {
            onChange(`${val}:${minute}`);
        } else {
            onChange(`${hour}:${val}`);
        }
    };

    return (
        <div className="flex items-center gap-1">
            <select
                value={hour}
                onChange={(e) => handleTimeChange('hour', e.target.value)}
                className="mt-1 block w-full p-2 border rounded-md"
            >
                {Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0')).map(h => (
                    <option key={h} value={h}>{h}</option>
                ))}
            </select>
            <span className="font-semibold">:</span>
            <select
                value={minute}
                onChange={(e) => handleTimeChange('minute', e.target.value)}
                className="mt-1 block w-full p-2 border rounded-md"
            >
                {['00', '15', '30', '45'].map(m => (
                    <option key={m} value={m}>{m}</option>
                ))}
            </select>
        </div>
    );
};


const AddAdHocEventModal: React.FC<AddAdHocEventModalProps> = ({ isOpen, onClose, onSave, staffList, currentDate, contracts }) => {
    const [type, setType] = useState<AdHocEventType>('Khách hàng tham khảo');
    const [date, setDate] = useState('');
    const [startTime, setStartTime] = useState('09:00');
    const [endTime, setEndTime] = useState('10:00');
    const [title, setTitle] = useState('');
    const [notes, setNotes] = useState('');
    const [assignedStaffIds, setAssignedStaffIds] = useState<number[]>([]);
    
    // Fields for 'Khách hàng tham khảo'
    const [sourceType, setSourceType] = useState<'Giới thiệu' | 'Online'>('Online');
    const [sourceDetail, setSourceDetail] = useState('');
    const [leadId, setLeadId] = useState<string | undefined>(undefined);
    
    // New field for 'Cô dâu chú rể qua thử đồ'
    const [contractId, setContractId] = useState<string | undefined>(undefined);

    useEffect(() => {
        if (isOpen) {
            const yyyy = currentDate.getFullYear();
            const mm = String(currentDate.getMonth() + 1).padStart(2, '0');
            const dd = String(currentDate.getDate()).padStart(2, '0');
            setDate(`${yyyy}-${mm}-${dd}`);
            
            // Auto-select reception for 'Thử đồ'
            if (type === 'Cô dâu chú rể qua thử đồ') {
                const receptionIds = staffList.filter(s => s.team === 'Lễ Tân').map(s => s.id);
                setAssignedStaffIds(receptionIds);
                setTitle('');
                setContractId(undefined);
            } else {
                setAssignedStaffIds([]);
                setTitle('');
                setContractId(undefined);
            }
        }
    }, [isOpen, type, currentDate, staffList]);

    if (!isOpen) return null;

    const handleContractChange = (selectedContractId: string) => {
        setContractId(selectedContractId);
        const selectedContract = contracts.find(c => c.id === selectedContractId);
        if (selectedContract) {
            setTitle(`Thử đồ: ${selectedContract.customerInfo.name} - ${selectedContract.id}`);
        } else {
            setTitle('');
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!title) {
            alert('Vui lòng nhập tiêu đề hoặc chọn hợp đồng cho lịch hẹn.');
            return;
        }

        const newEvent: AdHocEvent = {
            id: `adhoc-${Date.now()}`,
            type,
            date,
            startTime,
            endTime,
            title,
            notes,
            assignedStaffIds,
            contractId,
            leadId,
        };

        if (type === 'Khách hàng tham khảo') {
            newEvent.sourceType = sourceType;
            newEvent.sourceDetail = sourceDetail;
        }

        onSave(newEvent);
    };

    const staffOptions = staffList.map(s => ({ value: String(s.id), label: `${s.name} (${s.team})` }));
    const contractOptions = contracts.map(c => ({ value: c.id, label: `${c.id} - ${c.customerInfo.name}` }));

    const renderConditionalFields = () => {
        switch (type) {
            case 'Khách hàng tham khảo':
                return (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-sm font-medium text-gray-700">Nguồn</label>
                                <select value={sourceType} onChange={e => setSourceType(e.target.value as any)} className="mt-1 block w-full p-2 border rounded-md">
                                    <option value="Online">Online</option>
                                    <option value="Giới thiệu">Giới thiệu</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-700">Chi tiết nguồn</label>
                                {sourceType === 'Online' ? (
                                    <select value={sourceDetail} onChange={e => setSourceDetail(e.target.value)} className="mt-1 block w-full p-2 border rounded-md">
                                        <option value="">-- Chọn kênh --</option>
                                        <option value="Facebook">Facebook</option>
                                        <option value="Zalo">Zalo</option>
                                        <option value="Tiktok">Tiktok</option>
                                    </select>
                                ) : (
                                    <input type="text" value={sourceDetail} onChange={e => setSourceDetail(e.target.value)} className="mt-1 block w-full p-2 border rounded-md" placeholder="Tên người giới thiệu..."/>
                                )}
                            </div>
                        </div>
                        <div className="mt-4 p-3 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-700 rounded-lg">
                            <label className="text-sm font-medium text-purple-800 dark:text-purple-300 mb-2 block">
                                Liên kết với Lead CRM (Tùy chọn)
                            </label>
                            <SmartSearchSelect
                                options={contracts.filter(c => c.status === 'Lead' || !c.status).map(c => ({ 
                                    value: c.id, 
                                    label: `${c.customerInfo.name} - ${c.customerInfo.phone}` 
                                }))}
                                value={leadId || ''}
                                onChange={(val) => setLeadId(val || undefined)}
                                placeholder="Tìm lead theo tên hoặc SĐT..."
                            />
                            <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">
                                * Liên kết lịch hẹn với khách hàng tiềm năng trong CRM để theo dõi
                            </p>
                        </div>
                    </>
                );
            case 'Cô dâu chú rể qua thử đồ':
                 return (
                    <div>
                        <label className="text-sm font-medium text-gray-700">Chọn hợp đồng</label>
                        <SmartSearchSelect
                            options={contractOptions}
                            value={contractId || ''}
                            onChange={handleContractChange}
                            placeholder="Tìm theo mã HĐ hoặc tên khách hàng..."
                        />
                        <p className="text-sm text-gray-600 bg-blue-50 p-2 rounded-md mt-4">Nhân sự phụ trách: Mặc định là nhóm Lễ Tân.</p>
                    </div>
                );
            default:
                return null;
        }
    };
    
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl m-4" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit}>
                    <div className="p-6 border-b">
                        <h3 className="text-xl font-bold">Thêm Lịch Mới</h3>
                    </div>
                    <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                        <div>
                            <label className="text-sm font-medium text-gray-700">Loại lịch hẹn</label>
                            <select value={type} onChange={e => setType(e.target.value as AdHocEventType)} className="mt-1 block w-full p-2 border rounded-md">
                                {eventTypes.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="text-sm font-medium text-gray-700">Ngày</label>
                                <input type="date" value={date} onChange={e => setDate(e.target.value)} className="mt-1 block w-full p-2 border rounded-md" required />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-700">Bắt đầu</label>
                                <TimeInput value={startTime} onChange={setStartTime} />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-700">Kết thúc</label>
                                <TimeInput value={endTime} onChange={setEndTime} />
                            </div>
                        </div>

                        <div>
                            <label className="text-sm font-medium text-gray-700">Tiêu đề / Tên khách hàng</label>
                            <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="mt-1 block w-full p-2 border rounded-md" placeholder="VD: Anh A & Chị B qua tham khảo..." required disabled={type === 'Cô dâu chú rể qua thử đồ'} />
                        </div>
                        
                        {renderConditionalFields()}
                        
                        <div>
                            <label className="text-sm font-medium text-gray-700">Nhân sự phụ trách</label>
                             <SmartSearchSelect
                                options={staffOptions}
                                value={assignedStaffIds.join(',')} // This won't work directly for multi-select
                                onChange={() => {}} // We need a multi-select component or a workaround
                                placeholder="Chọn nhân sự"
                                // This is a placeholder; a proper multi-select component is needed for a better UX.
                                // For now, this will be non-functional in the UI but will use default logic.
                             />
                              <p className="text-xs text-gray-500 mt-1">Lưu ý: Chức năng chọn nhiều nhân sự sẽ được cập nhật. Hiện tại, Lịch thử đồ sẽ tự động gán cho Lễ tân.</p>
                        </div>
                         <div>
                            <label className="text-sm font-medium text-gray-700">Ghi chú</label>
                            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} className="mt-1 block w-full p-2 border rounded-md" placeholder="Thông tin thêm..."></textarea>
                        </div>

                    </div>
                    <div className="flex justify-end items-center p-4 bg-gray-50 border-t space-x-3">
                        <button type="button" onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300">Hủy</button>
                        <button type="submit" className="px-6 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700">Lưu</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddAdHocEventModal;
