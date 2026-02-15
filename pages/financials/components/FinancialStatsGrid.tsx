
import React from 'react';
import { UsersIcon, CreditCardIcon, BanknotesIcon, ArrowDownTrayIcon, ArrowUpIcon } from '../../contracts/components/shared/Icons';
import { DashboardModalType } from '../hooks/useFinancialDashboard';

// Custom Dual Card for Revenue/Expense
const DualStatCard: React.FC<{
    label: string;
    leftLabel: string;
    leftValue: number;
    rightLabel: string;
    rightValue: number;
    icon: React.ReactElement<{ className?: string }>;
    headerColorClass: string;
    leftColorClass: string;
    rightColorClass: string;
    onClick?: () => void;
}> = ({ label, leftLabel, leftValue, rightLabel, rightValue, icon, headerColorClass, leftColorClass, rightColorClass, onClick }) => (
    <div
        className={`bg-app-card rounded-lg shadow-md border-l-4 ${headerColorClass.replace('text-', 'border-')} overflow-hidden cursor-pointer hover:shadow-lg transition-all`}
        onClick={onClick}
    >
        <div className={`p-4 border-b border-gray-100 dark:border-gray-700 ${headerColorClass.replace('text-', 'bg-').replace('800', '50').replace('300', '900/10')} flex justify-between items-center`}>
            <h4 className={`font-bold ${headerColorClass} text-sm uppercase`}>{label}</h4>
            {React.cloneElement(icon, { className: `h-5 w-5 ${headerColorClass.replace('800', '600').replace('300', '400')}` })}
        </div>
        <div className="flex divide-x divide-gray-100 dark:divide-gray-700">
            <div className="flex-1 p-3 text-center">
                <p className="text-xs text-gray-500 mb-1">{leftLabel}</p>
                <p className={`text-lg font-bold ${leftColorClass}`}>{(leftValue / 1000000).toFixed(1)} tr</p>
            </div>
            <div className="flex-1 p-3 text-center bg-gray-50 dark:bg-gray-800/50">
                <p className="text-xs text-gray-500 mb-1">{rightLabel}</p>
                <p className={`text-lg font-bold ${rightColorClass}`}>{(rightValue / 1000000).toFixed(1)} tr</p>
            </div>
        </div>
    </div>
);

// Standard Card
const StatCard: React.FC<{
    title: string;
    value: string;
    subValue?: string | React.ReactNode;
    icon: React.ReactElement<{ className?: string }>;
    colorClass: string; // Tailwind text color class e.g. text-red-600
    onClick?: () => void;
}> = ({ title, value, subValue, icon, colorClass, onClick }) => (
    <div
        className={`bg-app-card p-5 rounded-lg shadow-md flex items-start justify-between border-l-4 ${colorClass.replace('text-', 'border-')} ${onClick ? 'cursor-pointer hover:shadow-lg transition-all' : ''}`}
        onClick={onClick}
    >
        <div>
            <p className="text-xs font-bold text-gray-500 uppercase mb-1">{title}</p>
            <p className={`text-2xl font-bold ${colorClass}`}>{value}</p>
            {subValue && <div className="text-xs text-gray-400 mt-1">{subValue}</div>}
        </div>
        <div className={`p-2 rounded-full bg-opacity-10 ${colorClass.replace('text-', 'bg-')}`}>
            {React.cloneElement(icon, { className: `h-6 w-6 ${colorClass}` })}
        </div>
    </div>
);

interface FinancialStatsGridProps {
    kpis: any;
    monthLabel: string;
    onOpenModal: (type: DashboardModalType) => void;
    onBalanceClick?: () => void; // New Prop
}

const FinancialStatsGrid: React.FC<FinancialStatsGridProps> = ({ kpis, monthLabel, onOpenModal, onBalanceClick }) => {
    const formatValue = (val: number) => `${(val / 1000000).toFixed(1)} tr`;

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

            {/* 1. TỔNG THU (Actual vs Estimated) */}
            <DualStatCard
                label={`Tổng Thu ${monthLabel}`}
                leftLabel="Thực tế"
                leftValue={kpis.actualRevenueThisMonth}
                rightLabel="Dự kiến"
                rightValue={kpis.estimatedRevenueThisMonth}
                icon={<ArrowDownTrayIcon />}
                headerColorClass="text-green-800 dark:text-green-300"
                leftColorClass="text-green-600"
                rightColorClass="text-blue-500"
                onClick={() => onOpenModal('revenue')}
            />
            {/* Cash/Transfer mini breakdown */}
            {(kpis.revenueCash > 0 || kpis.revenueTransfer > 0) && (
                <div className="col-span-1 md:col-span-2 lg:col-span-4 -mt-4 flex gap-4 text-xs font-medium px-1">
                    <span className="flex items-center gap-1">
                        <span className="inline-block w-2 h-2 rounded-full bg-yellow-500"></span>
                        💵 Tiền mặt: <strong className="text-yellow-600">{formatValue(kpis.revenueCash)}</strong>
                    </span>
                    <span className="flex items-center gap-1">
                        <span className="inline-block w-2 h-2 rounded-full bg-blue-500"></span>
                        🏦 Chuyển khoản: <strong className="text-blue-600">{formatValue(kpis.revenueTransfer)}</strong>
                    </span>
                </div>
            )}

            {/* 2. TỔNG CHI (Paid vs Incurred) */}
            <DualStatCard
                label={`Tổng Chi ${monthLabel}`}
                leftLabel="Thực chi (Paid)"
                leftValue={kpis.totalCostsThisMonth}
                rightLabel="Phát sinh (Incurred)"
                rightValue={kpis.totalIncurredCostsThisMonth}
                icon={<ArrowUpIcon />}
                headerColorClass="text-red-800 dark:text-red-300"
                leftColorClass="text-red-600"
                rightColorClass="text-orange-500"
                onClick={() => onOpenModal('cost_breakdown')}
            />

            {/* 3. LỢI NHUẬN THỰC TẾ (Actual Profit) */}
            <StatCard
                title={`Lợi nhuận Thực tế`}
                value={formatValue(kpis.actualProfitThisMonth)}
                subValue="Thu thực tế - Chi thực tế"
                icon={<BanknotesIcon />}
                colorClass={kpis.actualProfitThisMonth >= 0 ? "text-blue-600" : "text-orange-600"}
                onClick={() => onOpenModal('cash_flow')}
            />

            {/* 4. SỐ DƯ (Balance) - Clickable to edit Opening Balance */}
            <StatCard
                title={`Số dư Cuối kỳ`}
                value={formatValue(kpis.closingBalance)}
                subValue={
                    <div className="space-y-0.5">
                        <span className="flex items-center gap-1 cursor-pointer hover:text-blue-600">
                            Đầu kỳ: <strong>{formatValue(kpis.openingBalance)}</strong> (Sửa)
                        </span>
                        <div className="flex gap-3 text-[10px]">
                            <span>💵 TM: <strong className="text-yellow-600">{formatValue(kpis.closingCash || 0)}</strong></span>
                            <span>🏦 CK: <strong className="text-blue-600">{formatValue(kpis.closingTransfer || 0)}</strong></span>
                        </div>
                    </div>
                }
                icon={<CreditCardIcon />}
                colorClass="text-purple-600"
                onClick={onBalanceClick} // New Handler
            />

        </div>
    );
};

export default FinancialStatsGrid;
