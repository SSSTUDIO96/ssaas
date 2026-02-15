
import React from 'react';
import { Staff, MonthlySalaryAdjustment, StudioInfo } from '../../../types';

interface PayrollDataForStaff {
    baseSalary: number;
    allowance: number; // Added allowance field
    productSalary: number;
    daysOffInfo: { count: number; dates: string };
}

interface PayslipProps {
    studioInfo: StudioInfo;
    staff: Staff;
    payrollData: PayrollDataForStaff;
    month: string;
    adjustments: Partial<MonthlySalaryAdjustment>;
    onProductSalaryClick?: () => void; // New prop for click handler
}

const Payslip = React.forwardRef<HTMLDivElement, PayslipProps>(({ studioInfo, staff, payrollData, month, adjustments, onProductSalaryClick }, ref) => {
    const {
        lamThem = 0, support = 0, thueDo = 0, sale = 0, luongTrachNhiem = 0,
        thuongNhanVienXuatSac = 0, thuongDoanhSo = 0, thuongKPI = 0, thuongThamNien = 0,
        troCapKhac = 0, giamTru = 0, giamTruReason = ''
    } = adjustments;

    const [year, monthNum] = month.split('-');

    const rows = [
        { label: 'Lương cứng', value: payrollData.baseSalary },
        { label: 'Phụ cấp (Ăn trưa/Xăng xe/Trách nhiệm)', value: payrollData.allowance }, // Added Allowance Row
        { label: 'Lương Sản phẩm', value: payrollData.productSalary, onClick: onProductSalaryClick },
        { label: 'Làm thêm', value: lamThem },
        { label: 'Support', value: support },
        { label: 'Thuê đồ', value: thueDo },
        { label: 'Sale', value: sale },
        { label: 'Lương trách nhiệm (Thưởng)', value: luongTrachNhiem },
        { label: 'Thưởng nhân viên xuất sắc', value: thuongNhanVienXuatSac },
        { label: 'Thưởng doanh số', value: thuongDoanhSo },
        { label: 'Thưởng KPI', value: thuongKPI },
        { label: 'Thưởng thâm niên', value: thuongThamNien },
        { label: 'Trợ cấp khác', value: troCapKhac },
    ];

    const totalIncome = rows.reduce((sum, row) => sum + row.value, 0);
    const finalSalary = totalIncome - giamTru;

    return (
        <div ref={ref} className="bg-white text-black p-8 font-['Times_New_Roman']" style={{ width: '210mm', minHeight: '297mm', color: 'black' }}>
            <div className="text-center">
                <h1 className="font-bold text-lg uppercase">{studioInfo.name}</h1>
                <p className="text-xs">{studioInfo.address}</p>
                <p className="text-xs">{studioInfo.phone}</p>
            </div>
            <div className="text-center my-4">
                <h2 className="font-bold text-xl uppercase">Bảng tính lương nhân viên</h2>
                <p className="font-bold text-sm">(tháng {monthNum}/{year})</p>
            </div>
            <div className="text-sm space-y-1 mb-4">
                <p><strong>Họ và tên:</strong> {staff.name}</p>
                <p><strong>Thời gian bắt đầu làm việc:</strong> {staff.startDate ? new Date(staff.startDate).toLocaleDateString('vi-VN', { month: '2-digit', year: 'numeric'}) : 'N/A'}</p>
                <p><strong>Công việc:</strong> {staff.title} {staff.team}</p>
                <p><strong>Tài khoản nhận lương:</strong> {staff.bankAccount ? `${staff.bankAccount.bankName} - ${staff.bankAccount.accountNumber}` : 'Chưa cập nhật'}</p>
                <p><strong>Số ngày nghỉ trong tháng:</strong> {payrollData.daysOffInfo.count} ngày {payrollData.daysOffInfo.dates}</p>
            </div>
            <table className="w-full border-collapse border border-black text-sm">
                <thead>
                    <tr>
                        <th className="border border-black p-2 font-bold text-center uppercase" colSpan={2}>CHI TIẾT THU NHẬP</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map(row => (
                        <tr key={row.label}>
                            <td className="border border-black p-2">{row.label}</td>
                            <td className="border border-black p-2 text-right">
                                {row.onClick && row.value > 0 ? (
                                    <span 
                                        onClick={row.onClick} 
                                        className="cursor-pointer text-blue-800 underline print:text-black print:no-underline font-bold"
                                        title="Xem chi tiết"
                                    >
                                        {row.value.toLocaleString('vi-VN')}
                                    </span>
                                ) : (
                                    row.value.toLocaleString('vi-VN')
                                )}
                            </td>
                        </tr>
                    ))}
                    
                    {giamTru > 0 && (
                        <tr>
                            <td className="border border-black p-2 text-red-600">Giảm trừ ({giamTruReason || 'Khác'})</td>
                            <td className="border border-black p-2 text-right text-red-600">- {giamTru.toLocaleString('vi-VN')}</td>
                        </tr>
                    )}

                    <tr className="font-bold bg-gray-100">
                        <td className="border border-black p-2 text-lg">THỰC NHẬN</td>
                        <td className="border border-black p-2 text-right text-lg">
                           {finalSalary.toLocaleString('vi-VN')} VND
                        </td>
                    </tr>
                </tbody>
            </table>
             <div className="mt-8 flex justify-between text-center text-sm">
                <div style={{ width: '40%' }}>
                    <p className="font-bold">Người lập phiếu</p>
                    <p className="italic mt-16">(Ký, họ tên)</p>
                </div>
                <div style={{ width: '40%' }}>
                    <p className="font-bold">Người nhận</p>
                    <p className="italic mt-16">{staff.name}</p>
                </div>
            </div>
        </div>
    );
});

export default Payslip;
