
import React, { useState, useMemo } from 'react';
import { Contract, ComboPackage } from '../../../types';
import { useContracts, useSettings } from '../../../contexts/AppContext';
import { initialSingleServices } from '../../../data/pricing/singleServices';
import { PhotoIcon, SparklesIcon, TshirtIcon, CameraIcon, SearchIcon, FilterIcon, CalendarDaysIcon, ChevronDownIcon } from '../../contracts/components/shared/Icons';

interface IncurredCostsProps {
    currentDate: Date; // Dùng làm default cho filter nếu cần
    onViewContract: (id: string) => void;
    onViewPO?: (id: string) => void; // Added Prop
}

type FilterMode = 'month' | 'year' | 'range';

interface IncurredDetail {
    category: 'product' | 'makeup' | 'costume' | 'photo';
    label: string;
    amount: number;
    note?: string;
}

interface ContractIncurredData {
    contract: Contract;
    details: IncurredDetail[];
    totalAmount: number;
}

const IncurredCosts: React.FC<IncurredCostsProps> = ({ currentDate, onViewContract }) => {
    const { contracts } = useContracts();
    const { surchargeRates } = useSettings();

    // --- FILTER STATE ---
    const [filterMode, setFilterMode] = useState<FilterMode>('month');
    const [selectedMonth, setSelectedMonth] = useState(`${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`);
    const [selectedYear, setSelectedYear] = useState(String(currentDate.getFullYear()));
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    // --- DATA PROCESSING ---
    const reportData = useMemo(() => {
        const result: ContractIncurredData[] = [];

        // 1. Determine Date Range
        let start: Date, end: Date;
        if (filterMode === 'month') {
            const [y, m] = selectedMonth.split('-').map(Number);
            start = new Date(y, m - 1, 1);
            end = new Date(y, m, 0); end.setHours(23, 59, 59, 999);
        } else if (filterMode === 'year') {
            start = new Date(Number(selectedYear), 0, 1);
            end = new Date(Number(selectedYear), 11, 31); end.setHours(23, 59, 59, 999);
        } else {
            start = startDate ? new Date(startDate) : new Date(0);
            end = endDate ? new Date(endDate) : new Date(8640000000000000);
            if (endDate) end.setHours(23, 59, 59, 999);
        }

        // 2. Filter Contracts
        const filteredContracts = contracts.filter(c => {
            const cDate = new Date(c.creationDate);
            const inDateRange = cDate >= start && cDate <= end;

            if (!inDateRange) return false;

            if (searchTerm) {
                const term = searchTerm.toLowerCase();
                return c.id.toLowerCase().includes(term) ||
                    c.customerInfo.name.toLowerCase().includes(term) ||
                    c.customerInfo.phone.includes(term);
            }
            return true;
        });

        // 3. Extract Incurred Costs
        filteredContracts.forEach(contract => {
            const mainItem = contract.items.find(i => i.type === 'Gói Combo');
            if (!mainItem) return; // Chỉ xét gói Combo

            const pkg = mainItem.item as ComboPackage;
            const details: IncurredDetail[] = [];

            // --- GROUP 1: SẢN PHẨM ẢNH (In thêm, Nâng cấp, Sửa thêm) ---
            if (mainItem.productHandoverInfo) {
                const handover = mainItem.productHandoverInfo;
                // Added/Upgraded Prints
                handover.printedProductInfo.addedProducts.forEach(p => {
                    if (p.price > 0) {
                        details.push({
                            category: 'product',
                            label: `${p.upgradeFromId ? 'Nâng cấp' : 'In thêm'}: ${p.quantity}x ${p.name}`,
                            amount: p.price
                        });
                    }
                });
                // Extra Edits
                const extraEditedCount = handover.editedPhotoInfo.extraEditedCount || 0;
                if (extraEditedCount > 0) {
                    const pricePerPhoto = surchargeRates.edit.byCategory?.[pkg.category]?.price ?? surchargeRates.edit.extraPerPhoto;
                    const amount = extraEditedCount * pricePerPhoto;
                    details.push({
                        category: 'product',
                        label: `Sửa thêm ${extraEditedCount} ảnh`,
                        amount: amount
                    });
                }
            }

            // --- PROCESS EVENT DAYS (Makeup, Photo, Costume) ---
            if (mainItem.studioWeddingDetails) {
                (['engagementDay', 'weddingDay'] as const).forEach(dayKey => {
                    const day = mainItem.studioWeddingDetails![dayKey];
                    const pkgDayConfig = pkg.eventDays?.[dayKey === 'engagementDay' ? 'engagement' : 'wedding'];
                    const dayLabel = dayKey === 'engagementDay' ? 'Ăn hỏi' : 'Cưới';
                    if (!day) return;

                    // --- GROUP 2: MAKEUP (Thêm lượt, Di chuyển) ---
                    // Travel Fee
                    const maxDist = pkgDayConfig?.makeupLocation === 'Tại nhà' ? (pkgDayConfig.maxTravelDistance || 0) : 0;
                    const makeupKm = (day.makeup.locationType?.startsWith('home') || day.makeup.locationType === 'other') ? (day.makeup.travelDistanceKm || 0) : 0;
                    if (makeupKm > maxDist) {
                        const extraKm = makeupKm - maxDist;
                        const amount = extraKm * surchargeRates.makeup.travelFeePerKm;
                        details.push({
                            category: 'makeup',
                            label: `Phí di chuyển Makeup (${extraKm}km quá giới hạn) - ${dayLabel}`,
                            amount: amount
                        });
                    }
                    // Extra Services (Moms, Family)
                    day.makeup.extraServices?.forEach(es => {
                        const sInfo = initialSingleServices.find(s => s.id === es.serviceId);
                        if (sInfo && sInfo.category === 'Makeup') {
                            const amount = sInfo.price * (es.quantity || 1);
                            details.push({
                                category: 'makeup',
                                label: `${sInfo.name} (${es.quantity || 1}) - ${dayLabel}`,
                                amount: amount
                            });
                        }
                    });
                    // Main Makeup if NOT in package
                    if (day.makeup.useService && (!pkgDayConfig || pkgDayConfig.makeupSessions === 0)) {
                        const amount = 1000000; // Mock base price
                        details.push({
                            category: 'makeup',
                            label: `Makeup Cô dâu (Ngoài gói) - ${dayLabel}`,
                            amount: amount
                        });
                    }

                    // --- GROUP 3: TRANG PHỤC (Thuê thêm, Nâng cấp) ---
                    // Extra Rentals
                    day.costumes.extraRentals?.forEach(rental => {
                        const price = (rental.rentalPrice || 0) * rental.quantity;
                        let discount = 0;
                        if (rental.discountType === 'percent') discount = price * (rental.discountValue || 0) / 100;
                        else discount = rental.discountValue || 0;
                        const final = Math.max(0, price - discount);

                        details.push({
                            category: 'costume',
                            label: `Thuê thêm: ${rental.quantity}x ${rental.name}`,
                            amount: final,
                            note: dayLabel
                        });
                    });
                    // Upgrade Dress
                    if (dayKey === 'weddingDay' && pkgDayConfig?.maxBrideDressValue && day.costumes.bride?.items) {
                        day.costumes.bride.items.forEach(d => {
                            const price = d.rentalPrice || 0;
                            const limit = pkgDayConfig.maxBrideDressValue!;
                            if (price > limit) {
                                const diff = (price - limit) * d.quantity;
                                details.push({
                                    category: 'costume',
                                    label: `Nâng cấp váy: ${d.name}`,
                                    amount: diff
                                });
                            }
                        });
                    }

                    // --- GROUP 4: CHỤP NGÀY TỔ CHỨC (Chụp, Di chuyển) ---
                    if (day.photography.useService) {
                        // Shooting Cost if not in package
                        if (!pkgDayConfig?.photography) {
                            const amount = dayKey === 'engagementDay' ? surchargeRates.photo.engagementExtra : surchargeRates.photo.weddingExtra;
                            details.push({
                                category: 'photo',
                                label: `Chụp ảnh ${dayLabel} (Ngoài gói)`,
                                amount: amount
                            });
                        }
                        // Travel Cost
                        if ((day.photography.locationType === 'groom_to_bride' || day.photography.locationType === 'bride_to_groom') && (day.photography.travelDistanceKm || 0) > 40) {
                            const amount = surchargeRates.photo.travelSurcharge;
                            details.push({
                                category: 'photo',
                                label: `Phụ phí di chuyển Chụp ảnh - ${dayLabel}`,
                                amount: amount
                            });
                        }
                    }
                });

                // Check Combined Photo
                const { engagementDay, weddingDay } = mainItem.studioWeddingDetails;
                if (engagementDay.date && engagementDay.date === weddingDay.date && engagementDay.photography.useService && weddingDay.photography.useService) {
                    // Nếu cả 2 đều dùng và không có trong gói, tính gói gộp (logic đơn giản hóa, ở trên đã cộng lẻ, ở đây có thể điều chỉnh nếu cần)
                    // Ở đây giữ nguyên logic cộng lẻ để minh họa
                }
            }

            if (details.length > 0) {
                result.push({
                    contract: contract,
                    details: details,
                    totalAmount: details.reduce((sum, d) => sum + d.amount, 0)
                });
            }
        });

        return result;
    }, [contracts, filterMode, selectedMonth, selectedYear, startDate, endDate, searchTerm, surchargeRates]);

    // --- TOTALS ---
    const totals = useMemo(() => {
        return reportData.reduce((acc, item) => {
            acc.total += item.totalAmount;
            item.details.forEach(d => {
                acc[d.category] += d.amount;
            });
            return acc;
        }, { total: 0, product: 0, makeup: 0, costume: 0, photo: 0 });
    }, [reportData]);

    const inputClass = "block w-full rounded-md border-app bg-white dark:bg-gray-800 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm p-1.5 text-app-primary";

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                <div>
                    <h3 className="text-xl font-bold text-app-primary">Báo cáo Các khoản Phát sinh (Incurred Costs)</h3>
                    <p className="text-sm text-app-secondary mt-1">Tổng hợp các dịch vụ dùng thêm ngoài gói cơ bản.</p>
                </div>

                {/* FILTERS */}
                <div className="flex flex-wrap items-center gap-3 bg-app-card p-2 rounded-lg border border-app shadow-sm">
                    <div className="flex items-center">
                        <FilterIcon className="h-4 w-4 text-gray-500 mr-2" />
                        <select value={filterMode} onChange={e => setFilterMode(e.target.value as FilterMode)} className={`${inputClass} font-semibold w-auto`}>
                            <option value="month">Theo Tháng</option>
                            <option value="year">Theo Năm</option>
                            <option value="range">Khoảng ngày</option>
                        </select>
                    </div>

                    <div className="w-px h-6 bg-gray-300"></div>

                    {filterMode === 'month' && <input type="month" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} className={inputClass} />}
                    {filterMode === 'year' && (
                        <select value={selectedYear} onChange={e => setSelectedYear(e.target.value)} className={inputClass}>
                            {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(y => <option key={y} value={y}>{y}</option>)}
                        </select>
                    )}
                    {filterMode === 'range' && (
                        <div className="flex items-center gap-2">
                            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className={inputClass} />
                            <span>-</span>
                            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className={inputClass} />
                        </div>
                    )}

                    <div className="relative">
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            placeholder="Tìm HĐ, tên khách..."
                            className={`${inputClass} pl-8 w-40 md:w-56`}
                        />
                        <SearchIcon className="h-4 w-4 text-gray-400 absolute left-2 top-2" />
                    </div>
                </div>
            </div>

            {/* TOTALS CARDS */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg border border-purple-200 dark:border-purple-800 flex items-center gap-3">
                    <div className="p-2 bg-purple-100 dark:bg-purple-800 rounded-full text-purple-600 dark:text-purple-200"><PhotoIcon className="h-5 w-5" /></div>
                    <div><p className="text-xs text-purple-600 font-bold uppercase">Sản phẩm Ảnh</p><p className="text-lg font-bold text-purple-800 dark:text-purple-100">{totals.product.toLocaleString()} đ</p></div>
                </div>
                <div className="bg-rose-50 dark:bg-rose-900/20 p-3 rounded-lg border border-rose-200 dark:border-rose-800 flex items-center gap-3">
                    <div className="p-2 bg-rose-100 dark:bg-rose-800 rounded-full text-rose-600 dark:text-rose-200"><SparklesIcon className="h-5 w-5" /></div>
                    <div><p className="text-xs text-rose-600 font-bold uppercase">Makeup</p><p className="text-lg font-bold text-rose-800 dark:text-rose-100">{totals.makeup.toLocaleString()} đ</p></div>
                </div>
                <div className="bg-violet-50 dark:bg-violet-900/20 p-3 rounded-lg border border-violet-200 dark:border-violet-800 flex items-center gap-3">
                    <div className="p-2 bg-violet-100 dark:bg-violet-800 rounded-full text-violet-600 dark:text-violet-200"><TshirtIcon className="h-5 w-5" /></div>
                    <div><p className="text-xs text-violet-600 font-bold uppercase">Trang phục</p><p className="text-lg font-bold text-violet-800 dark:text-violet-100">{totals.costume.toLocaleString()} đ</p></div>
                </div>
                <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg border border-blue-200 dark:border-blue-800 flex items-center gap-3">
                    <div className="p-2 bg-blue-100 dark:bg-blue-800 rounded-full text-blue-600 dark:text-blue-200"><CameraIcon className="h-5 w-5" /></div>
                    <div><p className="text-xs text-blue-600 font-bold uppercase">Chụp Ngày lễ</p><p className="text-lg font-bold text-blue-800 dark:text-blue-100">{totals.photo.toLocaleString()} đ</p></div>
                </div>
            </div>

            <div className="bg-gray-100 dark:bg-gray-700/30 p-2 rounded-md flex justify-between items-center px-4 border border-gray-200 dark:border-gray-600">
                <span className="text-sm font-semibold text-gray-600 dark:text-gray-300">TỔNG CỘNG PHÁT SINH (Trong kỳ)</span>
                <span className="text-xl font-bold text-red-600 dark:text-red-400">{totals.total.toLocaleString('vi-VN')} đ</span>
            </div>

            {/* DETAILED LIST BY CONTRACT */}
            <div className="space-y-4">
                {reportData.length > 0 ? (
                    reportData.map((item) => (
                        <div key={item.contract.id} className="bg-white dark:bg-gray-800 rounded-xl border border-app shadow-sm overflow-hidden">
                            {/* Contract Header */}
                            <div className="p-3 bg-gray-50 dark:bg-gray-900/50 border-b border-app flex justify-between items-center">
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={() => onViewContract(item.contract.id)}
                                        className="font-mono text-sm font-bold text-blue-600 hover:underline bg-white px-2 py-0.5 rounded border border-blue-200"
                                    >
                                        {item.contract.id}
                                    </button>
                                    <div>
                                        <p className="text-sm font-bold text-app-primary">{item.contract.customerInfo.name}</p>
                                        <p className="text-xs text-gray-500 flex items-center gap-1">
                                            <CalendarDaysIcon className="h-3 w-3" />
                                            Ngày tạo: {new Date(item.contract.creationDate).toLocaleDateString('vi-VN')}
                                        </p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <span className="text-xs text-gray-500 uppercase font-bold">Tổng phát sinh</span>
                                    <p className="text-base font-bold text-red-600">{item.totalAmount.toLocaleString()} đ</p>
                                </div>
                            </div>

                            {/* Incurred Items Table */}
                            <div className="p-0">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-white dark:bg-gray-800 text-xs uppercase text-gray-500 font-semibold border-b border-app/50">
                                        <tr>
                                            <th className="px-4 py-2 w-10"></th>
                                            <th className="px-4 py-2">Nội dung chi tiết</th>
                                            <th className="px-4 py-2 text-right w-32">Giá trị</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                        {item.details.map((d, idx) => {
                                            let icon = <div />;
                                            let color = "text-gray-500";
                                            if (d.category === 'product') { icon = <PhotoIcon className="h-4 w-4" />; color = "text-purple-600"; }
                                            if (d.category === 'makeup') { icon = <SparklesIcon className="h-4 w-4" />; color = "text-rose-600"; }
                                            if (d.category === 'costume') { icon = <TshirtIcon className="h-4 w-4" />; color = "text-violet-600"; }
                                            if (d.category === 'photo') { icon = <CameraIcon className="h-4 w-4" />; color = "text-blue-600"; }

                                            return (
                                                <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                                    <td className={`px-4 py-2 text-center ${color}`}>{icon}</td>
                                                    <td className="px-4 py-2 text-gray-700 dark:text-gray-300">
                                                        {d.label} {d.note && <span className="text-xs text-gray-400 italic">({d.note})</span>}
                                                    </td>
                                                    <td className="px-4 py-2 text-right font-mono font-medium text-app-primary">
                                                        {d.amount.toLocaleString()}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="text-center py-12 bg-app-card border border-dashed border-app rounded-xl">
                        <p className="text-gray-400 italic">Không có khoản phát sinh nào trong khoảng thời gian này.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default IncurredCosts;
