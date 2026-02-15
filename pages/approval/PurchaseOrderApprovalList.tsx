
import React, { useState, useMemo } from 'react';
import { PurchaseOrder } from '../../types';
import { useInventory, usePersonnel } from '../../contexts/AppContext';
import PurchaseOrderDetailView from './components/PurchaseOrderDetailView';

const PurchaseOrderApprovalList: React.FC = () => {
    const { purchaseOrders, suppliers, approvePurchaseOrder, rejectPurchaseOrder } = useInventory();
    const { staffList } = usePersonnel();
    const [selectedOrder, setSelectedOrder] = useState<PurchaseOrder | null>(null);

    const supplierMap = useMemo(() => new Map(suppliers.map(s => [s.id, s.name])), [suppliers]);
    
    const staffMap = useMemo(() => new Map<number, string>(staffList.map(s => [s.id, s.name])), [staffList]);

    const pendingOrders = useMemo(() => 
        purchaseOrders.filter(o => o.status === 'Chờ phê duyệt')
                      .sort((a,b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime())
    , [purchaseOrders]);

    if (staffList.length === 0 || suppliers.length === 0) {
        return <div className="text-center p-8 text-app-secondary">Đang tải dữ liệu...</div>;
    }

    if (selectedOrder) {
        return (
            <PurchaseOrderDetailView
                order={selectedOrder}
                onBack={() => setSelectedOrder(null)}
                onApprove={approvePurchaseOrder}
                onReject={rejectPurchaseOrder}
                supplierName={supplierMap.get(selectedOrder.supplierId) || 'Không rõ'}
                staffList={staffList}
            />
        );
    }
    
    if (pendingOrders.length === 0) {
        return <p className="text-center text-app-secondary p-8">Không có đơn đặt hàng nào đang chờ phê duyệt.</p>;
    }

    return (
        <div className="overflow-x-auto border border-app rounded-lg">
            <table className="w-full text-sm text-left text-app-secondary">
                <thead className="text-xs uppercase bg-app-bg/50">
                    <tr>
                        <th className="px-4 py-3">Ngày đặt</th>
                        <th className="px-4 py-3">Người đặt</th>
                        <th className="px-4 py-3">Nhà cung cấp</th>
                        <th className="px-4 py-3">Mặt hàng</th>
                        <th className="px-4 py-3 text-right">Tổng tiền</th>
                        <th className="px-4 py-3 text-center">Thao tác</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-app">
                    {pendingOrders.map(order => {
                        const totalQuantity = order.items.reduce((sum, item) => sum + item.variants.reduce((vSum, v) => vSum + v.quantity, 0), 0);
                        const totalPrice = order.items.reduce((sum, item) => {
                             const itemQty = item.variants.reduce((vSum, v) => vSum + v.quantity, 0);
                             return sum + (item.price * itemQty);
                        }, 0);
                        
                        const itemsDisplay = order.items.length === 1 
                            ? order.items[0].name 
                            : `${order.items[0].name} (+${order.items.length - 1} món)`;

                        return (
                            <tr key={order.id} className="hover:bg-app-hover">
                                <td className="px-4 py-3">{new Date(order.orderDate).toLocaleDateString('vi-VN')}</td>
                                <td className="px-4 py-3 font-medium text-app-primary">{staffMap.get(order.buyerId) || 'N/A'}</td>
                                <td className="px-4 py-3">{supplierMap.get(order.supplierId) || 'N/A'}</td>
                                <td className="px-4 py-3">
                                    <span className="font-medium">{totalQuantity}</span> x {itemsDisplay}
                                </td>
                                <td className="px-4 py-3 text-right font-mono">{totalPrice.toLocaleString('vi-VN')} đ</td>
                                <td className="px-4 py-3 text-center">
                                    <button 
                                        onClick={() => setSelectedOrder(order)}
                                        className="bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white text-xs font-bold py-1 px-3 rounded-md shadow-sm transition-colors"
                                    >
                                        Xem & Phê duyệt
                                    </button>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

export default PurchaseOrderApprovalList;
