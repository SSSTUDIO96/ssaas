
import React from 'react';
import { Supplier, PurchaseOrder } from '../../../types';

type HistoryType = 'purchased' | 'canceled' | 'spent' | 'pending';

interface SupplierHistoryModalProps {
    isOpen: boolean;
    onClose: () => void;
    supplier: Supplier;
    orders: PurchaseOrder[];
    type: HistoryType;
    staffMap: Map<number, string>;
}

const titles: Record<HistoryType, string> = {
    pending: 'Đơn hàng đang chờ giao',
    purchased: 'Lịch sử mua hàng',
    canceled: 'Lịch sử đơn hủy',
    spent: 'Lịch sử chi tiêu'
};

const getOrderSummary = (order: PurchaseOrder) => {
    const itemCount = order.items.length;
    const totalQty = order.items.reduce((s, i) => s + i.variants.reduce((vs, v) => vs + v.quantity, 0), 0);
    const firstName = order.items[0]?.name || 'Không có tên';
    const display = itemCount > 1 ? `${firstName} (+${itemCount - 1} món khác)` : firstName;
    const totalPrice = order.items.reduce((s, i) => s + (i.price * i.variants.reduce((vs, v) => vs + v.quantity, 0)), 0);
    return { display, totalQty, totalPrice };
};

const PendingHistory: React.FC<{ orders: PurchaseOrder[], staffMap: Map<number, string> }> = ({ orders, staffMap }) => (
    <table className="w-full text-sm text-left text-app-secondary">
        <thead className="text-xs uppercase bg-app-bg/50">
            <tr>
                <th className="px-4 py-3">Ngày Đặt</th>
                <th className="px-4 py-3">Người Đặt</th>
                <th className="px-4 py-3">Mặt Hàng</th>
                <th className="px-4 py-3 text-center">SL</th>
                <th className="px-4 py-3 text-right">Tổng tiền</th>
            </tr>
        </thead>
        <tbody className="divide-y divide-app">
            {orders.map(order => {
                const { display, totalQty, totalPrice } = getOrderSummary(order);
                return (
                    <tr key={order.id}>
                        <td className="px-4 py-2">{new Date(order.orderDate).toLocaleDateString('vi-VN')}</td>
                        <td className="px-4 py-2">{staffMap.get(order.buyerId) || 'N/A'}</td>
                        <td className="px-4 py-2 font-medium text-app-primary" title={display}>{display}</td>
                        <td className="px-4 py-2 text-center">{totalQty}</td>
                        <td className="px-4 py-2 text-right font-mono">{totalPrice.toLocaleString('vi-VN')} đ</td>
                    </tr>
                );
            })}
        </tbody>
    </table>
);

const PurchasedHistory: React.FC<{ orders: PurchaseOrder[], staffMap: Map<number, string> }> = ({ orders, staffMap }) => (
    <table className="w-full text-sm text-left text-app-secondary">
        <thead className="text-xs uppercase bg-app-bg/50">
            <tr>
                <th className="px-4 py-3">Ngày Đặt</th>
                <th className="px-4 py-3">Ngày Nhận</th>
                <th className="px-4 py-3">Người Đặt</th>
                <th className="px-4 py-3">Mặt Hàng</th>
                <th className="px-4 py-3 text-center">SL</th>
                <th className="px-4 py-3 text-right">Tổng tiền</th>
            </tr>
        </thead>
        <tbody className="divide-y divide-app">
            {orders.map(order => {
                const { display, totalQty, totalPrice } = getOrderSummary(order);
                return (
                    <tr key={order.id}>
                        <td className="px-4 py-2">{new Date(order.orderDate).toLocaleDateString('vi-VN')}</td>
                        <td className="px-4 py-2">{order.receiptDate ? new Date(order.receiptDate).toLocaleDateString('vi-VN') : 'N/A'}</td>
                        <td className="px-4 py-2">{staffMap.get(order.buyerId) || 'N/A'}</td>
                        <td className="px-4 py-2 font-medium text-app-primary">{display}</td>
                        <td className="px-4 py-2 text-center">{totalQty}</td>
                        <td className="px-4 py-2 text-right font-mono">{totalPrice.toLocaleString('vi-VN')} đ</td>
                    </tr>
                );
            })}
        </tbody>
    </table>
);

const CanceledHistory: React.FC<{ orders: PurchaseOrder[] }> = ({ orders }) => (
     <table className="w-full text-sm text-left text-app-secondary">
        <thead className="text-xs uppercase bg-app-bg/50">
            <tr>
                <th className="px-4 py-3">Ngày Đặt</th>
                <th className="px-4 py-3">Mặt Hàng</th>
                <th className="px-4 py-3">Lý do hủy</th>
            </tr>
        </thead>
        <tbody className="divide-y divide-app">
            {orders.map(order => {
                const { display } = getOrderSummary(order);
                return (
                    <tr key={order.id}>
                        <td className="px-4 py-2">{new Date(order.orderDate).toLocaleDateString('vi-VN')}</td>
                        <td className="px-4 py-2 font-medium text-app-primary">{display}</td>
                        <td className="px-4 py-2 italic">{order.cancellationReason || 'Không có lý do'}</td>
                    </tr>
                );
            })}
        </tbody>
    </table>
);

const SpentHistory: React.FC<{ orders: PurchaseOrder[] }> = ({ orders }) => {
    const grandTotalSpent = orders.reduce((sum, order) => {
         const { totalPrice } = getOrderSummary(order);
         return sum + totalPrice;
    }, 0);

    return (
        <table className="w-full text-sm text-left text-app-secondary">
            <thead className="text-xs uppercase bg-app-bg/50">
                <tr>
                    <th className="px-4 py-3">Ngày Đặt</th>
                    <th className="px-4 py-3">Ngày Nhận</th>
                    <th className="px-4 py-3">Mặt Hàng</th>
                    <th className="px-4 py-3 text-center">SL</th>
                    <th className="px-4 py-3 text-right">Tổng tiền</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-app">
                {orders.map(order => {
                    const { display, totalQty, totalPrice } = getOrderSummary(order);
                    return (
                        <tr key={order.id}>
                            <td className="px-4 py-2">{new Date(order.orderDate).toLocaleDateString('vi-VN')}</td>
                            <td className="px-4 py-2">{order.receiptDate ? new Date(order.receiptDate).toLocaleDateString('vi-VN') : 'N/A'}</td>
                            <td className="px-4 py-2 font-medium text-app-primary">{display}</td>
                            <td className="px-4 py-2 text-center">{totalQty}</td>
                            <td className="px-4 py-2 text-right font-mono font-semibold text-green-600">{totalPrice.toLocaleString('vi-VN')} đ</td>
                        </tr>
                    );
                })}
            </tbody>
             <tfoot className="border-t-2 border-app bg-app-bg/50">
                <tr>
                    <td colSpan={4} className="px-4 py-3 text-right font-bold text-app-primary">TỔNG CỘNG</td>
                    <td className="px-4 py-3 text-right font-bold font-mono text-lg text-green-600">{grandTotalSpent.toLocaleString('vi-VN')} đ</td>
                </tr>
            </tfoot>
        </table>
    );
};

const SupplierHistoryModal: React.FC<SupplierHistoryModalProps> = ({ isOpen, onClose, supplier, orders, type, staffMap }) => {
    if (!isOpen) return null;

    const relevantOrders = orders.filter(o => o.supplierId === supplier.id && (
        (type === 'pending' && o.status === 'Chờ giao') ||
        (type === 'purchased' && o.status === 'Đã nhận') ||
        (type === 'canceled' && o.status === 'Đã hủy') ||
        (type === 'spent' && o.status === 'Đã nhận')
    ));

    const renderContent = () => {
        switch (type) {
            case 'pending': return <PendingHistory orders={relevantOrders} staffMap={staffMap} />;
            case 'purchased': return <PurchasedHistory orders={relevantOrders} staffMap={staffMap} />;
            case 'canceled': return <CanceledHistory orders={relevantOrders} />;
            case 'spent': return <SpentHistory orders={relevantOrders} />;
            default: return null;
        }
    }

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-4xl m-4" onClick={e => e.stopPropagation()}>
                <div className="p-4 sm:p-6 border-b border-app">
                    <h3 className="text-xl font-bold text-app-primary">{titles[type]}</h3>
                    <p className="text-sm text-app-secondary">Nhà cung cấp: <span className="font-semibold">{supplier.name}</span></p>
                </div>
                <div className="p-2 sm:p-4 max-h-[60vh] overflow-y-auto">
                    {relevantOrders.length > 0 ? renderContent() : <p className="text-center text-app-secondary p-8">Không có dữ liệu.</p>}
                </div>
                 <div className="flex justify-end items-center p-4 bg-app-bg/50 border-t border-app">
                    <button type="button" onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 text-gray-800 dark:text-gray-100 transition-colors">
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SupplierHistoryModal;
