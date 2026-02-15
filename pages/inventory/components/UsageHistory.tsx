
import React, { useState, useMemo } from 'react';
import { InventoryItem, UsageRecord, EnrichedUsageRecord } from '../../../types';
import ImageDetailLightbox from '../../../components/ImageDetailLightbox';
import UsageCalendar from './UsageCalendar';
import { getContractSuffix } from '../../../utils/textUtils';

interface UsageHistoryProps {
    inventoryItems: InventoryItem[];
    onOpenContract: (contractId: string, focusField: string | null) => void;
}

const getStatusClass = (type: 'past' | 'future') => {
    switch (type) {
        case 'past': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
        case 'future': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
    }
}

const getPurposeBadge = (purpose: string) => {
    let colorClass = 'bg-gray-100 text-gray-800';
    if (purpose.includes('Studio')) colorClass = 'bg-blue-100 text-blue-800';
    else if (purpose.includes('Ăn hỏi')) colorClass = 'bg-pink-100 text-pink-800';
    else if (purpose.includes('Cưới')) colorClass = 'bg-red-100 text-red-800';
    else if (purpose.includes('Chụp mẫu')) colorClass = 'bg-purple-100 text-purple-800';
    return <span className={`px-2 py-0.5 rounded text-xs font-semibold ${colorClass}`}>{purpose}</span>;
};

const UsageHistory: React.FC<UsageHistoryProps> = ({ inventoryItems, onOpenContract }) => {
    const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
    const [filters, setFilters] = useState({ searchTerm: '', status: '', startDate: '', endDate: '' });
    const [lightboxUsage, setLightboxUsage] = useState<EnrichedUsageRecord | null>(null);

    const handleFilterChange = (filterName: keyof typeof filters, value: string) => {
        setFilters(prev => ({ ...prev, [filterName]: value }));
    };

    const clearFilters = () => setFilters({ searchTerm: '', status: '', startDate: '', endDate: '' });

    const allUsageRecords = useMemo((): EnrichedUsageRecord[] => {
        const records: EnrichedUsageRecord[] = [];
        inventoryItems.forEach(item => {
            const processRecord = (record: UsageRecord, type: 'past' | 'future') => {
                const variant = item.variants.find(v => v.id === record.variantId);
                records.push({ ...record, itemId: item.id, itemName: item.name, itemImageUrl: item.imageUrl, type, subCategory: item.subCategory, size: variant?.size, focusContext: record.focusContext });
            };
            // SAFE ACCESS HERE
            (item.usageHistory?.past || []).forEach(record => processRecord(record, 'past'));
            (item.usageHistory?.future || []).forEach(record => processRecord(record, 'future'));
        });
        return records.sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
    }, [inventoryItems]);

    const groupedAndFilteredRecords = useMemo(() => {
        const filteredRecords = allUsageRecords.filter(record => {
            const term = filters.searchTerm.toLowerCase();
            const searchMatch = !term || record.itemName.toLowerCase().includes(term) || record.itemId.toLowerCase().includes(term) || record.customerName.toLowerCase().includes(term) || record.contractId.toLowerCase().includes(term);
            const statusMatch = !filters.status || record.type === filters.status;
            const recordDate = new Date(record.startDate); recordDate.setHours(0, 0, 0, 0);
            let dateMatch = true;
            if (filters.startDate) { const startDate = new Date(filters.startDate); startDate.setHours(0, 0, 0, 0); if (recordDate < startDate) dateMatch = false; }
            if (filters.endDate) { const endDate = new Date(filters.endDate); endDate.setHours(0, 0, 0, 0); if (recordDate > endDate) dateMatch = false; }
            return searchMatch && statusMatch && dateMatch;
        });

        const groups: Record<string, any> = {};
        filteredRecords.forEach(record => {
            const key = `${record.contractId}|${record.startDate}|${record.endDate}|${record.purpose}`;
            if (!groups[key]) groups[key] = { key, contractId: record.contractId, customerName: record.customerName, purpose: record.purpose, startDate: record.startDate, endDate: record.endDate, type: record.type, items: [] };
            let itemGroup = groups[key].items.find((i: any) => i.itemId === record.itemId);
            if (!itemGroup) { itemGroup = { itemId: record.itemId, itemName: record.itemName, itemImageUrl: record.itemImageUrl, subCategory: record.subCategory, variants: [] }; groups[key].items.push(itemGroup); }
            let variantGroup = itemGroup.variants.find((v: any) => v.size === record.size);
            if (!variantGroup) { variantGroup = { size: record.size, quantity: 0 }; itemGroup.variants.push(variantGroup); }
            variantGroup.quantity += 1;
        });
        return Object.values(groups);
    }, [allUsageRecords, filters]);

    const inputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";

    return (
        <div className="space-y-6">
            {lightboxUsage && <ImageDetailLightbox isOpen={!!lightboxUsage} onClose={() => setLightboxUsage(null)} imageUrl={lightboxUsage.itemImageUrl} title={lightboxUsage.itemName} subtitle={`Lượt thuê của: ${lightboxUsage.customerName}`} details={[{ label: 'Mã Hợp Đồng', value: lightboxUsage.contractId }, { label: 'Từ Ngày', value: new Date(lightboxUsage.startDate).toLocaleDateString('vi-VN') }, { label: 'Đến Ngày', value: new Date(lightboxUsage.endDate).toLocaleDateString('vi-VN') }]} />}
            <div className="flex justify-between items-center">
                <h3 className="text-xl font-semibold text-app-primary">Toàn bộ Lịch sử sử dụng</h3>
                <div className="flex items-center"><button onClick={() => setViewMode('list')} className={`px-3 py-1.5 text-sm rounded-l-md transition-colors ${viewMode === 'list' ? 'bg-[var(--color-accent-600)] text-white' : 'bg-app-card hover:bg-app-hover border border-app'}`}>Danh sách</button><button onClick={() => setViewMode('board')} className={`px-3 py-1.5 text-sm rounded-r-md transition-colors ${viewMode === 'board' ? 'bg-[var(--color-accent-600)] text-white' : 'bg-app-card hover:bg-app-hover border border-app'}`}>Lịch</button></div>
            </div>
            <div className="bg-app-card p-4 rounded-lg border border-app">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="lg:col-span-2"><label htmlFor="filter-search" className={labelClass}>Tìm kiếm</label><input id="filter-search" type="text" placeholder="Tên SP, Mã, Khách hàng..." value={filters.searchTerm} onChange={e => handleFilterChange('searchTerm', e.target.value)} className={inputClass} /></div>
                    <div><label htmlFor="filter-status" className={labelClass}>Trạng thái</label><select id="filter-status" value={filters.status} onChange={e => handleFilterChange('status', e.target.value)} className={inputClass}><option value="">Tất cả</option><option value="future">Sắp tới</option><option value="past">Đã qua</option></select></div>
                    <div className="flex items-end"><button onClick={clearFilters} className="w-full py-2 px-4 border border-app rounded-md text-sm font-medium text-app-secondary hover:bg-app-hover">Xóa bộ lọc</button></div>
                    <div className="lg:col-span-4"><label className={labelClass}>Khoảng thời gian sử dụng</label><div className="flex items-center space-x-2"><input type="date" value={filters.startDate} onChange={e => handleFilterChange('startDate', e.target.value)} className={inputClass} /><span className="text-app-secondary">-</span><input type="date" value={filters.endDate} onChange={e => handleFilterChange('endDate', e.target.value)} className={inputClass} /></div></div>
                </div>
            </div>
            {viewMode === 'list' ? (
                <div className="bg-app-card rounded-lg shadow-inner border border-app overflow-x-auto">
                    <table className="w-full text-sm text-left text-app-secondary">
                        <thead className="text-xs uppercase bg-app-bg/50">
                            <tr>
                                <th scope="col" className="px-6 py-3">Khách hàng</th>
                                <th scope="col" className="px-6 py-3">Mục đích</th>
                                <th scope="col" className="px-6 py-3">Thời gian</th>
                                <th scope="col" className="px-6 py-3">Trang phục & Chi tiết</th>
                                <th scope="col" className="px-6 py-3 text-center">Trạng thái</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-app">
                            {groupedAndFilteredRecords.map((record: any) => (
                                <tr key={record.key} className="hover:bg-app-hover">
                                    <td className="px-6 py-4">
                                        <div className="font-bold text-app-primary">{record.customerName}</div>
                                        <div className="text-xs font-mono text-gray-500">{getContractSuffix(record.contractId)}</div>
                                    </td>
                                    <td className="px-6 py-4">{getPurposeBadge(record.purpose)}</td>
                                    <td className="px-6 py-4">{new Date(record.startDate).toLocaleDateString('vi-VN')} - {new Date(record.endDate).toLocaleDateString('vi-VN')}</td>
                                    <td className="px-6 py-4">
                                        <ul className="space-y-2">
                                            {record.items.map((item: any) => (
                                                <li key={item.itemId}>
                                                    <div className="flex items-center space-x-2">
                                                        <img src={item.itemImageUrl} alt={item.itemName} className="h-10 w-10 rounded-md object-cover" />
                                                        <div>
                                                            <div className="font-medium text-app-primary text-xs">{item.itemName}</div>
                                                            <div className="text-[10px] text-app-secondary">{item.variants.map((v: any) => `${v.quantity}x Size ${v.size || 'N/A'}`).join(', ')}</div>
                                                        </div>
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    </td>
                                    <td className="px-6 py-4 text-center"><span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusClass(record.type)}`}>{record.type === 'past' ? 'Đã qua' : 'Sắp tới'}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {groupedAndFilteredRecords.length === 0 && <p className="p-4 text-center text-sm text-app-secondary">Không có lịch sử nào khớp với bộ lọc.</p>}
                </div>
            ) : <UsageCalendar usageRecords={allUsageRecords} onOpenContract={onOpenContract} />}
        </div>
    );
};

export default UsageHistory;
