
import React, { useMemo, useState } from 'react';
import ReactDOM from 'react-dom';
import { PurchaseOrder, Supplier, Staff, InventoryItem } from '../../../types';
import { XMarkIcon, UserGroupIcon, CalendarDaysIcon, CurrencyDollarIcon, PhotoIcon, CheckBadgeIcon, ClockIcon, CameraIcon, LinkIcon } from '../../contracts/components/shared/Icons';
import { useAuth } from '../../../contexts/AuthContext';
import { useContracts } from '../../../contexts/AppContext';
import ImageDetailLightbox from '../../../components/ImageDetailLightbox'; // IMPORT LIGHTBOX
import { calculatePOValue } from '../../../utils/financialUtils'; // Import helper

interface PurchaseOrderDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    order: PurchaseOrder;
    supplier?: Supplier;
    buyerName: string;
    inventoryItems: InventoryItem[];
}

const PurchaseOrderDetailModal: React.FC<PurchaseOrderDetailModalProps> = ({ isOpen, onClose, order, supplier, buyerName, inventoryItems }) => {
    const { user, checkPermission } = useAuth();
    const { expenses } = useContracts();

    // State for Lightbox
    const [lightboxImage, setLightboxImage] = useState<string | null>(null);
    const [lightboxTitle, setLightboxTitle] = useState<string>('');

    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);
    const isRestricted = user?.team === 'Lễ Tân' && !isDirector;

    const relatedExpenses = useMemo(() => {
        return expenses.filter(e => e.sourceId === order.id && e.sourceType === 'PurchaseOrder');
    }, [expenses, order.id]);

    const paymentProofs = useMemo(() => {
        const proofs: { id: string, url: string, note: string, amount: number, date: string }[] = [];
        // Filter expenses for this PO
        const expensesForPO = expenses.filter(e => e.sourceId === order.id && e.sourceType === 'PurchaseOrder');

        expensesForPO.forEach(e => {
            if (e.payments && Array.isArray(e.payments)) {
                e.payments.forEach(p => {
                    if (p.proofImageUrl) {
                        // Avoid duplicates with Deposit Proof
                        if (order.depositProofUrl && p.proofImageUrl === order.depositProofUrl) {
                            return;
                        }

                        // Avoid duplicates within the list itself
                        if (proofs.some(existing => existing.url === p.proofImageUrl)) {
                            return;
                        }

                        proofs.push({
                            id: p.id,
                            url: p.proofImageUrl,
                            note: p.notes || e.description,
                            amount: p.amount,
                            date: p.date
                        });
                    }
                });
            }
        });
        return proofs;
    }, [expenses, order.id, order.depositProofUrl]);

    if (!isOpen) return null;

    // Calculations - Use Shared Utility
    const { totalQuantity, goodsPrice } = useMemo(() => calculatePOValue(order), [order]);
    const shippingCost = order.shippingCost || 0;
    const totalPrice = goodsPrice + shippingCost;

    const totalPaid = order.deposit + (order.finalPayment || 0);
    const debt = Math.max(0, totalPrice - totalPaid);

    const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

    const renderStatusBadge = () => {
        let color = 'bg-gray-100 text-gray-600';
        if (order.status === 'Đã nhận') color = 'bg-green-100 text-green-700 border-green-200';
        else if (order.status === 'Chờ giao') color = 'bg-yellow-100 text-yellow-800 border-yellow-200';
        else if (order.status === 'Đã hủy') color = 'bg-red-100 text-red-700 border-red-200';
        return <span className={`px-3 py-1 rounded-full text-xs font-bold border ${color} uppercase tracking-wide`}>{order.status}</span>;
    };

    // Handler for opening lightbox
    const openLightbox = (url: string, title: string) => {
        setLightboxImage(url);
        setLightboxTitle(title);
    };

    return ReactDOM.createPortal(
        <div className="fixed inset-0 bg-black/60 z-[110] flex justify-center items-center p-4 backdrop-blur-sm">
            {/* LIGHTBOX COMPONENT */}
            {lightboxImage && (
                <ImageDetailLightbox
                    isOpen={!!lightboxImage}
                    onClose={() => setLightboxImage(null)}
                    imageUrl={lightboxImage}
                    title={lightboxTitle}
                    subtitle={`Đơn hàng: ${order.id}`}
                    details={[]}
                />
            )}

            <div className="bg-app-bg w-full max-w-4xl h-[90vh] rounded-xl shadow-2xl flex flex-col overflow-hidden animate-fade-in-up" onClick={e => e.stopPropagation()}>
                {/* HEADER */}
                <div className="p-5 border-b border-app bg-white dark:bg-gray-800 flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-4">
                        <div className="h-10 w-10 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center">
                            <span className="font-bold text-xs">PO</span>
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-app-primary flex items-center gap-3">
                                Đơn hàng: {order.id}
                                {renderStatusBadge()}
                            </h3>
                            <p className="text-xs text-app-secondary mt-1">Ngày tạo: {formatDate(order.orderDate)}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full text-gray-500 transition-colors">
                        <XMarkIcon className="h-6 w-6" />
                    </button>
                </div>

                {/* BODY */}
                <div className="flex-grow overflow-y-auto p-6 space-y-6">
                    {/* ... (Previous Sections: Info, Time, Item List - No Changes) ... */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-white dark:bg-gray-800 p-5 rounded-xl border border-app shadow-sm">
                            <h4 className="text-xs font-bold text-gray-400 uppercase mb-4 tracking-wider">THÔNG TIN CHUNG</h4>
                            <div className="space-y-4">
                                <div className="flex items-start gap-3">
                                    <div className="mt-0.5"><UserGroupIcon className="h-5 w-5 text-blue-500" /></div>
                                    <div><p className="text-xs text-gray-500">Nhà cung cấp</p><p className="font-bold text-app-primary">{supplier?.name || '---'}</p><p className="text-sm text-app-secondary font-mono">{supplier?.phone}</p></div>
                                </div>
                                <div className="border-t border-dashed border-gray-200 dark:border-gray-700 my-2"></div>
                                <div className="flex items-start gap-3">
                                    <div className="mt-0.5"><CheckBadgeIcon className="h-5 w-5 text-green-500" /></div>
                                    <div><p className="text-xs text-gray-500">Người đặt hàng</p><p className="font-bold text-app-primary">{buyerName}</p><p className="text-xs text-app-secondary">Nhân viên</p></div>
                                </div>

                                {/* NEW: PLATFORM DETAILS */}
                                {(order.platformOrderCode || order.productLink) && (
                                    <>
                                        <div className="border-t border-dashed border-gray-200 dark:border-gray-700 my-2"></div>
                                        <div className="bg-orange-50 dark:bg-orange-900/20 p-2 rounded border border-orange-100 dark:border-orange-800">
                                            <p className="text-[10px] font-bold text-orange-600 uppercase mb-1">Thông tin Sàn TMĐT</p>
                                            {order.platformOrderCode && (
                                                <p className="text-sm text-gray-800 dark:text-gray-200 mb-1">Mã đơn: <span className="font-mono font-bold">{order.platformOrderCode}</span></p>
                                            )}
                                            {order.productLink && (
                                                <a href={order.productLink} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                                                    <LinkIcon className="h-3 w-3" /> Mở Link Sản phẩm
                                                </a>
                                            )}
                                        </div>
                                    </>
                                )}

                            </div>
                        </div>

                        <div className="bg-white dark:bg-gray-800 p-5 rounded-xl border border-app shadow-sm">
                            <h4 className="text-xs font-bold text-gray-400 uppercase mb-4 tracking-wider">THỜI GIAN</h4>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-3 bg-blue-50 dark:bg-blue-900/10 rounded-lg border border-blue-100 dark:border-blue-800/30"><div className="flex items-center gap-2 mb-1"><CalendarDaysIcon className="h-4 w-4 text-blue-600" /><span className="text-xs font-bold text-blue-700 dark:text-blue-300">Ngày đặt</span></div><p className="text-lg font-bold text-app-primary">{formatDate(order.orderDate)}</p></div>
                                <div className={`p-3 rounded-lg border ${order.receiptDate ? 'bg-green-50 dark:bg-green-900/10 border-green-100 dark:border-green-800/30' : 'bg-gray-50 border-gray-100'}`}><div className="flex items-center gap-2 mb-1"><ClockIcon className={`h-4 w-4 ${order.receiptDate ? 'text-green-600' : 'text-gray-400'}`} /><span className={`text-xs font-bold ${order.receiptDate ? 'text-green-700 dark:text-green-300' : 'text-gray-500'}`}>Ngày nhận</span></div><p className={`text-lg font-bold ${order.receiptDate ? 'text-app-primary' : 'text-gray-400 italic'}`}>{order.receiptDate ? formatDate(order.receiptDate) : 'Chưa nhận'}</p></div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 rounded-xl border border-app shadow-sm overflow-hidden">
                        <div className="p-4 border-b border-app bg-gray-50 dark:bg-gray-900/50">
                            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">CHI TIẾT MẶT HÀNG ({order.items.length})</h4>
                        </div>
                        <div className="p-0 overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-100 dark:bg-gray-700 text-xs font-bold text-gray-500 uppercase">
                                    <tr>
                                        <th className="py-2 px-4">Tên hàng</th>
                                        <th className="py-2 px-4">Phân loại</th>
                                        <th className="py-2 px-4 text-right">Đơn giá</th>
                                        <th className="py-2 px-4 text-center">Số lượng</th>
                                        <th className="py-2 px-4 text-right">Thành tiền</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-app">
                                    {order.items.map((item, idx) => {
                                        const hasGender = item.variants.some(v => (v as any).gender);
                                        const totalVarQty = item.variants.reduce((s, v) => s + v.quantity, 0);
                                        const qty = hasGender ? totalVarQty / 2 : totalVarQty;

                                        const subTotal = item.price * qty;

                                        let sizeDetails = '';
                                        if (hasGender) {
                                            const males = item.variants.filter(v => (v as any).gender === 'male');
                                            const females = item.variants.filter(v => (v as any).gender === 'female');
                                            sizeDetails = `Size Nam: ${males.map(v => `${v.quantity}x${v.size}`).join(', ')} | Size Nữ: ${females.map(v => `${v.quantity}x${v.size}`).join(', ')}`;
                                        } else {
                                            sizeDetails = item.variants.map(v => `${v.quantity}x ${v.size || 'FS'}`).join(', ');
                                        }

                                        return (
                                            <tr key={idx} className="hover:bg-app-hover">
                                                <td className="py-3 px-4 font-medium text-app-primary">{item.name}</td>
                                                <td className="py-3 px-4 text-xs text-app-secondary">{item.category}</td>
                                                <td className="py-3 px-4 text-right font-mono">{!isRestricted ? item.price.toLocaleString('vi-VN') : '***'} đ</td>
                                                <td className="py-3 px-4 text-center">
                                                    <span className="bg-gray-100 px-2 py-0.5 rounded font-bold">{qty}{hasGender ? ' (Cặp)' : ''}</span>
                                                    <div className="text-[10px] text-gray-400 mt-1">{sizeDetails}</div>
                                                </td>
                                                <td className="py-3 px-4 text-right font-bold text-blue-600">{!isRestricted ? subTotal.toLocaleString('vi-VN') : '***'} đ</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                                {!isRestricted && (
                                    <tfoot className="bg-gray-50 dark:bg-gray-900 border-t border-app font-bold">
                                        <tr>
                                            <td colSpan={3} className="py-3 px-4 text-right">TỔNG TIỀN HÀNG</td>
                                            <td className="py-3 px-4 text-center">{totalQuantity}</td>
                                            <td className="py-3 px-4 text-right text-lg text-blue-700">{goodsPrice.toLocaleString('vi-VN')} đ</td>
                                        </tr>
                                    </tfoot>
                                )}
                            </table>
                        </div>
                    </div>

                    {/* SECTION 3: FINANCIALS */}
                    {!isRestricted && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="bg-white dark:bg-gray-800 rounded-xl border border-app shadow-sm p-5">
                                <h4 className="text-xs font-bold text-gray-400 uppercase mb-4 tracking-wider">TỔNG QUAN TÀI CHÍNH</h4>
                                <div className="space-y-3">
                                    <div className="flex justify-between items-center p-3 rounded-lg bg-gray-50 dark:bg-gray-900/30 border border-gray-100 dark:border-gray-700">
                                        <span className="text-sm font-semibold text-gray-600 dark:text-gray-300">Tổng giá trị đơn (Gồm Ship)</span>
                                        <div className="text-right">
                                            <span className="font-bold text-lg font-mono text-app-primary">{totalPrice.toLocaleString('vi-VN')} đ</span>
                                            {shippingCost > 0 && <p className="text-[10px] text-gray-400 italic">(Đã gồm ship {shippingCost.toLocaleString()}đ)</p>}
                                        </div>
                                    </div>

                                    <div className="flex flex-col p-3 rounded-lg bg-green-50 dark:bg-green-900/10 border border-green-100 dark:border-green-800">
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm font-semibold text-green-700 dark:text-green-300">Đã thanh toán</span>
                                            <span className="font-bold text-lg font-mono text-green-600">{totalPaid.toLocaleString('vi-VN')} đ</span>
                                        </div>
                                        {order.deposit > 0 && (
                                            <div className="text-right text-xs text-green-600 italic mt-1 border-t border-green-200 pt-1">
                                                (Đã bao gồm Cọc: <strong>{order.deposit.toLocaleString()} đ</strong>)
                                            </div>
                                        )}
                                    </div>

                                    <div className={`flex justify-between items-center p-3 rounded-lg border ${debt > 0 ? 'bg-red-50 dark:bg-red-900/10 border-red-100 dark:border-red-800' : 'bg-gray-50 border-gray-200'}`}>
                                        <span className={`text-sm font-semibold ${debt > 0 ? 'text-red-700' : 'text-gray-500'}`}>Còn nợ</span>
                                        <span className={`font-bold text-lg font-mono ${debt > 0 ? 'text-red-600' : 'text-gray-400'}`}>{debt.toLocaleString('vi-VN')} đ</span>
                                    </div>
                                </div>
                            </div>

                            {/* Images & Proofs */}
                            <div className="bg-white dark:bg-gray-800 rounded-xl border border-app shadow-sm p-5">
                                <h4 className="text-xs font-bold text-gray-400 uppercase mb-4 tracking-wider">HÌNH ẢNH GIAO DỊCH</h4>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                                    {/* 1. Deposit Proof */}
                                    {order.depositProofUrl ? (
                                        <div className="group relative aspect-square bg-gray-100 rounded-lg overflow-hidden border border-app cursor-pointer" onClick={() => openLightbox(order.depositProofUrl!, `Bill Cọc (${order.deposit.toLocaleString()}đ)`)}>
                                            <img src={order.depositProofUrl} alt="Bill Cọc" className="w-full h-full object-cover" />
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                <span className="text-white text-xs font-bold flex items-center gap-1"><CurrencyDollarIcon className="h-4 w-4" /> Xem ảnh</span>
                                            </div>
                                            <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[9px] px-1 py-0.5 text-center">Bill Cọc</div>
                                        </div>
                                    ) : null}

                                    {/* 2. Additional Payment Proofs (From Expenses) */}
                                    {paymentProofs.length > 0 ? (
                                        paymentProofs.map((proof, i) => (
                                            <div key={proof.id} className="group relative aspect-square bg-gray-100 rounded-lg overflow-hidden border border-app cursor-pointer" onClick={() => openLightbox(proof.url, `Ảnh Thanh toán ${i + 1} (${proof.amount.toLocaleString()}đ)`)}>
                                                <img src={proof.url} alt="Payment Proof" className="w-full h-full object-cover" />
                                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white p-1 text-center">
                                                    <span className="text-[10px] font-mono">{new Date(proof.date).toLocaleDateString('vi-VN')}</span>
                                                    <span className="text-xs font-bold">{proof.amount.toLocaleString()}đ</span>
                                                    <span className="text-[10px] mt-1 flex items-center gap-1"><CameraIcon className="h-3 w-3" /> Xem</span>
                                                </div>
                                                <div className="absolute bottom-0 left-0 right-0 bg-green-600/80 text-white text-[9px] px-1 py-0.5 text-center">Bill Thanh toán {i + 1}</div>
                                            </div>
                                        ))
                                    ) : (
                                        // Debug/Feedback if expected but missing
                                        totalPaid > (order.deposit || 0) && !order.depositProofUrl && (
                                            <div className="hidden">Has Payment but no proof found</div>
                                        )
                                    )}

                                    {/* 3. Package Image */}
                                    {order.packageImageUrl ? (
                                        <div className="group relative aspect-square bg-gray-100 rounded-lg overflow-hidden border border-app cursor-pointer" onClick={() => openLightbox(order.packageImageUrl!, 'Ảnh Chi tiết Giao nhận')}>
                                            <img src={order.packageImageUrl} alt="Bill Cuối" className="w-full h-full object-cover" />
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                <span className="text-white text-xs font-bold flex items-center gap-1"><CheckBadgeIcon className="h-4 w-4" /> Xem ảnh</span>
                                            </div>
                                            <div className="absolute bottom-0 left-0 right-0 bg-blue-600/80 text-white text-[9px] px-1 py-0.5 text-center">Ảnh Kiện Hàng</div>
                                        </div>
                                    ) : null}

                                    {/* 4. Inventory Product Images (Actual) */}
                                    {order.items.map((item, idx) => {
                                        // Find inventory item by Name (best effort linkage)
                                        const invItem = inventoryItems.find(i => i.name === item.name);
                                        if (invItem && invItem.imageUrl) {
                                            return (
                                                <div key={`prod-img-${idx}`} className="group relative aspect-square bg-gray-100 rounded-lg overflow-hidden border border-app cursor-pointer" onClick={() => openLightbox(invItem.imageUrl, `Ảnh SP: ${item.name}`)}>
                                                    <img src={invItem.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                        <span className="text-white text-xs font-bold flex items-center gap-1"><PhotoIcon className="h-4 w-4" /> Xem ảnh</span>
                                                    </div>
                                                    <div className="absolute bottom-0 left-0 right-0 bg-purple-600/80 text-white text-[9px] px-1 py-0.5 text-center truncate px-1">SP: {item.name}</div>
                                                </div>
                                            );
                                        }
                                        return null;
                                    })}

                                    {/* Placeholder if empty */}
                                    {!order.depositProofUrl && !order.packageImageUrl && paymentProofs.length === 0 && (
                                        <div className="col-span-full flex items-center justify-center bg-gray-50 border border-dashed text-xs text-gray-400 p-6 rounded italic">
                                            Chưa có hình ảnh nào được tải lên.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
                <div className="p-4 border-t border-app bg-gray-50 dark:bg-gray-800 shrink-0 flex justify-end">
                    <button onClick={onClose} className="px-6 py-2.5 rounded-lg bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-bold text-sm transition-colors">Đóng</button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default PurchaseOrderDetailModal;
