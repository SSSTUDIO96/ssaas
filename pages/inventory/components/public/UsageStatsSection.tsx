
import React, { useMemo } from 'react';
import { InventoryItem, UsageRecord, Contract, CostumeGroupStatus } from '../../../../types';
import { BanknotesIcon, CheckBadgeIcon, ClockIcon, CalendarDaysIcon, ArchiveBoxIcon, ArrowPathIcon, MapPinIcon } from '../../../contracts/components/shared/Icons';
import { getContractSuffix } from '../../../../utils/textUtils';

interface UsageStatsSectionProps {
    item: InventoryItem;
    isAuthenticated: boolean;
    userRole?: string;
    onViewHistory: () => void;
    contracts: Contract[];
}

const UsageStatsSection: React.FC<UsageStatsSectionProps> = ({ item, isAuthenticated, userRole, onViewHistory, contracts }) => {
    
    // Derived Stats
    const stats = useMemo(() => {
        if (!item) return { total: 0, futureCount: 0, filteredFuture: [] };
        
        const now = new Date();
        now.setHours(0,0,0,0);
        
        // 1. FILTER PAST RECORDS (Safe Access)
        const allPastRecords = (item.usageHistory?.past || []).filter(u => new Date(u.endDate) < now);
        
        // Display count based on role
        let displayTotalCount = 0;
        if (isAuthenticated) {
            displayTotalCount = allPastRecords.length;
        } else {
            // Customer: Only see Event Day usages
            displayTotalCount = allPastRecords.filter(u => 
                u.purpose.includes('Cưới') || 
                u.purpose.includes('Ăn hỏi') || 
                u.purpose.includes('Tiệc') ||
                u.focusContext?.type === 'eventDay'
            ).length;
        }

        // 2. FILTER FUTURE RECORDS (Safe Access)
        const futureList = (item.usageHistory?.future || []).filter(u => {
             const d = new Date(u.startDate);
             return !isNaN(d.getTime()) && d >= now;
        });

        // Sort by start date ascending
        const filteredFuture = futureList
            .sort((a,b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
            .slice(0, 3);

        return {
            total: displayTotalCount,
            futureCount: futureList.length,
            filteredFuture
        };
    }, [item, isAuthenticated]);

    // Helper to get current status and location of the item in the specific contract context
    const getItemContextInfo = (u: UsageRecord) => {
        if (!u.focusContext || !u.contractId) return null;
        const contract = contracts.find(c => c.id === u.contractId);
        if (!contract) return null;

        const mainItem = contract.items.find(i => i.type === 'Gói Combo');
        if (!mainItem) return null;

        let targetItem: any = null;

        // Logic for Shoot Day
        if (u.focusContext.type === 'shootDay') {
            const { conceptIndex, costumeKey } = u.focusContext;
            const concept = mainItem.shootDayInfo?.concepts?.[conceptIndex];
            if (concept && concept.costumes) {
                const roleItems = concept.costumes[costumeKey]?.items || [];
                targetItem = roleItems.find((i: any) => i.variantId === u.variantId);
            }
        }
        
        // Logic for Event Day
        else if (u.focusContext.type === 'eventDay') {
             const { dayKey, costumeKey } = u.focusContext;
             const dayDetails = mainItem.studioWeddingDetails?.[dayKey];
             if (dayDetails) {
                 const targetList = costumeKey === 'extraRentals' ? dayDetails.costumes.extraRentals : dayDetails.costumes[costumeKey]?.items;
                 targetItem = targetList?.find((i: any) => i.variantId === u.variantId);
             }
        }

        if (targetItem) {
            // Find current location from inventory variants
            const currentVariant = item.variants.find(v => v.id === u.variantId);
            return {
                status: targetItem.status,
                location: currentVariant?.location || '---',
                variantStatus: currentVariant?.status
            };
        }

        return null;
    };

    return (
        <>
            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="bg-green-50 p-4 rounded-xl border border-green-100 flex flex-col items-center text-center">
                    <BanknotesIcon className="h-6 w-6 text-green-600 mb-1" />
                    <span className="text-xs text-green-800 uppercase font-bold">Giá thuê</span>
                    {isAuthenticated || (userRole !== 'Khách hàng') ? (
                         <span className="text-lg font-bold text-green-700">{item.rentalPrice.toLocaleString()} đ</span>
                    ) : (
                         <span className="text-sm font-bold text-blue-600 bg-white px-2 py-1 rounded border border-blue-200 mt-1 cursor-pointer">Liên hệ báo giá</span>
                    )}
                </div>
                
                <div 
                    className={`bg-purple-50 p-4 rounded-xl border border-purple-100 flex flex-col items-center text-center ${isAuthenticated ? 'cursor-pointer hover:bg-purple-100 transition-colors' : ''}`}
                    onClick={() => isAuthenticated && onViewHistory()}
                >
                    <CheckBadgeIcon className="h-6 w-6 text-purple-600 mb-1" />
                    <span className="text-xs text-purple-800 uppercase font-bold">Đã sử dụng</span>
                    <span className="text-lg font-bold text-purple-700">
                        {stats.total} lượt
                        {!isAuthenticated && <span className="text-[10px] block font-normal text-purple-600">(Tiệc Cưới/Hỏi)</span>}
                    </span>
                    {isAuthenticated && <span className="text-[9px] text-blue-600 underline mt-1">Xem chi tiết</span>}
                </div>
            </div>
            
            {/* Future Schedule List */}
            <div>
                <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2"><CalendarDaysIcon className="h-5 w-5 text-blue-600" /> Lịch sử dụng sắp tới ({stats.futureCount})</h3>
                {stats.filteredFuture.length > 0 ? (
                    <div className="space-y-3">
                        {stats.filteredFuture.map((u: UsageRecord, idx: number) => {
                            let displayName = "Đã có lịch đặt";
                            let subInfo = "";
                            const contextInfo = isAuthenticated ? getItemContextInfo(u) : null;
                            const isShootDayContext = u.focusContext?.type === 'shootDay';
                            
                            // Determine Concept Label if Studio Shoot
                            let conceptLabel = "";
                            if (isShootDayContext && u.focusContext?.conceptIndex !== undefined) {
                                conceptLabel = ` - Concept ${Number(u.focusContext.conceptIndex) + 1}`;
                            }

                            if (isAuthenticated) {
                                const contract = contracts.find(c => c.id === u.contractId);
                                displayName = contract?.zaloGroup?.name || u.customerName;
                                subInfo = getContractSuffix(u.contractId);
                            }
                            
                            // Status Badge
                            let StatusBadge = null;
                            if (isAuthenticated && contextInfo) {
                                let badgeColor = 'bg-gray-100 text-gray-600';
                                if (contextInfo.status === 'Đã chuẩn bị') badgeColor = 'bg-yellow-100 text-yellow-700 border-yellow-200';
                                else if (contextInfo.status === 'Đã lấy') badgeColor = 'bg-blue-100 text-blue-700 border-blue-200';
                                else if (contextInfo.status === 'Đã trả') badgeColor = 'bg-green-100 text-green-700 border-green-200';
                                
                                StatusBadge = (
                                    <div className="flex items-center gap-2 mt-2 text-xs">
                                        <span className={`px-2 py-0.5 rounded border ${badgeColor} font-bold`}>{contextInfo.status}</span>
                                        {/* Show location if prepared/waiting */}
                                        {['Đã chuẩn bị', 'Chờ lấy'].includes(contextInfo.status) && (
                                            <span className="flex items-center gap-1 text-gray-500">
                                                <MapPinIcon className="h-3 w-3" /> {contextInfo.location}
                                            </span>
                                        )}
                                    </div>
                                );
                            }

                            return (
                            <div key={idx} className={`flex gap-4 p-3 border rounded-lg shadow-sm transition-all bg-white border-gray-100`}>
                                <div className="flex-shrink-0 w-14 text-center bg-blue-50 rounded-md py-1 px-2 flex flex-col justify-center border border-blue-100 h-fit">
                                    <span className="text-xs text-blue-500 uppercase font-bold">{new Date(u.startDate).toLocaleDateString('vi-VN', { month: 'short' })}</span>
                                    <span className="text-xl font-bold text-blue-700 leading-none">{new Date(u.startDate).getDate()}</span>
                                </div>
                                <div className="flex-grow min-w-0">
                                    <p className={`text-xs font-normal ${isAuthenticated ? 'text-gray-800 font-bold' : 'text-gray-500 italic'} line-clamp-1`} title={displayName}>{displayName}</p>
                                    
                                    {/* Purpose + Concept Line */}
                                    <p className="text-xs font-semibold text-blue-600 mt-1 truncate">
                                        {u.purpose}<span className="text-blue-500 font-bold">{conceptLabel}</span>
                                    </p>

                                    <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1"><ClockIcon className="h-3 w-3" />{new Date(u.startDate).toLocaleDateString('vi-VN')} - {new Date(u.endDate).toLocaleDateString('vi-VN')}</p>
                                    {isAuthenticated && <p className="text-[10px] text-gray-400 mt-1 font-mono truncate">{subInfo}</p>}
                                    
                                    {/* Status Badge (Read Only) */}
                                    {StatusBadge}
                                </div>
                            </div>
                        )})}
                    </div>
                ) : <div className="p-6 bg-gray-50 rounded-lg border border-dashed border-gray-300 text-center text-gray-500 text-sm italic">Hiện chưa có lịch đặt nào sắp tới.</div>}
            </div>
        </>
    );
};

export default UsageStatsSection;
