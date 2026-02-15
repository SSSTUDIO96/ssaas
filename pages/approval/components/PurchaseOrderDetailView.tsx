
import React, { useState, useMemo } from 'react';
import { PurchaseOrder, Staff } from '../../../types';

interface PurchaseOrderDetailViewProps {
    order: PurchaseOrder;
    supplierName: string;
    onBack: () => void;
    onApprove: (orderId: string, approverId: number) => void;
    onReject: (orderId: string, approverId: number, reason: string) => void;
    staffList: Staff[];
}

const PurchaseOrderDetailView: React.FC<PurchaseOrderDetailViewProps> = ({ order, supplierName, onBack, onApprove, onReject, staffList }) => {
    const [rejectionReason, setRejectionReason] = useState('');
    const [isRejecting, setIsRejecting] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    const approver = useMemo(() => staffList.find(s => s.title === 'Giám Đốc'), [staffList]);
    const buyerName = useMemo(() => {
        const buyer = staffList.find(s => s.id === order.buyerId);
        return buyer?.name || 'Không rõ';
    }, [staffList, order.buyerId]);

    const totalQuantity = order.items.reduce((sum, item) => sum + item.variants.reduce((vSum, v) => vSum + v.quantity, 0), 0);
    const totalPrice = order.items.reduce((sum, item) => sum + (item.price * item.variants.reduce((vSum, v) => vSum + v.quantity, 0)), 0);
    const remaining = totalPrice - order.deposit;

    const handleApprove = () => {
        if (!approver) {
            alert("Không tìm thấy thông tin người phê duyệt (Giám đốc). Vui lòng kiểm tra lại danh sách nhân sự.");
            return;
        }
        if (window.confirm('Bạn có chắc chắn muốn phê duyệt đơn đặt hàng này không?')) {
            setIsProcessing(true);
            onApprove(order.id, approver.id);
            onBack();
        }
    };

    const handleReject = () => {
        if (!approver) {
            alert("Không tìm thấy thông tin người phê duyệt (Giám đốc). Vui lòng kiểm tra lại danh sách nhân sự.");
            return;
        }
        if (!rejectionReason.trim()) {
            alert('Vui lòng nhập lý do từ chối.');
            return;
        }
        if (window.confirm('Bạn có chắc chắn muốn từ chối đơn đặt hàng này không?')) {
            setIsProcessing(true);
            onReject(order.id, approver.id, rejectionReason);
            onBack();
        }
    };

    return (
        <div className="space-y-6">
            <button onClick={onBack} className="text-sm font-medium text-app-secondary hover:text-app-primary">&larr; Quay lại danh sách</button>
            <div className="bg-app-card rounded-lg shadow-md p-6">
                <h3 className="text-xl font-bold text-app-primary mb-4">Chi tiết Đơn đặt hàng chờ phê duyệt</h3>

                <div className="space-y-4">
                    <div className="p-4 bg-white dark:bg-gray-900/50 rounded-md border border-app">
                        <h4 className="font-semibold text-app-primary mb-2">Thông tin chung</h4>
                        <p><strong>Ngày đặt:</strong> {new Date(order.orderDate).toLocaleDateString('vi-VN')}</p>
                        <p><strong>Người đặt:</strong> {buyerName}</p>
                        <p><strong>Nhà cung cấp:</strong> {supplierName}</p>
                    </div>

                    <div className="p-4 bg-white dark:bg-gray-900/50 rounded-md border border-app">
                        <h4 className="font-semibold text-app-primary mb-2">Chi tiết mặt hàng ({order.items.length})</h4>
                        <div className="space-y-4 divide-y divide-gray-200 dark:divide-gray-700">
                            {order.items.map((item, index) => (
                                <div key={index} className={index > 0 ? "pt-4" : ""}>
                                    <p><strong>Tên:</strong> {item.name}</p>
                                    <p><strong>Phân loại:</strong> {[item.category, item.subCategory, item.itemType].filter(Boolean).join(' > ')}</p>
                                    <p><strong>Mô tả:</strong> {[item.color, item.material, item.design].filter(Boolean).join(', ')}</p>
                                    <p><strong>Đơn giá:</strong> {item.price.toLocaleString('vi-VN')} đ</p>
                                    <div className="mt-2">
                                        <p><strong>Số lượng & Size:</strong></p>
                                        <ul className="list-disc list-inside pl-4">
                                            {item.variants.map((v, i) => (
                                                <li key={i}>{v.quantity} x Size {v.size || 'N/A'}</li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="p-4 bg-white dark:bg-gray-900/50 rounded-md border border-app">
                        <h4 className="font-semibold text-app-primary mb-2">Thanh toán</h4>
                        <p><strong>Tổng tiền hàng:</strong> {totalPrice.toLocaleString('vi-VN')} đ</p>
                        <p><strong>Đã cọc:</strong> {order.deposit.toLocaleString('vi-VN')} đ</p>
                        <p><strong>Còn lại:</strong> {remaining.toLocaleString('vi-VN')} đ</p>
                    </div>

                    {/* Actions */}
                    {!isRejecting ? (
                        <div className="flex justify-end gap-4 pt-4">
                            <button onClick={() => setIsRejecting(true)} className="px-6 py-2 rounded-lg text-sm font-medium bg-red-100 text-red-700 hover:bg-red-200 disabled:opacity-50" disabled={isProcessing}>Từ chối</button>
                            <button onClick={handleApprove} className="px-6 py-2 rounded-lg text-sm font-medium text-white bg-green-600 hover:bg-green-700 disabled:opacity-50" disabled={isProcessing}>
                                {isProcessing ? 'Đang xử lý...' : 'Phê duyệt'}
                            </button>
                        </div>
                    ) : (
                        <div className="pt-4 space-y-2">
                            <h4 className="font-semibold text-red-600">Lý do từ chối</h4>
                            <textarea value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} placeholder="Nhập lý do..." rows={3} className="block w-full text-sm p-2 border rounded-md" />
                            <div className="flex justify-end gap-2">
                                <button onClick={() => setIsRejecting(false)} className="px-4 py-2 text-sm rounded-md bg-gray-200" disabled={isProcessing}>Hủy</button>
                                <button onClick={handleReject} className="px-4 py-2 text-sm rounded-md bg-red-600 text-white" disabled={isProcessing}>
                                    {isProcessing ? 'Đang xử lý...' : 'Xác nhận từ chối'}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PurchaseOrderDetailView;
