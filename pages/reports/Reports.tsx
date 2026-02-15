
import React, { useState, useMemo } from 'react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useReportData } from './useReportData';
import { getVietnamToday } from '../../utils/dateUtils';
import { useAuth } from '../../contexts/AuthContext';
import { Team } from '../../types';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF', '#FF5733', '#C70039', '#900C3F'];

type DateFilterMode = 'all' | 'month' | 'quarter' | 'year' | 'custom';

const StatCard: React.FC<{ title: string; value: string; subValue?: string; color?: string }> = ({ title, value, subValue, color = "bg-app-card" }) => (
    <div className={`${color} p-4 rounded-lg shadow-md border border-app`}>
        <p className="text-sm text-app-secondary font-medium">{title}</p>
        <p className="text-2xl font-bold text-app-primary mt-1">{value}</p>
        {subValue && <p className="text-xs text-app-secondary mt-1">{subValue}</p>}
    </div>
);

type ReportTab = 'contracts' | 'work' | 'printing' | 'investment' | 'inventory' | 'financial';

// Helper function to get quarter dates
const getQuarterDates = (year: number, quarter: number) => {
    const startMonth = (quarter - 1) * 3;
    const startDate = new Date(year, startMonth, 1);
    const endDate = new Date(year, startMonth + 3, 0); // Last day of quarter
    return { startDate, endDate };
};

const Reports: React.FC = () => {
    const { user, checkPermission } = useAuth();
    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);

    const today = getVietnamToday();

    // Date filter mode state - default to 'month'
    const [filterMode, setFilterMode] = useState<DateFilterMode>('month');
    const [selectedYear, setSelectedYear] = useState(today.getFullYear());
    const [selectedMonth, setSelectedMonth] = useState(today.getMonth()); // 0-indexed
    const [selectedQuarter, setSelectedQuarter] = useState(Math.floor(today.getMonth() / 3) + 1);

    // Custom date range state (for 'custom' mode) - must be declared before useMemo
    const [customStartDate, setCustomStartDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0]);
    const [customEndDate, setCustomEndDate] = useState(new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0]);

    // Calculate startDate and endDate based on filter mode
    const { startDate, endDate } = useMemo(() => {
        let start: string;
        let end: string;

        if (filterMode === 'month') {
            const firstDay = new Date(selectedYear, selectedMonth, 1);
            const lastDay = new Date(selectedYear, selectedMonth + 1, 0);
            start = firstDay.toISOString().split('T')[0];
            end = lastDay.toISOString().split('T')[0];
        } else if (filterMode === 'quarter') {
            const { startDate: qStart, endDate: qEnd } = getQuarterDates(selectedYear, selectedQuarter);
            start = qStart.toISOString().split('T')[0];
            end = qEnd.toISOString().split('T')[0];
        } else if (filterMode === 'year') {
            start = `${selectedYear}-01-01`;
            end = `${selectedYear}-12-31`;
        } else if (filterMode === 'all') {
            // All time - use a very wide range
            start = '2020-01-01';
            end = `${today.getFullYear() + 1}-12-31`;
        } else {
            // Custom mode - use stored custom dates
            start = customStartDate;
            end = customEndDate;
        }

        return { startDate: start, endDate: end };
    }, [filterMode, selectedYear, selectedMonth, selectedQuarter, customStartDate, customEndDate]);

    // Handle filter mode change
    const handleFilterModeChange = (mode: DateFilterMode) => {
        setFilterMode(mode);
    };

    // Generate year options (last 5 years to next year)
    const yearOptions = useMemo(() => {
        const years = [];
        for (let y = today.getFullYear() + 1; y >= today.getFullYear() - 5; y--) {
            years.push(y);
        }
        return years;
    }, []);

    // Month names in Vietnamese
    const monthNames = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
        'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];

    // Default tab logic based on role
    const defaultTab = useMemo(() => {
        if (user?.team === 'Lễ Tân') return 'inventory';
        if (user?.team === 'Photo' || user?.team === 'Hậu kỳ') return 'printing';
        return 'contracts';
    }, [user?.team]);

    const [activeTab, setActiveTab] = useState<ReportTab>(defaultTab as ReportTab);

    const dateRange = useMemo(() => ({
        start: new Date(startDate + 'T00:00:00'),
        end: new Date(endDate + 'T23:59:59')
    }), [startDate, endDate]);

    const data = useReportData(dateRange.start, dateRange.end, user);

    if (!data) return <div>Đang tải dữ liệu...</div>;

    const formatCurrency = (val: number) => {
        return val.toLocaleString('vi-VN');
    };

    // Filter Visible Tabs based on Team/Role
    const tabs: { id: ReportTab; label: string }[] = useMemo(() => {
        const allTabs: { id: ReportTab; label: string }[] = [
            { id: 'contracts', label: 'Hợp Đồng' },
            { id: 'work', label: 'Làm Việc' },
            { id: 'printing', label: 'In Ấn' },
            { id: 'investment', label: 'Đầu Tư' },
            { id: 'inventory', label: 'Kho' },
            { id: 'financial', label: 'Tài Chính' },
        ];

        if (isDirector) return allTabs;

        // Specific rules for Team Leaders (Non-Directors)
        const team = user?.team;
        if (team === 'Sale') {
            return allTabs.filter(t => t.id === 'contracts');
        }
        if (team === 'Photo' || team === 'Hậu kỳ') {
            return allTabs.filter(t => t.id === 'work' || t.id === 'printing');
        }
        if (team === 'Makeup') {
            return allTabs.filter(t => t.id === 'work');
        }
        if (team === 'Lễ Tân') {
            return allTabs.filter(t => t.id === 'work' || t.id === 'inventory');
        }

        return [];
    }, [isDirector, user?.team]);

    // Ensure active tab is valid
    if (!tabs.find(t => t.id === activeTab) && tabs.length > 0) {
        setActiveTab(tabs[0].id);
    }

    const renderContractsTab = () => (
        <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Hợp đồng đã ký" value={data.contracts.totalSigned.toString()} />
                <StatCard title="Tỉ lệ hủy" value={`${data.contracts.cancellationRate.toFixed(1)}%`} color="bg-red-50 dark:bg-red-900/20" />
                <StatCard
                    title="Hợp đồng còn nợ"
                    value={data.contracts.debtCount.toString()}
                    subValue={isDirector ? `Tổng nợ: ${formatCurrency(data.contracts.totalDebtAmount)}` : undefined}
                    color="bg-yellow-50 dark:bg-yellow-900/20"
                />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-app-card p-6 rounded-lg shadow-md border border-app">
                    <h3 className="text-lg font-semibold mb-4 text-app-primary">Phân loại Hợp đồng</h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={200}>
                            <BarChart data={data.contracts.byCategory} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                <XAxis type="number" />
                                <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                                <Tooltip />
                                <Bar dataKey="value" fill="#8884d8" name="Số lượng" radius={[0, 4, 4, 0]}>
                                    {data.contracts.byCategory.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
                <div className="bg-app-card p-6 rounded-lg shadow-md border border-app">
                    <h3 className="text-lg font-semibold mb-4 text-app-primary">Nguồn Khách hàng</h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={200}>
                            <PieChart>
                                <Pie data={data.contracts.bySource} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                                    {data.contracts.bySource.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Package Statistics Section */}
            {data.contracts.packageStats && (
                <div className="bg-app-card p-6 rounded-lg shadow-md border border-app">
                    <h3 className="text-lg font-semibold mb-4 text-app-primary flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
                        </svg>
                        Thống kê Gói dịch vụ
                    </h3>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Top Packages by Usage (Count) */}
                        <div>
                            <h4 className="text-sm font-semibold text-gray-600 dark:text-gray-400 mb-3">
                                Top gói theo số lượng sử dụng
                            </h4>
                            {data.contracts.packageStats.topByUsage.length > 0 ? (
                                <div className="space-y-2">
                                    {data.contracts.packageStats.topByUsage.slice(0, 5).map((pkg, index) => (
                                        <div key={pkg.name} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded-md">
                                            <div className="flex items-center gap-2">
                                                <span className="w-6 h-6 flex items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs font-bold">
                                                    {index + 1}
                                                </span>
                                                <div>
                                                    <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{pkg.name}</span>
                                                    <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">({pkg.category})</span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className="text-sm font-bold text-blue-600 dark:text-blue-400">{pkg.count} HĐ</span>
                                                {isDirector && (
                                                    <span className="text-xs text-gray-500">{formatCurrency(pkg.revenue)}</span>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm text-gray-500 italic">Không có dữ liệu</p>
                            )}
                        </div>

                        {/* Revenue Bar Chart (Directors Only) */}
                        {isDirector && data.contracts.packageStats.topByRevenue.length > 0 && (
                            <div>
                                <h4 className="text-sm font-semibold text-gray-600 dark:text-gray-400 mb-3">
                                    Doanh thu theo gói dịch vụ
                                </h4>
                                <div className="h-48">
                                    <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={200}>
                                        <BarChart
                                            data={data.contracts.packageStats.topByRevenue.slice(0, 5).map(p => ({ name: p.name, value: p.revenue }))}
                                            layout="vertical"
                                        >
                                            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                            <XAxis type="number" tickFormatter={(v) => `${(v / 1000000).toFixed(0)}tr`} />
                                            <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 10 }} />
                                            <Tooltip formatter={(v: number) => formatCurrency(v)} />
                                            <Bar dataKey="value" fill="#10b981" name="Doanh thu" radius={[0, 4, 4, 0]}>
                                                {data.contracts.packageStats.topByRevenue.slice(0, 5).map((_, index) => (
                                                    <Cell key={`cell-rev-${index}`} fill={COLORS[index % COLORS.length]} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );

    const renderWorkTab = () => {
        // Show relevant cards based on team
        const showPhotoStats = isDirector || user?.team === 'Photo';
        const showMakeupStats = isDirector || user?.team === 'Makeup';
        const showReceptionStats = isDirector || user?.team === 'Lễ Tân';
        const showEventStats = isDirector || user?.team === 'Photo' || user?.team === 'Makeup' || user?.team === 'Lễ Tân';

        return (
            <div className="space-y-6 animate-fade-in">
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
                    {showPhotoStats && <StatCard title="Lịch chụp Studio" value={data.work.studioShootsCount.toString()} color="bg-blue-50 dark:bg-blue-900/20" />}
                    {showMakeupStats && <StatCard title="Lịch Makeup" value={data.work.makeupSchedulesCount.toString()} color="bg-pink-50 dark:bg-pink-900/20" />}
                    {showEventStats && <StatCard title="Ngày Ăn hỏi" value={data.work.engagementDaysCount.toString()} />}
                    {showEventStats && <StatCard title="Ngày Cưới" value={data.work.weddingDaysCount.toString()} />}
                    {showReceptionStats && <StatCard title="Lịch Lấy đồ" value={data.work.pickupSchedulesCount.toString()} color="bg-orange-50 dark:bg-orange-900/20" />}
                </div>
                <div className="bg-app-card p-6 rounded-lg shadow-md border border-app">
                    <h3 className="text-lg font-semibold mb-4 text-app-primary">Ngày nghỉ nhân viên (Theo nhóm)</h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={200}>
                            <BarChart data={data.work.staffLeaveData}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip />
                                <Bar dataKey="value" fill="#FF8042" name="Số ngày nghỉ" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        );
    };

    const renderPrintingTab = () => (
        <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <StatCard title="Tổng sản phẩm in" value={data.printing.totalItems.toString()} />
            </div>
            <div className="bg-app-card p-6 rounded-lg shadow-md border border-app">
                <h3 className="text-lg font-semibold mb-4 text-app-primary">Thống kê theo Tên Sản Phẩm Hình Ảnh (Top 10)</h3>
                <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={200}>
                        <BarChart data={data.printing.charts.byProductName} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                            <XAxis type="number" />
                            <YAxis dataKey="name" type="category" width={250} tick={{ fontSize: 11 }} />
                            <Tooltip />
                            <Bar dataKey="value" fill="#0088FE" name="Số lượng" radius={[0, 4, 4, 0]}>
                                {data.printing.charts.byProductName.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-app-card p-6 rounded-lg shadow-md border border-app">
                    <h3 className="text-lg font-semibold mb-4 text-app-primary">Theo Loại Sản phẩm</h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={200}>
                            <PieChart>
                                <Pie data={data.printing.charts.byType} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                                    {data.printing.charts.byType.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );

    // Only Directors can see Investment
    const renderInvestmentTab = () => (
        <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <StatCard title="Tổng tiền Đầu tư" value={`${data.investment.totalInvestment.toLocaleString('vi-VN')} đ`} color="bg-purple-50 dark:bg-purple-900/20" />
            </div>
            <div className="bg-app-card p-6 rounded-lg shadow-md border border-app">
                <h3 className="text-lg font-semibold mb-4 text-app-primary">Phân bổ Đầu tư</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={200}>
                            <PieChart>
                                <Pie data={data.investment.breakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={120} label={({ name, percent }) => `${(percent * 100).toFixed(1)}%`}>
                                    {data.investment.breakdown.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                </Pie>
                                <Tooltip formatter={(value) => `${Number(value).toLocaleString('vi-VN')} đ`} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <div>
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-app text-left"><th className="py-2">Hạng mục</th><th className="py-2 text-right">Số tiền</th></tr>
                            </thead>
                            <tbody>
                                {data.investment.breakdown.map((item, i) => (
                                    <tr key={i} className="border-b border-app/50">
                                        <td className="py-2 flex items-center gap-2">
                                            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></span>
                                            {item.name}
                                        </td>
                                        <td className="py-2 text-right font-mono">{item.value.toLocaleString('vi-VN')} đ</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );

    // Inventory sub-tab state
    const INVENTORY_CATEGORIES = ['Tổng quan', 'Trang phục', 'Thiết bị', 'Phụ kiện', 'Đạo cụ', 'Vật tư'] as const;
    type InventorySubTab = typeof INVENTORY_CATEGORIES[number];
    const [inventorySubTab, setInventorySubTab] = React.useState<InventorySubTab>('Tổng quan');

    // Type for purchase details
    type PurchaseDetail = {
        id: string;
        name: string;
        orderDate: string;
        receiptDate: string | null;
        unitPrice: number;
        quantity: number;
        totalPrice: number;
        supplier: string;
        subCategory?: string;
        poId: string;
    };

    const renderInventoryTab = () => {
        // Overview tab content
        const renderOverview = () => (
            <>
                {/* Summary Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <StatCard title="Tổng số lượng thực tế" value={data.inventory.totalItems.toString()} subValue="Tổng mọi sản phẩm trong kho" />
                    <StatCard title="Tổng mã sản phẩm (SKU)" value={data.inventory.totalSKUs.toString()} subValue="Số lượng mặt hàng riêng biệt" color="bg-indigo-50 dark:bg-indigo-900/20" />
                    <StatCard title="Sản phẩm đang thuê" value={data.inventory.statusData.find(d => d.name === 'Đang thuê')?.value.toString() || '0'} color="bg-blue-50 dark:bg-blue-900/20" />
                    {isDirector && (
                        <StatCard
                            title="Tổng tài sản Thiết bị"
                            value={formatCurrency(data.inventory.totalAssetValue)}
                            subValue="Giá trị đầu tư thiết bị/đạo cụ"
                            color="bg-purple-50 dark:bg-purple-900/20"
                        />
                    )}
                </div>

                {/* Category Investment Summary */}
                {isDirector && (
                    <div className="bg-app-card p-6 rounded-lg shadow-md border border-app">
                        <h3 className="text-lg font-semibold mb-4 text-app-primary">Tổng đầu tư theo Nhóm</h3>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                            {Object.entries(data.inventory.categoryTotals || {}).map(([cat, total]) => (
                                <div key={cat} className="bg-app-bg p-4 rounded-lg text-center">
                                    <div className="text-xs text-app-secondary mb-1">{cat}</div>
                                    <div className="text-lg font-bold text-app-primary">{formatCurrency(total as number)}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-app-card p-6 rounded-lg shadow-md border border-app">
                        <h3 className="text-lg font-semibold mb-4 text-app-primary">Tình trạng Tồn kho</h3>
                        <div className="h-80">
                            <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={200}>
                                <PieChart>
                                    <Pie data={data.inventory.statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                                        {data.inventory.statusData.map((entry, index) => {
                                            let color = '#8884d8';
                                            if (entry.name === 'Sẵn sàng') color = '#00C49F';
                                            if (entry.name === 'Đang thuê') color = '#0088FE';
                                            if (entry.name === 'Bảo trì') color = '#FFBB28';
                                            if (entry.name === 'Loại bỏ') color = '#FF8042';
                                            if (entry.name === 'Chờ lấy') color = '#AF19FF';
                                            return <Cell key={`cell-${index}`} fill={color} />;
                                        })}
                                    </Pie>
                                    <Tooltip />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                    <div className="bg-app-card p-6 rounded-lg shadow-md border border-app">
                        <h3 className="text-lg font-semibold mb-4 text-app-primary">Phân bổ theo Nhóm hàng</h3>
                        <div className="h-80">
                            <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={200}>
                                <BarChart data={data.inventory.categoryData} layout="vertical">
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                    <XAxis type="number" />
                                    <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                                    <Tooltip />
                                    <Bar dataKey="value" name="Số lượng" radius={[0, 4, 4, 0]}>
                                        {data.inventory.categoryData.map((_, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>

                {/* Grouped Inventory List */}
                <div className="bg-app-card p-6 rounded-lg shadow-md border border-app">
                    <h3 className="text-lg font-semibold mb-4 text-app-primary">Chi tiết Tồn kho theo Nhóm</h3>
                    <div className="space-y-4 max-h-[500px] overflow-y-auto">
                        {Object.entries(data.inventory.groupedList).map(([category, items]) => {
                            const itemsList = items as Array<{ id: string; name: string; category: string; subCategory: string; totalQty: number; sizeBreakdown: string }>;
                            return (
                                <div key={category} className="border border-app rounded-lg overflow-hidden">
                                    <div className="bg-gradient-to-r from-[var(--color-accent-500)]/10 to-transparent px-4 py-3 flex items-center justify-between">
                                        <h4 className="font-semibold text-app-primary flex items-center gap-2">
                                            <span className="w-3 h-3 rounded-full bg-[var(--color-accent-500)]"></span>
                                            {category}
                                        </h4>
                                        <span className="text-sm text-app-secondary bg-app-bg px-2 py-1 rounded-md">
                                            {itemsList.length} loại • {itemsList.reduce((sum, i) => sum + i.totalQty, 0)} sp
                                        </span>
                                    </div>
                                    <div className="max-h-[200px] overflow-y-auto">
                                        <table className="w-full text-sm text-left text-app-secondary">
                                            <thead className="text-xs uppercase bg-app-bg/50 sticky top-0 z-10">
                                                <tr>
                                                    <th className="px-4 py-2">Sản phẩm</th>
                                                    <th className="px-4 py-2 text-center">SL</th>
                                                    <th className="px-4 py-2">Chi tiết Size</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-app/50">
                                                {itemsList.map((item) => (
                                                    <tr key={item.id} className="hover:bg-app-hover">
                                                        <td className="px-4 py-2 font-medium text-app-primary">{item.name}</td>
                                                        <td className="px-4 py-2 text-center font-bold">{item.totalQty}</td>
                                                        <td className="px-4 py-2 text-xs">{item.sizeBreakdown}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </>
        );

        // Category detail tab content
        const renderCategoryDetail = (category: string) => {
            const purchases = (data.inventory.purchasesByCategory?.[category] || []) as PurchaseDetail[];
            const total = (data.inventory.categoryTotals?.[category] || 0) as number;

            return (
                <>
                    {/* Category Summary */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <StatCard
                            title={`Tổng đầu tư ${category}`}
                            value={formatCurrency(total)}
                            color="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20"
                        />
                        <StatCard
                            title="Số lần mua"
                            value={purchases.length.toString()}
                            subValue="Tổng số lần nhập hàng"
                            color="bg-green-50 dark:bg-green-900/20"
                        />
                        <StatCard
                            title="Đơn giá trung bình"
                            value={formatCurrency(purchases.length > 0 ? total / purchases.reduce((s, p) => s + p.quantity, 0) : 0)}
                            subValue="Giá trung bình mỗi sản phẩm"
                            color="bg-orange-50 dark:bg-orange-900/20"
                        />
                    </div>

                    {/* Purchase History Table */}
                    <div className="bg-app-card p-6 rounded-lg shadow-md border border-app">
                        <h3 className="text-lg font-semibold mb-4 text-app-primary">Lịch sử Mua hàng - {category}</h3>
                        {purchases.length > 0 ? (
                            <div className="max-h-[500px] overflow-y-auto">
                                <table className="w-full text-sm text-left text-app-secondary">
                                    <thead className="text-xs uppercase bg-app-bg/50 sticky top-0 z-10">
                                        <tr>
                                            <th className="px-4 py-3">Sản phẩm</th>
                                            <th className="px-4 py-3">Phân loại</th>
                                            <th className="px-4 py-3">NCC</th>
                                            <th className="px-4 py-3 text-center">Ngày đặt</th>
                                            <th className="px-4 py-3 text-center">Ngày nhận</th>
                                            <th className="px-4 py-3 text-center">SL</th>
                                            <th className="px-4 py-3 text-right">Đơn giá</th>
                                            <th className="px-4 py-3 text-right">Thành tiền</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-app/50">
                                        {purchases.map((item, idx) => (
                                            <tr key={`${item.poId}-${item.id}-${idx}`} className="hover:bg-app-hover">
                                                <td className="px-4 py-2">
                                                    <span className="font-medium text-app-primary">{item.name}</span>
                                                </td>
                                                <td className="px-4 py-2 text-xs">{item.subCategory || '-'}</td>
                                                <td className="px-4 py-2 text-xs">{item.supplier}</td>
                                                <td className="px-4 py-2 text-center text-xs">
                                                    {new Date(item.orderDate).toLocaleDateString('vi-VN')}
                                                </td>
                                                <td className="px-4 py-2 text-center text-xs">
                                                    {item.receiptDate ? new Date(item.receiptDate).toLocaleDateString('vi-VN') :
                                                        <span className="text-yellow-600">Chưa nhận</span>}
                                                </td>
                                                <td className="px-4 py-2 text-center font-bold">{item.quantity}</td>
                                                <td className="px-4 py-2 text-right font-mono text-xs">{formatCurrency(item.unitPrice)}</td>
                                                <td className="px-4 py-2 text-right font-mono font-bold text-app-primary">{formatCurrency(item.totalPrice)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot className="bg-app-bg/70 font-semibold">
                                        <tr>
                                            <td colSpan={5} className="px-4 py-3 text-right">TỔNG CỘNG:</td>
                                            <td className="px-4 py-3 text-center">{purchases.reduce((s, p) => s + p.quantity, 0)}</td>
                                            <td className="px-4 py-3"></td>
                                            <td className="px-4 py-3 text-right font-mono text-[var(--color-accent-500)]">{formatCurrency(total)}</td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        ) : (
                            <div className="text-center py-12 text-app-secondary">
                                Chưa có lịch sử mua hàng cho nhóm {category}
                            </div>
                        )}
                    </div>
                </>
            );
        };

        return (
            <div className="space-y-6 animate-fade-in">
                {/* Sub-tabs */}
                <div className="flex flex-wrap gap-2 bg-app-card p-2 rounded-lg border border-app">
                    {INVENTORY_CATEGORIES.map((cat) => (
                        <button
                            key={cat}
                            onClick={() => setInventorySubTab(cat)}
                            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${inventorySubTab === cat
                                ? 'bg-[var(--color-accent-500)] text-white shadow-md'
                                : 'bg-app-bg hover:bg-app-hover text-app-secondary'
                                }`}
                        >
                            {cat}
                            {cat !== 'Tổng quan' && data.inventory.categoryTotals?.[cat] > 0 && (
                                <span className="ml-2 text-xs opacity-75">
                                    ({formatCurrency(data.inventory.categoryTotals[cat])})
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                {/* Content based on sub-tab */}
                {inventorySubTab === 'Tổng quan' ? renderOverview() : renderCategoryDetail(inventorySubTab)}
            </div>
        );
    };

    // Only Directors can see Financial
    const renderFinancialTab = () => (
        <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Doanh thu Thực tế" value={formatCurrency(data.financial.actualRevenue)} color="bg-green-50 dark:bg-green-900/20" />
                <StatCard title="Doanh thu Dự kiến" value={formatCurrency(data.financial.expectedRevenue)} color="bg-blue-50 dark:bg-blue-900/20" />
                <StatCard title="Tổng Chi phí" value={formatCurrency(data.financial.totalExpenses)} color="bg-red-50 dark:bg-red-900/20" />
                <StatCard title="Chưa thanh toán" value={formatCurrency(data.contracts.totalDebtAmount)} color="bg-yellow-50 dark:bg-yellow-900/20" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard
                    title="Thu từ Bồi thường"
                    value={formatCurrency(data.financial.upsellStats?.compensation || 0)}
                    color="bg-orange-50 dark:bg-orange-900/20"
                />
            </div>

            <div className="bg-app-card p-6 rounded-lg shadow-md border border-app border-l-4 border-l-purple-500">
                <h3 className="text-lg font-bold text-app-primary mb-4">Phân tích Doanh thu Phát sinh & Upsell (Theo HĐ ký trong kỳ)</h3>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
                    <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                        <p className="text-sm text-purple-800 dark:text-purple-300 font-semibold">Tổng Giá trị Upsell</p>
                        <p className="text-3xl font-bold text-purple-600 dark:text-purple-400 mt-2">{data.financial.upsellStats.total.toLocaleString('vi-VN')} đ</p>
                        <p className="text-xs text-app-secondary mt-2">Chiếm {data.financial.expectedRevenue > 0 ? ((data.financial.upsellStats.total / data.financial.expectedRevenue) * 100).toFixed(1) : 0}% tổng doanh thu dự kiến</p>
                    </div>
                    <div className="lg:col-span-2">
                        <table className="w-full text-sm">
                            <tbody>
                                <tr className="border-b border-app/50">
                                    <td className="py-2 text-app-secondary">Nâng cấp / In thêm Ảnh</td>
                                    <td className="py-2 text-right font-mono text-app-primary">{data.financial.upsellStats.printUpgrades.toLocaleString('vi-VN')} đ</td>
                                </tr>
                                <tr className="border-b border-app/50">
                                    <td className="py-2 text-app-secondary">Chỉnh sửa ảnh thêm</td>
                                    <td className="py-2 text-right font-mono text-app-primary">{data.financial.upsellStats.extraEditing.toLocaleString('vi-VN')} đ</td>
                                </tr>
                                <tr className="border-b border-app/50">
                                    <td className="py-2 text-app-secondary">Thuê thêm Trang phục</td>
                                    <td className="py-2 text-right font-mono text-app-primary">{data.financial.upsellStats.extraRentals.toLocaleString('vi-VN')} đ</td>
                                </tr>
                                <tr className="border-b border-app/50">
                                    <td className="py-2 text-app-secondary font-medium">Dịch vụ Makeup phát sinh</td>
                                    <td className="py-2 text-right font-mono text-app-primary">{data.financial.upsellStats.extraMakeup.toLocaleString('vi-VN')} đ</td>
                                </tr>
                                <tr className="border-b border-app/50">
                                    <td className="py-2 text-app-secondary font-medium">Dịch vụ Chụp ảnh phát sinh</td>
                                    <td className="py-2 text-right font-mono text-app-primary">{data.financial.upsellStats.extraPhotography.toLocaleString('vi-VN')} đ</td>
                                </tr>
                                <tr className="border-b border-app/50">
                                    <td className="py-2 text-app-secondary">Bồi thường & Phạt</td>
                                    <td className="py-2 text-right font-mono text-app-primary">{data.financial.upsellStats.compensation.toLocaleString('vi-VN')} đ</td>
                                </tr>
                                <tr className="border-b border-app/50">
                                    <td className="py-2 text-app-secondary">Dịch vụ khác (Chưa phân loại)</td>
                                    <td className="py-2 text-right font-mono text-app-primary">{data.financial.upsellStats.extraServices.toLocaleString('vi-VN')} đ</td>
                                </tr>
                                <tr>
                                    <td className="py-2 text-app-secondary">Điều chỉnh giá khác</td>
                                    <td className="py-2 text-right font-mono text-app-primary">{data.financial.upsellStats.otherAdjustments.toLocaleString('vi-VN')} đ</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-app-card p-6 rounded-lg shadow-md border border-app">
                    <h3 className="text-lg font-semibold mb-4 text-app-primary">Doanh thu theo Gói</h3>
                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={200}>
                            <PieChart>
                                <Pie data={data.financial.revenueByPackageData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ percent }) => `${(percent * 100).toFixed(0)}%`}>
                                    {data.financial.revenueByPackageData.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                </Pie>
                                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
                <div className="bg-app-card p-6 rounded-lg shadow-md border border-app">
                    <h3 className="text-lg font-semibold mb-4 text-app-primary">Phân bổ Chi phí</h3>
                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={200}>
                            <PieChart>
                                <Pie data={data.financial.expenseBreakdownData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                                    {data.financial.expenseBreakdownData.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[(index + 4) % COLORS.length]} />)}
                                </Pie>
                                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <div className="space-y-6 h-full flex flex-col">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 p-4 bg-app-card rounded-lg shadow border border-app">
                <h2 className="text-2xl font-bold text-app-primary">Báo Cáo Thống Kê</h2>
                <div className="flex flex-wrap items-center gap-3">
                    {/* Filter Mode Buttons */}
                    <div className="flex gap-1 bg-app-bg p-1 rounded-lg border border-app">
                        {[
                            { id: 'all', label: 'Tất cả' },
                            { id: 'month', label: 'Tháng' },
                            { id: 'quarter', label: 'Quý' },
                            { id: 'year', label: 'Năm' },
                            { id: 'custom', label: 'Tùy chọn' }
                        ].map(mode => (
                            <button
                                key={mode.id}
                                onClick={() => handleFilterModeChange(mode.id as DateFilterMode)}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${filterMode === mode.id
                                    ? 'bg-[var(--color-accent-600)] text-white shadow-sm'
                                    : 'text-app-secondary hover:bg-app-hover'
                                    }`}
                            >
                                {mode.label}
                            </button>
                        ))}
                    </div>

                    {/* Filter Controls based on Mode */}
                    <div className="flex items-center gap-2 bg-app-bg p-1.5 rounded-md border border-app">
                        {/* Year selector - visible for month, quarter, year modes */}
                        {filterMode !== 'custom' && filterMode !== 'all' && (
                            <select
                                value={selectedYear}
                                onChange={e => setSelectedYear(Number(e.target.value))}
                                className="bg-transparent border-none text-sm font-medium focus:ring-0 cursor-pointer"
                            >
                                {yearOptions.map(y => (
                                    <option key={y} value={y}>{y}</option>
                                ))}
                            </select>
                        )}

                        {/* Month selector */}
                        {filterMode === 'month' && (
                            <select
                                value={selectedMonth}
                                onChange={e => setSelectedMonth(Number(e.target.value))}
                                className="bg-transparent border-none text-sm font-medium focus:ring-0 cursor-pointer"
                            >
                                {monthNames.map((name, index) => (
                                    <option key={index} value={index}>{name}</option>
                                ))}
                            </select>
                        )}

                        {/* Quarter selector */}
                        {filterMode === 'quarter' && (
                            <select
                                value={selectedQuarter}
                                onChange={e => setSelectedQuarter(Number(e.target.value))}
                                className="bg-transparent border-none text-sm font-medium focus:ring-0 cursor-pointer"
                            >
                                <option value={1}>Quý 1 (T1-T3)</option>
                                <option value={2}>Quý 2 (T4-T6)</option>
                                <option value={3}>Quý 3 (T7-T9)</option>
                                <option value={4}>Quý 4 (T10-T12)</option>
                            </select>
                        )}

                        {/* Custom date range */}
                        {filterMode === 'custom' && (
                            <>
                                <span className="text-sm font-medium px-1 text-app-secondary">Từ:</span>
                                <input
                                    type="date"
                                    value={customStartDate}
                                    onChange={e => setCustomStartDate(e.target.value)}
                                    className="bg-transparent border-none text-sm focus:ring-0"
                                />
                                <span className="text-sm font-medium px-1 text-app-secondary">Đến:</span>
                                <input
                                    type="date"
                                    value={customEndDate}
                                    onChange={e => setCustomEndDate(e.target.value)}
                                    className="bg-transparent border-none text-sm focus:ring-0"
                                />
                            </>
                        )}
                    </div>

                    {/* Date Range Display */}
                    <div className="text-xs text-app-secondary bg-blue-50 dark:bg-blue-900/20 px-3 py-1.5 rounded-md">
                        📅 {new Date(startDate).toLocaleDateString('vi-VN')} - {new Date(endDate).toLocaleDateString('vi-VN')}
                    </div>
                </div>
            </div>

            <div className="bg-app-card rounded-lg shadow-md border border-app flex-grow flex flex-col min-h-0">
                <div className="border-b border-app">
                    <nav className="-mb-px flex space-x-6 px-6 overflow-x-auto" aria-label="Tabs">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors
                                    ${activeTab === tab.id
                                        ? 'border-[var(--color-accent-500)] text-[var(--color-accent-600)] dark:text-[var(--color-accent-400)]'
                                        : 'border-transparent text-app-secondary hover:text-app-primary hover:border-gray-300 dark:hover:border-gray-500'
                                    }
                                `}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </nav>
                </div>

                <div className="p-6 overflow-y-auto">
                    {activeTab === 'contracts' && renderContractsTab()}
                    {activeTab === 'work' && renderWorkTab()}
                    {activeTab === 'printing' && renderPrintingTab()}
                    {activeTab === 'investment' && isDirector && renderInvestmentTab()}
                    {activeTab === 'inventory' && renderInventoryTab()}
                    {activeTab === 'financial' && isDirector && renderFinancialTab()}
                </div>
            </div>
        </div>
    );
};

export default Reports;
