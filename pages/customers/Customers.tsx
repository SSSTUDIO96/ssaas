
import React, { useState, useMemo, useEffect } from 'react';
import { useContracts, usePersonnel } from '../../contexts/AppContext';
import { useSettingsContext } from '../../contexts/SettingsContext';
import { CustomerProfile, Contract, LeadProcessStatus, CustomerSource } from '../../types';
import { CheckBadgeIcon, HeartIcon, CurrencyDollarIcon, UserGroupIcon, PencilIcon, PlusIcon } from '../contracts/components/shared/Icons';
import CreateContractForm from '../contracts/components/CreateContractForm';

// --- Constants ---
const CONSULTATION_NEEDS = [
    'Chụp Ảnh Cưới',
    'Chụp Ảnh Gia Đình',
    'Chụp Ảnh Sinh Nhật',
    'Chụp Ảnh Baby',
    'Thuê Trang Phục',
    'Makeup',
    'Khác'
];

// --- Sub-Components ---

const RankBadge: React.FC<{ rank: string }> = ({ rank }) => {
    let color = 'bg-gray-100 text-gray-600 border-gray-200';
    if (rank === 'Bạc') color = 'bg-slate-100 text-slate-700 border-slate-300';
    if (rank === 'Vàng') color = 'bg-yellow-50 text-yellow-700 border-yellow-300';
    if (rank === 'Kim Cương') color = 'bg-purple-100 text-purple-700 border-purple-300';

    return (
        <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${color} uppercase tracking-wider flex items-center gap-1 w-fit`}>
            {rank === 'Kim Cương' && <span className="text-xs">💎</span>}
            {rank}
        </span>
    );
};

const LeadStatusBadge: React.FC<{ status?: LeadProcessStatus }> = ({ status }) => {
    let color = 'bg-gray-100 text-gray-600';
    let label = 'Mới';
    if (status === 'New') { color = 'bg-blue-100 text-blue-700 border-blue-200'; label = 'Mới tiếp nhận'; }
    else if (status === 'Processing') { color = 'bg-yellow-100 text-yellow-800 border-yellow-200'; label = 'Đang tư vấn'; }
    else if (status === 'Converted') { color = 'bg-green-100 text-green-800 border-green-200'; label = 'Đã chốt HĐ'; }
    else if (status === 'Cancelled') { color = 'bg-red-100 text-red-800 border-red-200'; label = 'Đã hủy'; }

    return <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${color}`}>{label}</span>;
}

const CustomerDetailModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    customer: CustomerProfile;
    contracts: Contract[];
    onSave: (updated: CustomerProfile) => void;
}> = ({ isOpen, onClose, customer, contracts, onSave }) => {
    const [editData, setEditData] = useState(customer);
    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => {
        setEditData(customer);
    }, [customer, isOpen]);

    if (!isOpen) return null;

    const customerContracts = contracts.filter(c => c.customerInfo.phone === customer.phone);

    const handleSave = () => {
        onSave(editData);
        setIsEditing(false);
    };

    const inputClass = "block w-full p-2 border rounded-md text-sm bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 disabled:bg-gray-100 dark:disabled:bg-gray-900";

    const firstChar = customer.name ? customer.name.charAt(0).toUpperCase() : '?';

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-900 rounded-lg shadow-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
                <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-start bg-gray-50 dark:bg-gray-800">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white text-2xl font-bold shadow-md">
                            {firstChar}
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">{customer.name}</h2>
                                <RankBadge rank={customer.rank} />
                            </div>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-2">
                                <span className="font-mono">{customer.phone}</span>
                                <span className="w-1 h-1 rounded-full bg-gray-400"></span>
                                <span>{customer.status}</span>
                            </p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors text-2xl">&times;</button>
                </div>

                <div className="flex-grow flex flex-col md:flex-row min-h-0">
                    <div className="w-full md:w-1/3 border-r border-gray-200 dark:border-gray-700 p-6 overflow-y-auto bg-white dark:bg-gray-900">
                        <div className="flex justify-between items-center mb-4">
                            <h4 className="font-bold text-gray-700 dark:text-gray-200">Thông tin cá nhân</h4>
                            {!isEditing ? (
                                <button onClick={() => setIsEditing(true)} className="text-xs text-blue-600 hover:underline font-semibold">Sửa</button>
                            ) : (
                                <div className="flex gap-2">
                                    <button onClick={() => { setEditData(customer); setIsEditing(false); }} className="text-xs text-gray-500 hover:underline">Hủy</button>
                                    <button onClick={handleSave} className="text-xs text-green-600 hover:underline font-bold">Lưu</button>
                                </div>
                            )}
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-medium text-gray-500 uppercase block mb-1">Họ tên</label>
                                <input type="text" value={editData.name} onChange={e => setEditData({ ...editData, name: e.target.value })} className={inputClass} disabled={!isEditing} />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-gray-500 uppercase block mb-1">Số điện thoại</label>
                                <input type="text" value={editData.phone} className={inputClass} disabled title="SĐT là định danh, không thể sửa" />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-gray-500 uppercase block mb-1">Địa chỉ</label>
                                <input type="text" value={editData.address || ''} onChange={e => setEditData({ ...editData, address: e.target.value })} className={inputClass} disabled={!isEditing} />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-gray-500 uppercase block mb-1">Email</label>
                                <input type="email" value={editData.email || ''} onChange={e => setEditData({ ...editData, email: e.target.value })} className={inputClass} disabled={!isEditing} />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-gray-500 uppercase block mb-1">Nguồn</label>
                                <input type="text" value={editData.source} onChange={e => setEditData({ ...editData, source: e.target.value as any })} className={inputClass} disabled={!isEditing} />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-gray-500 uppercase block mb-1">Facebook</label>
                                <input type="text" value={editData.facebookUrl || ''} onChange={e => setEditData({ ...editData, facebookUrl: e.target.value })} className={inputClass} disabled={!isEditing} />
                            </div>
                            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 mt-2">
                                <label className="text-xs font-bold text-blue-600 uppercase block mb-2">Sự kiện quan trọng</label>
                                <div className="space-y-3">
                                    <div>
                                        <label className="text-xs font-medium text-gray-500 uppercase block mb-1">Ngày chụp Studio</label>
                                        <input type="date" value={editData.studioDate || ''} onChange={e => setEditData({ ...editData, studioDate: e.target.value })} className={inputClass} disabled={!isEditing} />
                                    </div>
                                    <div>
                                        <label className="text-xs font-medium text-gray-500 uppercase block mb-1">Ngày cưới / Tổ chức</label>
                                        <input type="date" value={editData.weddingDate || ''} onChange={e => setEditData({ ...editData, weddingDate: e.target.value })} className={inputClass} disabled={!isEditing} />
                                    </div>
                                </div>
                            </div>
                            <div>
                                <label className="text-xs font-medium text-gray-500 uppercase block mb-1">Ghi chú</label>
                                <textarea rows={3} value={editData.notes || ''} onChange={e => setEditData({ ...editData, notes: e.target.value })} className={inputClass} disabled={!isEditing} />
                            </div>
                        </div>
                    </div>

                    <div className="w-full md:w-2/3 bg-gray-50 dark:bg-gray-800/50 p-6 overflow-y-auto">
                        <div className="grid grid-cols-3 gap-4 mb-8">
                            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                                <p className="text-xs text-gray-500 uppercase font-bold">Tổng chi tiêu</p>
                                <p className="text-xl font-bold text-green-600 mt-1">{customer.totalSpent.toLocaleString('vi-VN')} đ</p>
                            </div>
                            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                                <p className="text-xs text-gray-500 uppercase font-bold">Số hợp đồng</p>
                                <p className="text-xl font-bold text-blue-600 mt-1">{customer.contractCount}</p>
                            </div>
                            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                                <p className="text-xs text-gray-500 uppercase font-bold">Giao dịch cuối</p>
                                <p className="text-sm font-bold text-gray-700 dark:text-gray-300 mt-1">{new Date(customer.lastInteractionDate).toLocaleDateString('vi-VN')}</p>
                            </div>
                        </div>

                        <h4 className="font-bold text-gray-700 dark:text-gray-200 mb-4 text-lg border-b border-gray-200 dark:border-gray-700 pb-2">Lịch sử Hợp đồng</h4>

                        {customerContracts.length > 0 ? (
                            <div className="space-y-4">
                                {customerContracts.map(c => (
                                    <div key={c.id} className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow">
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <h5 className="font-bold text-blue-600 text-sm">{c.id} - {c.items.find(i => i.type === 'Gói Combo')?.item.name || 'Dịch vụ lẻ'}</h5>
                                                <p className="text-xs text-gray-500 mt-0.5">{new Date(c.creationDate).toLocaleDateString('vi-VN')}</p>
                                            </div>
                                            <span className={`px-2 py-1 rounded text-xs font-bold ${c.status === 'Hoàn thành' ? 'bg-green-100 text-green-800' : c.status === 'Đã hủy' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'}`}>
                                                {c.status}
                                            </span>
                                        </div>
                                        <div className="flex justify-between text-sm items-end">
                                            <div>
                                                <p className="text-gray-600 dark:text-gray-300 text-xs">Giá trị: <span className="font-semibold">{c.finalAmount.toLocaleString('vi-VN')} đ</span></p>
                                                <p className="text-gray-600 dark:text-gray-300 text-xs">Đã trả: <span className="font-semibold">{c.paymentHistory.reduce((s, p) => s + p.amount, 0).toLocaleString('vi-VN')} đ</span></p>
                                            </div>
                                            {c.feedback && (
                                                <div className="text-right">
                                                    <div className="flex items-center gap-1 text-yellow-400 justify-end text-xs">
                                                        {Array.from({ length: c.feedback.rating }).map((_, i) => <span key={i}>★</span>)}
                                                    </div>
                                                    <p className="text-[10px] text-gray-400 italic max-w-[200px] truncate">"{c.feedback.comment}"</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-10 text-gray-400 italic">Chưa có hợp đồng nào (Khách hàng tiềm năng)</div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Add Lead Modal ---
const AddLeadModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (lead: any) => void;
    initialService?: string;
}> = ({ isOpen, onClose, onSave, initialService }) => {
    const { singleServices, comboPackages } = useSettingsContext();
    const { staffList } = usePersonnel();
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');
    const [source, setSource] = useState('Facebook');
    const [facebookLink, setFacebookLink] = useState('');
    const [need, setNeed] = useState(initialService || '');
    const [notes, setNotes] = useState('');
    const [assignedStaffId, setAssignedStaffId] = useState<number | undefined>(undefined);

    // Filter staff who can handle leads: Sale/Lễ Tân (primary or secondary) + Directors
    const saleStaff = useMemo(() => {
        return staffList.filter(s => {
            const allTeams = [s.team, ...(s.secondaryTeams || [])];
            const isSaleOrReception = allTeams.includes('Sale') || allTeams.includes('Lễ Tân');
            const isDirector = s.title === 'Giám Đốc' || s.title === 'Phó giám đốc';
            return isSaleOrReception || isDirector;
        });
    }, [staffList]);

    // Unique Consultation Categories Only
    const consultationCategories = useMemo(() => {
        const categories = new Set<string>();

        singleServices.forEach(s => {
            if (s.category) categories.add(s.category);
        });

        comboPackages.forEach(c => {
            if (c.category) categories.add(c.category);
        });

        // Priority sort: Cưới Studio -> Baby -> Gia Đình -> Makeup -> Others
        const priority = ['Cưới Studio', 'Baby', 'Gia Đình', 'Makeup', 'Chụp ảnh', 'Sửa ảnh', 'Thuê đồ'];

        return Array.from(categories).sort((a, b) => {
            const idxA = priority.indexOf(a);
            const idxB = priority.indexOf(b);
            if (idxA !== -1 && idxB !== -1) return idxA - idxB;
            if (idxA !== -1) return -1;
            if (idxB !== -1) return 1;
            return a.localeCompare(b);
        });
    }, [singleServices, comboPackages]);

    useEffect(() => {
        if (isOpen) {
            setNeed(initialService || (consultationCategories.length > 0 ? consultationCategories[0] : ''));
        }
    }, [isOpen, initialService, consultationCategories]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name || !phone) { alert("Vui lòng nhập tên và SĐT"); return; }

        // Find selected item code for clarity if needed, or just use name val
        // The user wants "code automatically". 
        // If they select "[SS01] Service", value is "Service Name". 
        // Maybe they want value to BE the Code?
        // User said: "choose the auto-code of the single service group and service combo"
        // I'll assume they want to SEE the code.

        const fullNotes = `[Nhu cầu: ${need}] ${notes}`;

        onSave({
            name,
            phone,
            address,
            source,
            facebookUrl: source === 'Facebook' ? facebookLink : undefined,
            notes: fullNotes,
            leadSourceDetail: need,
            leadStatus: 'New',
            assignedStaffId: assignedStaffId || undefined
        });
        onClose();
    };

    const inputClass = "block w-full p-2 border rounded-md text-sm bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[60] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-900 rounded-lg shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
                <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Thêm Khách hàng Tiềm năng (Lead)</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                            <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Họ tên *</label>
                            <input type="text" value={name} onChange={e => setName(e.target.value)} className={inputClass} required />
                        </div>
                        <div className="col-span-1">
                            <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Số điện thoại *</label>
                            <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className={inputClass} required />
                        </div>
                        <div className="col-span-1">
                            <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Nhu cầu tư vấn</label>
                            <select value={need} onChange={e => setNeed(e.target.value)} className={inputClass}>
                                <option value="">-- Chọn dịch vụ --</option>
                                {consultationCategories.map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Địa chỉ</label>
                        <input type="text" value={address} onChange={e => setAddress(e.target.value)} className={inputClass} placeholder="Nhập địa chỉ..." />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-1">
                            <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Nguồn</label>
                            <select value={source} onChange={e => setSource(e.target.value)} className={inputClass}>
                                <option value="Facebook">Facebook</option>
                                <option value="Zalo">Zalo</option>
                                <option value="Tiktok">Tiktok</option>
                                <option value="Trực tiếp">Trực tiếp</option>
                                <option value="Khác">Khác</option>
                            </select>
                        </div>
                        {source === 'Facebook' && (
                            <div className="col-span-1">
                                <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Link Facebook</label>
                                <input type="text" value={facebookLink} onChange={e => setFacebookLink(e.target.value)} className={inputClass} placeholder="https://..." />
                            </div>
                        )}
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Người phụ trách tư vấn</label>
                        <select value={assignedStaffId || ''} onChange={e => setAssignedStaffId(e.target.value ? Number(e.target.value) : undefined)} className={inputClass}>
                            <option value="">-- Chọn nhân viên --</option>
                            {saleStaff.map(s => (
                                <option key={s.id} value={s.id}>{s.name} ({s.team})</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Ghi chú thêm</label>
                        <textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} className={inputClass} placeholder="Khách quan tâm gói nào, ghi chú đặc biệt..." />
                    </div>
                    <div className="flex justify-end gap-3 pt-2">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-sm bg-gray-200 rounded hover:bg-gray-300">Hủy</button>
                        <button type="submit" className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">Lưu</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// --- Consult Lead Modal ---
const ConsultLeadModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    lead: CustomerProfile;
    onUpdate: (lead: CustomerProfile) => void;
}> = ({ isOpen, onClose, lead, onUpdate }) => {
    const [status, setStatus] = useState<LeadProcessStatus>(lead.leadStatus || 'New');
    const [notes, setNotes] = useState(lead.notes || '');

    useEffect(() => {
        setStatus(lead.leadStatus || 'New');
        setNotes(lead.notes || '');
    }, [lead, isOpen]);

    if (!isOpen) return null;

    const handleSave = () => {
        onUpdate({ ...lead, leadStatus: status, notes });
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[60] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-900 rounded-lg shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
                <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Tư vấn & Cập nhật</h3>
                <div className="space-y-4">
                    <p className="text-sm text-gray-600">Khách hàng: <strong>{lead.name}</strong> - {lead.phone}</p>

                    <div>
                        <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Trạng thái xử lý</label>
                        <select value={status} onChange={e => setStatus(e.target.value as LeadProcessStatus)} className="block w-full p-2 border rounded-md text-sm">
                            <option value="New">Mới tiếp nhận</option>
                            <option value="Processing">Đang tư vấn</option>
                            <option value="Cancelled">Hủy / Không tiềm năng</option>
                            <option value="Converted">Đã chốt (Tạo HĐ)</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Ghi chú tư vấn</label>
                        <textarea rows={5} value={notes} onChange={e => setNotes(e.target.value)} className="block w-full p-2 border rounded-md text-sm" placeholder="Ghi lại nội dung tư vấn..." />
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-sm bg-gray-200 rounded hover:bg-gray-300">Hủy</button>
                        <button type="button" onClick={handleSave} className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">Cập nhật</button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// --- Create Contract Modal Wrapper ---
const CreateContractModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    lead: CustomerProfile;
    onSave: (contract: Contract) => void;
}> = ({ isOpen, onClose, lead, onSave }) => {
    if (!isOpen) return null;

    // Initial customer data for the form
    const initialCustomerData = {
        name: lead.name,
        phone: lead.phone,
        address: lead.address || '',
        source: lead.source as CustomerSource,
        sourceDetail: lead.sourceDetail || lead.leadSourceDetail || '', // Pass detailed source
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-80 z-[70] flex justify-center items-start p-4 overflow-y-auto" onClick={onClose}>
            <div className="bg-app-bg rounded-lg shadow-2xl w-full max-w-6xl my-8 relative" onClick={e => e.stopPropagation()}>
                <button onClick={onClose} className="absolute top-4 right-4 z-10 text-gray-500 hover:text-gray-800 text-2xl">&times;</button>
                <div className="p-4">
                    <CreateContractForm
                        onSaveContract={(contract) => { onSave(contract); onClose(); }}
                        setActivePage={() => { }}
                        initialCustomerData={initialCustomerData}
                        // Use the captured interest as initial service
                        initialServiceCategory={lead.leadSourceDetail || 'Cưới Studio'}
                    />
                </div>
            </div>
        </div>
    );
}


// --- Main Page ---
const Customers: React.FC = () => {
    const { customers, updateCustomer, contracts, addLead, leads, saveContract } = useContracts();
    const { staffList } = usePersonnel(); // To lookup staff names
    const [activeTab, setActiveTab] = useState<'list' | 'leads'>('leads');
    const [searchTerm, setSearchTerm] = useState('');
    const [rankFilter, setRankFilter] = useState('all');

    // Modals
    const [selectedCustomer, setSelectedCustomer] = useState<CustomerProfile | null>(null);
    const [isAddLeadOpen, setIsAddLeadOpen] = useState(false);
    const [consultLead, setConsultLead] = useState<CustomerProfile | null>(null);
    const [contractLead, setContractLead] = useState<CustomerProfile | null>(null);

    // Filtered Lists
    const filteredCustomers = useMemo(() => {
        return customers.filter(c => {
            if (c.status === 'Lead') return false;

            const matchSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) || c.phone.includes(searchTerm);
            const matchRank = rankFilter === 'all' || c.rank === rankFilter;
            return matchSearch && matchRank;
        }).sort((a, b) => new Date(b.lastInteractionDate).getTime() - new Date(a.lastInteractionDate).getTime());
    }, [customers, searchTerm, rankFilter]);

    const filteredLeads = useMemo(() => {
        return leads.filter(l => {
            const matchSearch = l.name.toLowerCase().includes(searchTerm.toLowerCase()) || l.phone.includes(searchTerm);
            return matchSearch;
        }).sort((a, b) => new Date(b.lastInteractionDate).getTime() - new Date(a.lastInteractionDate).getTime());
    }, [leads, searchTerm]);

    // Stats
    const totalCustomers = filteredCustomers.length;
    const totalSpent = customers.reduce((sum, c) => sum + c.totalSpent, 0);
    const diamondCount = customers.filter(c => c.rank === 'Kim Cương').length;

    // Lead Stats
    const leadStats = useMemo(() => {
        const total = leads.length;
        const newLeads = leads.filter(l => l.leadStatus === 'New').length;
        const processing = leads.filter(l => l.leadStatus === 'Processing').length;
        const converted = leads.filter(l => l.leadStatus === 'Converted').length;
        const rate = total > 0 ? ((converted / total) * 100).toFixed(1) : 0;
        return { total, newLeads, processing, converted, rate };
    }, [leads]);

    const handleAddLead = (lead: any) => {
        addLead(lead);
    };

    const handleContractSave = (contract: Contract) => {
        // saveContract inside AppContext will now handle the status conversion logic internally
        saveContract(contract);

        alert("Tạo hợp đồng thành công! Trạng thái khách hàng đã được cập nhật sang Đã Chốt.");
    };

    // Helper to get staff name
    const getStaffName = (id?: number) => staffList.find(s => s.id === id)?.name || '---';

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Detail Modal */}
            {selectedCustomer && (
                <CustomerDetailModal
                    isOpen={!!selectedCustomer}
                    onClose={() => setSelectedCustomer(null)}
                    customer={selectedCustomer}
                    contracts={contracts}
                    onSave={(updated) => { updateCustomer(updated); setSelectedCustomer(null); }}
                />
            )}
            {/* Add Lead Modal */}
            <AddLeadModal isOpen={isAddLeadOpen} onClose={() => setIsAddLeadOpen(false)} onSave={handleAddLead} initialService="" />

            {/* Consult Modal */}
            {consultLead && (
                <ConsultLeadModal
                    isOpen={!!consultLead}
                    onClose={() => setConsultLead(null)}
                    lead={consultLead}
                    onUpdate={(updated) => { updateCustomer(updated); setConsultLead(null); }}
                />
            )}

            {/* Contract Creation Modal */}
            {contractLead && (
                <CreateContractModal
                    isOpen={!!contractLead}
                    onClose={() => setContractLead(null)}
                    lead={contractLead}
                    onSave={handleContractSave}
                />
            )}

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h2 className="text-3xl font-bold text-app-primary">Quản lý Khách hàng (CRM)</h2>
                {activeTab === 'leads' && (
                    <button onClick={() => setIsAddLeadOpen(true)} className="bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white font-bold py-2 px-4 rounded-lg shadow-md transition-colors flex items-center gap-2">
                        <PlusIcon className="h-5 w-5" /> Thêm Khách tiềm năng
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div className="border-b border-app">
                <nav className="-mb-px flex space-x-8">
                    <button
                        onClick={() => setActiveTab('leads')}
                        className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === 'leads'
                            ? 'border-[var(--color-accent-500)] text-[var(--color-accent-600)]'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                    >
                        Tiếp nhận Tư vấn (Leads)
                        {leadStats.newLeads > 0 && (
                            <span className="ml-2 bg-red-100 text-red-600 py-0.5 px-2 rounded-full text-xs font-bold">{leadStats.newLeads}</span>
                        )}
                    </button>
                    <button
                        onClick={() => setActiveTab('list')}
                        className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === 'list'
                            ? 'border-[var(--color-accent-500)] text-[var(--color-accent-600)]'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                    >
                        Danh sách Khách hàng
                    </button>
                </nav>
            </div>

            {/* Search Filter Bar */}
            <div className="bg-app-card p-4 rounded-lg border border-app flex flex-col md:flex-row gap-4">
                <input
                    type="text"
                    placeholder="Tìm kiếm theo tên, số điện thoại..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="flex-grow p-2 border rounded-md text-sm bg-app-bg focus:ring-2 focus:ring-[var(--color-accent-500)] outline-none"
                />
                {activeTab === 'list' && (
                    <select
                        value={rankFilter}
                        onChange={e => setRankFilter(e.target.value)}
                        className="p-2 border rounded-md text-sm bg-app-bg min-w-[150px]"
                    >
                        <option value="all">Tất cả hạng</option>
                        <option value="Thành viên">Thành viên</option>
                        <option value="Bạc">Bạc</option>
                        <option value="Vàng">Vàng</option>
                        <option value="Kim Cương">Kim Cương</option>
                    </select>
                )}
            </div>

            {activeTab === 'list' ? (
                // --- CUSTOMER LIST VIEW ---
                <>
                    {/* Stats Row */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 flex items-center gap-4">
                            <div className="p-3 bg-blue-100 text-blue-600 rounded-full"><UserGroupIcon className="h-6 w-6" /></div>
                            <div>
                                <p className="text-sm text-gray-500 font-medium">Tổng khách hàng</p>
                                <p className="text-2xl font-bold text-gray-800 dark:text-white">{totalCustomers}</p>
                            </div>
                        </div>
                        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 flex items-center gap-4">
                            <div className="p-3 bg-green-100 text-green-600 rounded-full"><CurrencyDollarIcon className="h-6 w-6" /></div>
                            <div>
                                <p className="text-sm text-gray-500 font-medium">Tổng chi tiêu (Lifetime)</p>
                                <p className="text-2xl font-bold text-gray-800 dark:text-white">{(totalSpent / 1000000).toFixed(1)} Tr</p>
                            </div>
                        </div>
                        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 flex items-center gap-4">
                            <div className="p-3 bg-purple-100 text-purple-600 rounded-full"><HeartIcon className="h-6 w-6" /></div>
                            <div>
                                <p className="text-sm text-gray-500 font-medium">Khách hàng VIP (Diamond)</p>
                                <p className="text-2xl font-bold text-gray-800 dark:text-white">{diamondCount}</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-app-card rounded-lg border border-app overflow-hidden shadow-sm">
                        <table className="w-full text-sm text-left text-app-secondary">
                            <thead className="bg-app-bg/50 border-b border-app text-xs uppercase font-semibold">
                                <tr>
                                    <th className="px-6 py-3">Khách hàng</th>
                                    <th className="px-6 py-3">Hạng</th>
                                    <th className="px-6 py-3">Tổng chi tiêu</th>
                                    <th className="px-6 py-3 text-center">Số HĐ</th>
                                    <th className="px-6 py-3">Người phụ trách</th>
                                    <th className="px-6 py-3 text-center">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-app">
                                {filteredCustomers.map(customer => (
                                    <tr key={customer.id} className="hover:bg-app-hover transition-colors cursor-pointer" onClick={() => setSelectedCustomer(customer)}>
                                        <td className="px-6 py-4">
                                            <div className="font-bold text-app-primary">{customer.name}</div>
                                            <div className="text-xs text-gray-500 font-mono">{customer.phone}</div>
                                            <div className="text-[10px] text-gray-400 mt-1">{customer.source}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <RankBadge rank={customer.rank} />
                                        </td>
                                        <td className="px-6 py-4 font-mono text-green-600 font-semibold">
                                            {customer.totalSpent.toLocaleString('vi-VN')} đ
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            {customer.contractCount}
                                        </td>
                                        <td className="px-6 py-4 text-xs">
                                            {customer.assignedStaffId ? (
                                                <span className="font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                                                    {getStaffName(customer.assignedStaffId)}
                                                </span>
                                            ) : (
                                                <span className="text-gray-400 italic">--</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <button onClick={(e) => { e.stopPropagation(); setSelectedCustomer(customer); }} className="text-blue-600 hover:underline font-semibold text-xs">Chi tiết</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {filteredCustomers.length === 0 && (
                            <div className="p-10 text-center text-gray-400 italic">Không tìm thấy khách hàng nào.</div>
                        )}
                    </div>
                </>
            ) : (
                // --- LEADS VIEW (TƯ VẤN) ---
                <>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="p-4 bg-blue-50 border border-blue-100 rounded-lg text-center">
                            <p className="text-xs text-blue-600 uppercase font-bold">Tổng Leads</p>
                            <p className="text-2xl font-bold text-blue-800">{leadStats.total}</p>
                        </div>
                        <div className="p-4 bg-yellow-50 border border-yellow-100 rounded-lg text-center">
                            <p className="text-xs text-yellow-600 uppercase font-bold">Đang tư vấn</p>
                            <p className="text-2xl font-bold text-yellow-800">{leadStats.processing}</p>
                        </div>
                        <div className="p-4 bg-green-50 border border-green-100 rounded-lg text-center">
                            <p className="text-xs text-green-600 uppercase font-bold">Đã chốt HĐ</p>
                            <p className="text-2xl font-bold text-green-800">{leadStats.converted}</p>
                        </div>
                        <div className="p-4 bg-purple-50 border border-purple-100 rounded-lg text-center">
                            <p className="text-xs text-purple-600 uppercase font-bold">Tỷ lệ chốt</p>
                            <p className="text-2xl font-bold text-purple-800">{leadStats.rate}%</p>
                        </div>
                    </div>

                    <div className="bg-app-card rounded-lg border border-app overflow-hidden shadow-sm">
                        <table className="w-full text-sm text-left text-app-secondary">
                            <thead className="bg-app-bg/50 border-b border-app text-xs uppercase font-semibold">
                                <tr>
                                    <th className="px-6 py-3">Ngày nhận</th>
                                    <th className="px-6 py-3">Khách hàng</th>
                                    <th className="px-6 py-3">Nguồn</th>
                                    <th className="px-6 py-3">Nhu cầu / Ghi chú</th>
                                    <th className="px-6 py-3 text-center">Người phụ trách</th>
                                    <th className="px-6 py-3 text-center">Trạng thái</th>
                                    <th className="px-6 py-3 text-center">Hành động</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-app">
                                {filteredLeads.map(lead => (
                                    <tr key={lead.id} className="hover:bg-app-hover transition-colors">
                                        <td className="px-6 py-4 text-xs font-mono">
                                            {lead.receivedDate ? new Date(lead.receivedDate).toLocaleString('vi-VN') : new Date(lead.lastInteractionDate).toLocaleDateString('vi-VN')}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="font-bold text-app-primary">{lead.name}</div>
                                            <div className="text-xs text-gray-500 font-mono">{lead.phone}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-xs bg-gray-100 px-2 py-1 rounded font-bold">{lead.source}</span>
                                            {lead.sourceDetail && <div className="text-[10px] text-gray-500 mt-1">{lead.sourceDetail}</div>}
                                        </td>
                                        <td className="px-6 py-4 max-w-xs truncate" title={lead.notes}>
                                            <div className="font-bold text-blue-600 text-xs mb-1">{lead.leadSourceDetail}</div>
                                            {lead.notes}
                                        </td>
                                        <td className="px-6 py-4 text-center text-xs">
                                            {lead.assignedStaffId ? (
                                                <span className="font-semibold text-green-700">
                                                    {getStaffName(lead.assignedStaffId)}
                                                </span>
                                            ) : (
                                                <span className="text-gray-400">---</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <LeadStatusBadge status={lead.leadStatus} />
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            {lead.leadStatus !== 'Converted' && lead.leadStatus !== 'Cancelled' ? (
                                                <div className="flex justify-center gap-2">
                                                    <button
                                                        onClick={() => setConsultLead(lead)}
                                                        className="px-3 py-1 bg-white border border-blue-500 text-blue-600 rounded text-xs font-bold hover:bg-blue-50"
                                                    >
                                                        Tư vấn
                                                    </button>
                                                    <button
                                                        onClick={() => setContractLead(lead)}
                                                        className="px-3 py-1 bg-[var(--color-accent-600)] text-white rounded text-xs font-bold hover:bg-[var(--color-accent-700)] shadow-sm"
                                                    >
                                                        Tạo HĐ
                                                    </button>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-gray-400 italic">Hoàn tất</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {filteredLeads.length === 0 && (
                            <div className="p-10 text-center text-gray-400 italic">Chưa có khách hàng tiềm năng nào.</div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
};

export default Customers;
