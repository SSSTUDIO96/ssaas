
import React, { useState, useMemo } from 'react';
import { Contract, SelectedContractItem, ProductProgressStatus, ComboPackage } from '../../types';
import { useContracts, usePersonnel } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { useNotification } from '../../contexts/NotificationContext';
import { formatContractDisplayId } from '../../utils/textUtils';
import { ClockIcon, UserGroupIcon, CalendarDaysIcon, CheckBadgeIcon, ExclamationTriangleIcon } from '../contracts/components/shared/Icons';

type KanbanColumnId = 'pending' | 'editing' | 'review' | 'printing' | 'done';

interface KanbanColumn {
    id: KanbanColumnId;
    title: string;
    color: string;
    statuses: ProductProgressStatus[];
}

interface KanbanCardProps {
    contract: Contract;
    item: SelectedContractItem;
    onStatusChange: (contract: Contract, newStatus: ProductProgressStatus) => void;
    onViewContract: (contractId: string) => void;
}

const COLUMNS: KanbanColumn[] = [
    {
        id: 'pending',
        title: 'Chờ xử lý',
        color: 'border-t-4 border-gray-400',
        statuses: ['Chờ chọn ảnh sửa', 'Đã chọn ảnh sửa']
    },
    {
        id: 'editing',
        title: 'Đang Edit',
        color: 'border-t-4 border-blue-500',
        statuses: ['Đang sửa', 'Sửa Fix lỗi']
    },
    {
        id: 'review',
        title: 'Chờ duyệt',
        color: 'border-t-4 border-yellow-500',
        statuses: ['Đã sửa chờ kiểm tra']
    },
    {
        id: 'printing',
        title: 'Đang in ấn',
        color: 'border-t-4 border-purple-500',
        statuses: ['Sửa OK Chờ gửi in', 'Đã gửi xưởng in', 'Đã nhận lỗi gửi in lại']
    },
    {
        id: 'done',
        title: 'Hoàn tất',
        color: 'border-t-4 border-green-500',
        statuses: ['Đã nhận kiểm tra ok', 'Bàn giao khách hàng ok']
    }
];

const KanbanCard: React.FC<KanbanCardProps> = ({ contract, item, onStatusChange, onViewContract }) => {
    const pkg = item.item as ComboPackage;
    const handoverInfo = item.productHandoverInfo;
    if (!handoverInfo) return null;

    const currentStatus = handoverInfo.productHandoverStatus || 'Chờ chọn ảnh sửa';
    const { staffList } = usePersonnel();
    const assignedStaff = staffList.find(s => s.id === handoverInfo.assignedStaffId);

    // Determine deadline
    const deadline = handoverInfo.editedPhotoInfo?.returnDate
        ? new Date(handoverInfo.editedPhotoInfo.returnDate)
        : null;

    const isOverdue = deadline && new Date() > deadline && currentStatus !== 'Bàn giao khách hàng ok';

    const hasPrints = (pkg.productInfo?.includedPrints?.length || 0) > 0 || (handoverInfo.printedProductInfo?.addedProducts?.length || 0) > 0;

    // Determine available next statuses
    const getNextStatuses = (status: ProductProgressStatus): ProductProgressStatus[] => {
        switch (status) {
            case 'Chờ chọn ảnh sửa': return ['Đã chọn ảnh sửa'];
            case 'Đã chọn ảnh sửa': return ['Đang sửa'];
            case 'Đang sửa': return ['Đã sửa chờ kiểm tra'];
            case 'Đã sửa chờ kiểm tra': return ['Sửa Fix lỗi', hasPrints ? 'Sửa OK Chờ gửi in' : 'Đã nhận kiểm tra ok']; // Skip printing if no prints
            case 'Sửa Fix lỗi': return ['Đã sửa chờ kiểm tra'];
            case 'Sửa OK Chờ gửi in': return ['Đã gửi xưởng in'];
            case 'Đã gửi xưởng in': return ['Đã nhận kiểm tra ok', 'Đã nhận lỗi gửi in lại'];
            case 'Đã nhận lỗi gửi in lại': return ['Đã gửi xưởng in'];
            case 'Đã nhận kiểm tra ok': return ['Bàn giao khách hàng ok'];
            default: return [];
        }
    };

    const nextOptions = getNextStatuses(currentStatus);

    return (
        <div className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow mb-3 flex flex-col gap-2 relative group">
            {isOverdue && (
                <div className="absolute top-2 right-2 text-red-500 animate-pulse" title="Quá hạn trả ảnh">
                    <ExclamationTriangleIcon className="h-5 w-5" />
                </div>
            )}

            <div className="flex justify-between items-start">
                <div>
                    <span
                        onClick={() => onViewContract(contract.id)}
                        className="text-xs font-bold text-blue-600 hover:underline cursor-pointer bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100"
                    >
                        {formatContractDisplayId(contract, contract.id)}
                    </span>
                    <h5 className="font-bold text-sm text-gray-800 dark:text-gray-200 mt-1 truncate max-w-[180px]" title={contract.customerInfo.name}>
                        {contract.customerInfo.name}
                    </h5>
                    <p className="text-xs text-gray-500">{pkg.name}</p>
                </div>
            </div>

            <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1 mt-1">
                <div className="flex items-center gap-1">
                    <UserGroupIcon className="h-3 w-3" />
                    <span>{assignedStaff ? assignedStaff.name : <span className="text-orange-500 italic">Chưa phân công</span>}</span>
                </div>
                {deadline && (
                    <div className={`flex items-center gap-1 ${isOverdue ? 'text-red-600 font-bold' : ''}`}>
                        <ClockIcon className="h-3 w-3" />
                        <span>Hạn trả: {deadline.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}</span>
                    </div>
                )}
            </div>

            {/* Quick Actions */}
            {nextOptions.length > 0 && (
                <div className="mt-2 pt-2 border-t border-gray-100 dark:border-gray-700 flex gap-2 overflow-x-auto">
                    {nextOptions.map(opt => (
                        <button
                            key={opt}
                            onClick={(e) => { e.stopPropagation(); onStatusChange(contract, opt); }}
                            className="flex-shrink-0 px-2 py-1 bg-gray-100 hover:bg-blue-50 text-gray-700 hover:text-blue-700 text-[10px] font-bold rounded border border-gray-200 hover:border-blue-200 transition-colors"
                        >
                            → {opt.replace('Đã ', '').replace('Bàn giao ', '')}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

const PostProductionKanban: React.FC = () => {
    const { contracts, updateContract } = useContracts();
    const { user, checkPermission } = useAuth();
    const { notifyDepartment } = useNotification();
    const [searchTerm, setSearchTerm] = useState('');

    // Filter contracts that have combo packages
    const activeContracts = useMemo(() => {
        return contracts.filter(c =>
            c.status !== 'Đã hủy' &&
            c.items.some(i => i.type === 'Gói Combo' && i.productHandoverInfo)
        );
    }, [contracts]);

    // Group by status
    const kanbanData = useMemo(() => {
        const data: Record<KanbanColumnId, { contract: Contract, item: SelectedContractItem }[]> = {
            pending: [], editing: [], review: [], printing: [], done: []
        };

        activeContracts.forEach(contract => {
            const item = contract.items.find(i => i.type === 'Gói Combo') as SelectedContractItem;
            const status = item.productHandoverInfo?.productHandoverStatus || 'Chờ chọn ảnh sửa';

            // Search Filter
            if (searchTerm) {
                const term = searchTerm.toLowerCase();
                if (!contract.customerInfo.name.toLowerCase().includes(term) && !contract.id.toLowerCase().includes(term)) return;
            }

            // Map status to column
            const column = COLUMNS.find(col => col.statuses.includes(status));
            if (column) {
                data[column.id].push({ contract, item });
            }
        });

        return data;
    }, [activeContracts, searchTerm]);

    const handleStatusChange = (contract: Contract, newStatus: ProductProgressStatus) => {
        const updatedContract = JSON.parse(JSON.stringify(contract));
        const item = updatedContract.items.find((i: any) => i.type === 'Gói Combo');
        if (item && item.productHandoverInfo) {
            const oldStatus = item.productHandoverInfo.productHandoverStatus;
            item.productHandoverInfo.productHandoverStatus = newStatus;

            // Log history
            if (!item.productHandoverInfo.progressHistory) item.productHandoverInfo.progressHistory = [];
            item.productHandoverInfo.progressHistory.push({
                status: newStatus,
                date: new Date().toISOString(),
                user: user?.name || 'Unknown'
            });

            updatedContract.editHistory.push({
                date: new Date().toISOString(),
                user: user?.name || 'Unknown',
                team: user?.team || 'System',
                field: 'Tiến độ Hậu kỳ (Kanban)',
                oldValue: oldStatus,
                newValue: newStatus
            });

            updateContract(updatedContract);

            // Send notification for progress change
            const timeNow = new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
            notifyDepartment({
                title: `[${contract.id}] ${newStatus}`,
                message: `Cập nhật bởi: ${user?.name || 'Admin'} | ${timeNow}`,
                department: 'Photo',
                action: 'progress_updated',
                type: 'info',
                link: `hop-dong#id=${contract.id}&focus=productHandoverInfo`
            });
        }
    };

    const handleViewContract = (id: string) => {
        // This would typically open the detailed modal.
        // For now, we can just alert or log, as this component is standalone.
        // In full integration, we'd pass a handler from parent or use context to open the global modal.
        console.log("Open contract", id);
    };

    return (
        <div className="h-full flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex justify-between items-center mb-4 shrink-0 px-1">
                <h2 className="text-2xl font-bold text-app-primary">Tiến độ Hậu kỳ (Kanban)</h2>
                <div className="relative">
                    <input
                        type="text"
                        placeholder="Tìm kiếm HĐ..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="pl-8 p-2 border rounded-md text-sm w-64 bg-white dark:bg-gray-800"
                    />
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400 absolute left-2.5 top-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                </div>
            </div>

            {/* Board */}
            <div className="flex-grow overflow-x-auto overflow-y-hidden">
                <div className="flex h-full gap-4 min-w-[1200px] px-1 pb-2">
                    {COLUMNS.map(col => (
                        <div key={col.id} className="flex-1 flex flex-col h-full bg-gray-50 dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 min-w-[280px]">
                            {/* Column Header */}
                            <div className={`p-3 bg-white dark:bg-gray-800 rounded-t-xl border-b border-gray-100 dark:border-gray-700 flex justify-between items-center ${col.color}`}>
                                <h3 className="font-bold text-sm text-gray-700 dark:text-gray-200 uppercase">{col.title}</h3>
                                <span className="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs font-bold px-2 py-0.5 rounded-full">
                                    {kanbanData[col.id].length}
                                </span>
                            </div>

                            {/* Cards Container */}
                            <div className="flex-grow p-2 overflow-y-auto custom-scrollbar space-y-2">
                                {kanbanData[col.id].map(({ contract, item }) => (
                                    <KanbanCard
                                        key={contract.id}
                                        contract={contract}
                                        item={item}
                                        onStatusChange={handleStatusChange}
                                        onViewContract={handleViewContract}
                                    />
                                ))}
                                {kanbanData[col.id].length === 0 && (
                                    <div className="text-center py-10 text-gray-400 italic text-xs">
                                        Trống
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default PostProductionKanban;
