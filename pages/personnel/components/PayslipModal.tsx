
import React, { useState, useMemo, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { Staff, MonthlySalaryAdjustment, LeaveRequest, SalaryRecord } from '../../../types';
import { useContracts, useSettings } from '../../../contexts/AppContext';
import Payslip from './Payslip';
import CurrencyInput from '../../../components/CurrencyInput';

interface PayslipModalProps {
    isOpen: boolean;
    onClose: () => void;
    staff: Staff;
    month: string;
    actualRecords: SalaryRecord[];
    onNavigateToProductSalary?: (staffId: string, month: string) => void;
    onNavigateToBonusPenalty?: (staffId: string, month: string, type: 'bonus' | 'penalty' | 'all') => void;
}

const adjustmentFields: { key: keyof Omit<MonthlySalaryAdjustment, 'staffId' | 'month' | 'giamTru' | 'giamTruReason'>, label: string }[] = [
    { key: 'lamThem', label: 'Làm thêm' },
    { key: 'support', label: 'Support' },
    { key: 'thueDo', label: 'Thuê đồ' },
    { key: 'sale', label: 'Sale' },
    { key: 'luongTrachNhiem', label: 'Lương trách nhiệm' },
    { key: 'thuongNhanVienXuatSac', label: 'Thưởng nhân viên xuất sắc' },
    { key: 'thuongDoanhSo', label: 'Thưởng doanh số' },
    { key: 'thuongKPI', label: 'Thưởng KPI' },
    { key: 'thuongThamNien', label: 'Thưởng thâm niên' },
    { key: 'troCapKhac', label: 'Trợ cấp khác' },
];

const PayslipModal: React.FC<PayslipModalProps> = ({ isOpen, onClose, staff, month, actualRecords, onNavigateToProductSalary, onNavigateToBonusPenalty }) => {
    const { studioInfo } = useSettings();
    const { leaveRequests, monthlyAdjustments, saveMonthlyAdjustment } = useContracts();
    
    const initialAdjustments = useMemo(() => {
        return monthlyAdjustments.find(adj => adj.staffId === staff.id && adj.month === month) || {
            staffId: staff.id, month, lamThem: 0, support: 0, thueDo: 0, sale: 0,
            luongTrachNhiem: 0, thuongNhanVienXuatSac: 0, thuongDoanhSo: 0, thuongKPI: 0,
            thuongThamNien: 0, troCapKhac: 0, giamTru: 0, giamTruReason: ''
        };
    }, [monthlyAdjustments, staff.id, month]);

    const [localAdjustments, setLocalAdjustments] = useState<Omit<MonthlySalaryAdjustment, 'staffId' | 'month'>>(initialAdjustments);
    const [isPrinting, setIsPrinting] = useState(false);
    const payslipRef = useRef<HTMLDivElement>(null);
    const printRoot = document.getElementById('print-root');

    useEffect(() => {
        setLocalAdjustments(initialAdjustments);
    }, [initialAdjustments]);

    useEffect(() => {
        if (isPrinting) {
            const timer = setTimeout(() => {
                window.print();
                setIsPrinting(false);
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [isPrinting]);

    const payrollDataForStaff = useMemo(() => {
        const [year, monthNum] = month.split('-').map(Number);
        const monthStart = new Date(year, monthNum - 1, 1);
        const monthEnd = new Date(year, monthNum, 0);

        const productSalary = actualRecords
            .filter((r: SalaryRecord) => {
                const recordDate = new Date(r.date);
                return r.staffId === staff.id && recordDate.getFullYear() === year && recordDate.getMonth() + 1 === monthNum;
            })
            .reduce((sum: number, r: SalaryRecord) => sum + r.amount, 0);

        const offDates: Date[] = [];
        leaveRequests
            .filter(req => req.staffId === staff.id && req.status === 'Đã duyệt')
            .forEach(req => {
                const reqStart = new Date(req.startDate);
                const reqEnd = new Date(req.endDate);
                for (let d = new Date(reqStart); d <= reqEnd; d.setDate(d.getDate() + 1)) {
                    if (d >= monthStart && d <= monthEnd) {
                        offDates.push(new Date(d));
                    }
                }
            });
            
        const daysOffDatesString = offDates.length > 0 ? `(${offDates.map(d => d.getDate()).join(', ')})` : '';

        return {
            baseSalary: staff.salary.base,
            allowance: staff.salary.allowance, // Correctly passing allowance
            productSalary,
            daysOffInfo: {
                count: offDates.length,
                dates: daysOffDatesString,
            }
        };
    }, [month, staff, actualRecords, leaveRequests]);


    if (!isOpen) return null;

    const handleSave = () => {
        saveMonthlyAdjustment(staff.id, month, localAdjustments);
        alert('Đã lưu thay đổi!');
    };
    
    const handlePrint = () => {
        setIsPrinting(true);
    };
    
    const handleDownload = async () => {
        if (payslipRef.current && (window as any).html2canvas) {
            const canvas = await (window as any).html2canvas(payslipRef.current, { scale: 3, useCORS: true });
            const link = document.createElement('a');
            link.download = `phieu-luong-${staff.name.replace(/ /g, '_')}-${month}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
        }
    };

    const handleAdjustmentChange = (field: keyof typeof localAdjustments, value: string | number) => {
        setLocalAdjustments(prev => ({ ...prev, [field]: value }));
    };
    
    const labelClass = "block text-xs font-medium text-app-secondary mb-1";
    
    return (
        <>
            {/* Use createPortal instead of render for React 18 compatibility */}
            {isPrinting && printRoot && ReactDOM.createPortal(
                <Payslip ref={payslipRef} studioInfo={studioInfo} staff={staff} payrollData={payrollDataForStaff} month={month} adjustments={localAdjustments} />,
                printRoot
            )}
            <div className="fixed inset-0 bg-black bg-opacity-70 z-[80] flex justify-center items-center p-4" onClick={onClose}>
                <div className="bg-app-bg rounded-lg shadow-xl w-full max-w-7xl h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                    <div className="p-4 border-b border-app flex justify-between items-center flex-shrink-0">
                        <div>
                            <h3 className="text-xl font-bold text-app-primary">Phiếu lương chi tiết: {staff.name}</h3>
                            <p className="text-sm text-app-secondary">Tháng {month.split('-')[1]}/{month.split('-')[0]}</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <button onClick={handleSave} className="px-4 py-2 rounded-md text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700">Lưu thay đổi</button>
                            <button onClick={handlePrint} className="px-4 py-2 rounded-md text-sm font-semibold bg-gray-600 text-white hover:bg-gray-700">In Phiếu lương</button>
                            <button onClick={handleDownload} className="px-4 py-2 rounded-md text-sm font-semibold bg-green-600 text-white hover:bg-green-700">Tải về ảnh</button>
                            <button onClick={onClose} className="text-app-secondary hover:text-app-primary text-2xl">&times;</button>
                        </div>
                    </div>
                    <div className="flex-grow flex min-h-0">
                        {/* Left: Form */}
                        <div className="w-1/3 p-4 border-r border-app overflow-y-auto">
                            <div className="space-y-4">
                                <h4 className="font-bold text-app-primary">Điều chỉnh Lương & Thưởng</h4>
                                {adjustmentFields.map(({ key, label }) => (
                                    <div key={key}>
                                        <label className={labelClass}>{label}</label>
                                        <CurrencyInput value={String((localAdjustments as any)[key] || 0)} onChange={val => handleAdjustmentChange(key, Number(val))} />
                                    </div>
                                ))}
                                <div className="pt-4 border-t border-app">
                                    <h4 className="font-bold text-red-500">Giảm trừ</h4>
                                    <div>
                                        <label className={labelClass}>Số tiền giảm trừ</label>
                                        <CurrencyInput value={String(localAdjustments.giamTru || 0)} onChange={val => handleAdjustmentChange('giamTru', Number(val))} />
                                    </div>
                                    <div>
                                        <label className={labelClass}>Lý do</label>
                                        <input type="text" value={localAdjustments.giamTruReason || ''} onChange={e => handleAdjustmentChange('giamTruReason', e.target.value)} className="block w-full text-sm p-2 border rounded-md bg-app-card border-app" />
                                    </div>
                                </div>
                            </div>
                        </div>
                        {/* Right: Preview */}
                        <div className="w-2/3 p-4 overflow-auto flex justify-center items-start bg-gray-400">
                            <div className="shadow-2xl">
                            <Payslip 
                                ref={isPrinting ? undefined : payslipRef} 
                                studioInfo={studioInfo} 
                                staff={staff} 
                                payrollData={payrollDataForStaff} 
                                month={month} 
                                adjustments={localAdjustments}
                                onProductSalaryClick={onNavigateToProductSalary ? () => onNavigateToProductSalary(String(staff.id), month) : undefined}
                            />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default PayslipModal;
