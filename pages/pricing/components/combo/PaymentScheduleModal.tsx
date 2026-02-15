
import React, { useState, useEffect } from 'react';
import { useSettings } from '../../../../contexts/AppContext';
import { ComboCategory, PaymentScheduleStep } from '../../../../types';
import { formatCurrency, parseCurrency, readMoney } from '../../../../utils/moneyUtils';

// Safest: Inline SVG.

const BanknotesIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.75A.75.75 0 0 1 3 4.5h.75m0 0h.75A.75.75 0 0 1 5.25 6v.75m0 0H3.75m0 0A.75.75 0 0 1 3 7.5v.75m0 0v.75A.75.75 0 0 1 3.75 9h.75m0 0h.75A.75.75 0 0 1 6 8.25v-.75m0 0V6.75A.75.75 0 0 1 5.25 6h-.75m-1.5-1.5A.75.75 0 0 1 3 3.75V3m0 0v.75A.75.75 0 0 1 2.25 3h-.75m0 0h.75A.75.75 0 0 1 3 2.25V3.75m0 0V3m0 0A.75.75 0 0 1 3.75 3h.75m0 0h.75a.75.75 0 0 1 1.75.75v.75m0 0V15m0 0A.75.75 0 013.75 15h.75m0 0h.75a.75.75 0 0 1.75.75v.75m0 0V15m0 0A.75.75 0 015.25 15h-.75M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
);

const PlusIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
);

const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.036-2.134H8.716C7.58 2.25 6.67 3.204 6.67 4.384v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
    </svg>
);

interface PaymentScheduleModalProps {
    isOpen: boolean;
    onClose: () => void;
    category: ComboCategory;
}

const PaymentScheduleModal: React.FC<PaymentScheduleModalProps> = ({ isOpen, onClose, category }) => {
    const { salaryRules, setSalaryRules } = useSettings();
    const [steps, setSteps] = useState<PaymentScheduleStep[]>([]);
    const [paymentNotes, setPaymentNotes] = useState<string>('');

    useEffect(() => {
        if (!salaryRules) return; // Defensive check
        if (isOpen) {
            // Load Steps
            if (salaryRules.customerPaymentSchedules && salaryRules.customerPaymentSchedules[category]) {
                setSteps(salaryRules.customerPaymentSchedules[category]);
            } else {
                // Default template if empty
                if (category === 'Cưới Studio') {
                    setSteps([
                        { step: 1, label: 'Đặt cọc', content: 'Thanh toán cọc 1.000.000 đ để chốt ngày chụp.' },
                        { step: 2, label: 'Ngày chụp', content: 'Thanh toán 100% giá trị gói chụp.' },
                        { step: 3, label: 'Trả ảnh', content: 'Thanh toán chi phí phát sinh (nếu có) khi nhận ảnh.' }
                    ]);
                } else {
                    setSteps([
                        { step: 1, label: 'Đặt cọc', content: 'Thanh toán từ 10% - 20% giá trị gói (tối thiểu 500k).' },
                        { step: 2, label: 'Ngày chụp', content: 'Thanh toán số tiền còn lại của gói.' }
                    ]);
                }
            }

            // Load Notes
            let initialNotes = salaryRules.paymentNotes?.[category] || '';
            if (!initialNotes && category === 'Cưới Studio') {
                initialNotes = `- Gói chụp trên chưa bao gồm chi phí chụp ảnh ngày ăn hỏi, ngày cưới tại nhà.
- Các hạng mục không sử dụng trong gói sẽ không được quy đổi sang tiền mặt hoặc quà tặng khác.
- Khách hàng vui lòng tự chuẩn bị các vật dụng cá nhân như: giày, nội y, kem chống nắng... (trừ khi có ghi chú khác).
- Studio giữ quyền sử dụng hình ảnh cho mục đích quảng bá thương hiệu (trừ khi có thỏa thuận bảo mật riêng).
- Thời gian trả ảnh và sản phẩm in ấn được tính từ ngày khách hàng chốt ảnh chỉnh sửa.`;
            }
            setPaymentNotes(initialNotes);
        }
    }, [isOpen, category, salaryRules]);

    const handleSave = () => {
        if (!salaryRules) return;
        const newRules = { ...salaryRules };

        // Save Steps
        if (!newRules.customerPaymentSchedules) {
            newRules.customerPaymentSchedules = {};
        }
        newRules.customerPaymentSchedules[category] = steps;

        // Save Notes
        if (!newRules.paymentNotes) {
            newRules.paymentNotes = {};
        }
        newRules.paymentNotes[category] = paymentNotes;

        setSalaryRules(newRules);
        onClose();
    };

    const handleAddStep = () => {
        setSteps(prev => [
            ...prev,
            { step: prev.length + 1, label: '', content: '' }
        ]);
    };

    const handleRemoveStep = (index: number) => {
        setSteps(prev => {
            const newSteps = prev.filter((_, i) => i !== index);
            // Re-index
            return newSteps.map((s, i) => ({ ...s, step: i + 1 }));
        });
    };

    const handleUpdateStep = (index: number, field: keyof PaymentScheduleStep, value: any) => {
        setSteps(prev => {
            const newSteps = [...prev];
            newSteps[index] = { ...newSteps[index], [field]: value };
            return newSteps;
        });
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
                <div className="fixed inset-0 transition-opacity" aria-hidden="true">
                    <div className="absolute inset-0 bg-gray-500 opacity-75" onClick={onClose}></div>
                </div>
                <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
                <div className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">

                    <div className="bg-white dark:bg-gray-800 px-4 pt-5 pb-4 sm:p-6 border-b border-gray-200 dark:border-gray-700">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg leading-6 font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                                <BanknotesIcon className="h-6 w-6 text-green-600" />
                                Quy trình Thanh toán: {category}
                            </h3>
                            <button onClick={onClose} className="text-gray-400 hover:text-gray-500 text-2xl font-bold">&times;</button>
                        </div>
                    </div>

                    <div className="p-6">
                        <div className="space-y-6">
                            {/* Payment Steps Section */}
                            <div>
                                <h4 className="font-bold text-gray-700 mb-2 flex items-center gap-2">
                                    <span className="bg-blue-100 text-blue-700 rounded-full w-6 h-6 flex items-center justify-center text-xs">1</span>
                                    Các đợt thanh toán
                                </h4>
                                <div className="space-y-4">
                                    {steps.map((step, index) => (
                                        <div key={index} className="flex gap-4 items-start bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg border border-gray-200 dark:border-gray-600 relative group">
                                            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold shrink-0 mt-1">
                                                {step.step}
                                            </div>
                                            <div className="flex-grow grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <div className="sm:col-span-2">
                                                    <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Tên Đợt (Label)</label>
                                                    <input
                                                        type="text"
                                                        className="w-full p-2 border rounded text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                                                        placeholder="Ví dụ: Đặt cọc, Ngày chụp..."
                                                        value={step.label}
                                                        onChange={e => handleUpdateStep(index, 'label', e.target.value)}
                                                    />
                                                </div>

                                                {/* Configuration Section */}
                                                <div>
                                                    <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Gắn với mốc thời gian</label>
                                                    <select
                                                        className="w-full p-2 border rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                                                        value={step.relatedDateKey || 'custom'}
                                                        onChange={e => handleUpdateStep(index, 'relatedDateKey', e.target.value)}
                                                    >
                                                        <option value="custom">Tùy chỉnh (Không gắn mốc)</option>
                                                        <option value="creationDate">Ngày ký HĐ / Đặt cọc</option>
                                                        <option value="shootDate">Ngày chụp (Shoot Date)</option>
                                                        <option value="engagementDate">Ngày Ăn hỏi (Engagement)</option>
                                                        <option value="weddingDate">Ngày Cưới (Wedding)</option>
                                                        <option value="handoverDate">Ngày trả sản phẩm</option>
                                                    </select>
                                                    <p className="text-[10px] text-gray-400 mt-1">Dùng để dự báo dòng tiền trên lịch.</p>
                                                </div>

                                                <div>
                                                    <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Giá trị thanh toán</label>
                                                    <div className="flex gap-2">
                                                        {step.paymentType !== 'remaining' && (
                                                            <input
                                                                type="text"
                                                                className="flex-grow p-2 border rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none w-24"
                                                                placeholder="0"
                                                                value={formatCurrency(step.paymentValue)}
                                                                onChange={e => {
                                                                    const val = parseCurrency(e.target.value);
                                                                    handleUpdateStep(index, 'paymentValue', val);
                                                                }}
                                                            />
                                                        )}
                                                        <select
                                                            className={`${step.paymentType === 'remaining' ? 'w-full' : 'w-24'} p-2 border rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white transition-all`}
                                                            value={step.paymentType || 'amount'}
                                                            onChange={e => {
                                                                const type = e.target.value as any;
                                                                handleUpdateStep(index, 'paymentType', type);
                                                                if (type === 'remaining') {
                                                                    handleUpdateStep(index, 'paymentValue', 0); // Reset value
                                                                }
                                                            }}
                                                        >
                                                            <option value="amount">VNĐ</option>
                                                            <option value="percent">% Gói</option>
                                                            <option value="remaining">Số tiền còn lại (gồm phát sinh)</option>
                                                        </select>
                                                    </div>
                                                    {step.paymentType === 'percent' ? (
                                                        <p className="text-[10px] text-orange-500 mt-1">* Tính theo giá gói dịch vụ (không gồm phụ phí).</p>
                                                    ) : step.paymentType === 'remaining' ? (
                                                        <p className="text-[10px] text-green-600 mt-1">* Tự động tính tổng tiền còn thiếu tại thời điểm này.</p>
                                                    ) : (
                                                        step.paymentValue ? (
                                                            <p className="text-[10px] text-blue-600 mt-1 font-medium italic">
                                                                {readMoney(step.paymentValue)}
                                                            </p>
                                                        ) : null
                                                    )}
                                                </div>

                                                <div className="sm:col-span-2">
                                                    <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Nội dung hiển thị cho khách (Content)</label>
                                                    <textarea
                                                        rows={2}
                                                        className="w-full p-2 border rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                                        placeholder="Ví dụ: Thanh toán 50% giá trị hợp đồng..."
                                                        value={step.content}
                                                        onChange={e => handleUpdateStep(index, 'content', e.target.value)}
                                                    />
                                                </div>
                                            </div>

                                            <button
                                                onClick={() => handleRemoveStep(index)}
                                                className="absolute top-2 right-2 text-gray-400 hover:text-red-500 p-1 rounded transition-colors"
                                                title="Xóa bước này"
                                            >
                                                <TrashIcon className="h-5 w-5" />
                                            </button>
                                        </div>
                                    ))}

                                    <button
                                        onClick={handleAddStep}
                                        className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 font-bold hover:bg-gray-50 hover:border-gray-400 hover:text-gray-600 transition-all flex items-center justify-center gap-2"
                                    >
                                        <PlusIcon className="h-5 w-5" /> Thêm bước thanh toán
                                    </button>
                                </div>
                            </div>

                            {/* Notes Section */}
                            <div>
                                <h4 className="font-bold text-gray-700 mb-2 flex items-center gap-2">
                                    <span className="bg-orange-100 text-orange-700 rounded-full w-6 h-6 flex items-center justify-center text-xs">2</span>
                                    Lưu ý quan trọng (Hiển thị cuối bảng giá)
                                </h4>
                                <textarea
                                    className="w-full p-4 border rounded-lg text-sm focus:ring-2 focus:ring-orange-500 outline-none bg-orange-50/30"
                                    rows={4}
                                    placeholder="Nhập các lưu ý về gói chụp, chính sách, v.v..."
                                    value={paymentNotes}
                                    onChange={e => setPaymentNotes(e.target.value)}
                                />
                                <p className="text-xs text-gray-500 mt-1">* Nội dung này sẽ hiển thị ở mục "Lưu ý" trong phần chi tiết gói chụp.</p>
                            </div>
                        </div>
                    </div>


                    <div className="bg-gray-50 dark:bg-gray-700 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                        <button
                            type="button"
                            onClick={handleSave}
                            className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none sm:ml-3 sm:w-auto sm:text-sm"
                        >
                            Lưu cấu hình
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                        >
                            Hủy
                        </button>
                    </div>
                </div>
            </div >
        </div >
    );
};

export default PaymentScheduleModal;
