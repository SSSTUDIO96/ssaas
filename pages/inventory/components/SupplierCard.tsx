
import React from 'react';
import { Supplier, PurchaseChannel } from '../../../types';

const PencilIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" /></svg>);
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.036-2.134H8.716C7.58 2.25 6.67 3.204 6.67 4.384v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>);
const ClockIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>);
const CheckBadgeIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>);
const XCircleIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>);
const BanknotesIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.75A.75.75 0 013 4.5h.75m0 0h.75A.75.75 0 015.25 6v.75m0 0H3.75m0 0A.75.75 0 013 7.5v.75m0 0v.75A.75.75 0 013.75 9h.75m0 0h.75A.75.75 0 016 8.25v-.75m0 0V6.75A.75.75 0 015.25 6h-.75m-1.5-1.5A.75.75 0 013 3.75V3m0 0v.75A.75.75 0 0 1 2.25 3h-.75m0 0h.75A.75.75 0 0 1 3 2.25V3.75m0 0V3m0 0A.75.75 0 0 1 3.75 3h.75m0 0h.75a.75.75 0 0 1 1.75.75v.75m0 0V3.75A.75.75 0 0 1 5.25 3h-.75m-1.5 9.75a.75.75 0 0 1 1.75-.75h.75a.75.75 0 0 1 1.75.75v.75a.75.75 0 0 1-.75.75v-.75zm0 0H3.75m0 0h.75a.75.75 0 0 1.75.75v.75m0 0V15m0 0A.75.75 0 013.75 15h.75m0 0h.75a.75.75 0 0 1.75.75v.75m0 0V15m0 0A.75.75 0 015.25 15h-.75M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>);

// Channel Icons
const FacebookIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg fill="currentColor" viewBox="0 0 16 16" {...props}><path d="M16 8.049c0-4.446-3.582-8.05-8-8.05S0 3.603 0 8.049c0 4.017 2.926 7.347 6.75 7.951v-5.625h-2.03V8.05H6.75V6.275c0-2.017 1.195-3.131 3.022-3.131.876 0 1.791.157 1.791.157v1.98h-1.009c-.993 0-1.303.621-1.303 1.258v1.51h2.218l-.354 2.326H9.25V16c3.824-.604 6.75-3.934 6.75-7.951z" /></svg>);
const ZaloIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg viewBox="0 0 448 512" fill="currentColor" {...props}><path d="M274.8 212.1a47.8 47.8 0 10-48.4-48.4 47.8 47.8 0 0048.4 48.4zm-48.4-64.4a16.6 16.6 0 11-16.6 16.6 16.6 16.6 0 0116.6-16.6zM448 248.2c0 137.4-111.8 248.2-249.2 248.2S0 385.6 0 248.2 100.8 0 238.2 0 448 110.8 448 248.2zM321.6 322.3v-49.5c0-10.8-8.7-19.5-19.5-19.5s-19.5 8.7-19.5 19.5v49.5c0 10.8 8.7 19.5 19.5 19.5s19.5-8.7 19.5-19.5zm-65-27.5h-52c-10.8 0-19.5 8.7-19.5 19.5s8.7 19.5 19.5 19.5h52c10.8 0 19.5-8.7 19.5-19.5s-8.7-19.5-19.5-19.5zm-119.2 0H85.3c-10.8 0-19.5 8.7-19.5 19.5s8.7 19.5 19.5 19.5h52c10.8 0 19.5-8.7 19.5-19.5s-8.7-19.5-19.5-19.5zM321.6 220.3c0-10.8-8.7-19.5-19.5-19.5s-19.5 8.7-19.5 19.5v22c0 10.8 8.7 19.5 19.5 19.5s19.5-8.7 19.5-19.5v-22z" /></svg>);
const StorefrontIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.25m11.25 0h8.25m-11.25 0H9M2.25 21L3 12m0 0l-1.004-3.765a.75.75 0 01.52-1.002l3.664-1.111a.75.75 0 01.776.082l3.313 2.91a.75.75 0 010 1.054l-3.313 2.91a.75.75 0 01-.776.082L3.52 7.235A.75.75 0 013 6.233L3 12m18 9l-1.004-3.765a.75.75 0 00-.52-1.002l-3.664-1.111a.75.75 0 00-.776.082L12 8.586l-1.687-1.477a.75.75 0 00-.776-.082l-3.664 1.111a.75.75 0 00-.52 1.002L3 12m18 0l-3-9.5-3.313 2.91a.75.75 0 01-1.054 0L9 5.414 7.687 4.303a.75.75 0 00-1.054 0L3.313 7.213 3 12" /></svg>);
const ShoppingBagIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.658-.463 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" /></svg>);


interface SupplierCardProps {
    supplier: Supplier;
    onEdit: (supplier: Supplier) => void;
    onDelete: (id: string) => void;
    onShowHistory: (supplier: Supplier, type: 'purchased' | 'canceled' | 'spent' | 'pending') => void;
    rank?: number; // New Prop for Ranking
}

const renderChannel = (channel: PurchaseChannel) => {
    if (channel.type === 'Trực tiếp') {
        return <div className="flex items-center gap-2"><StorefrontIcon className="h-5 w-5 text-gray-500" /><span className="text-sm font-medium">Trực tiếp</span></div>;
    }

    let icon, colorClass, channelName;
    switch (channel.channel) {
        case 'Facebook': icon = <FacebookIcon className="h-5 w-5" />; colorClass = 'text-blue-600'; channelName = "Facebook"; break;
        case 'Zalo': icon = <ZaloIcon className="h-5 w-5" />; colorClass = 'text-blue-500'; channelName = "Zalo"; break;
        case 'Shopee': icon = <ShoppingBagIcon className="h-5 w-5" />; colorClass = 'text-orange-500'; channelName = "Shopee"; break;
        case 'Tiktok': icon = <svg fill="currentColor" viewBox="0 0 16 16" className="h-5 w-5"><path d="M9 0h1.98c.144.715.54 1.617 1.235 2.512C12.895 3.389 13.797 4 15 4v2.05h-1.71c-.75.085-1.51.372-2.15.796-.64.424-1.14.99-1.415 1.63a.993.993 0 0 1-.22 1.055l-.12.12a.993.993 0 0 1-1.055.22c-.64-.276-1.207-.776-1.63-1.415-.423-.64-.71-1.4-.795-2.15H7V2h2V0zm7 4.95v2.05h-1.71A.993.993 0 0 1 12.3 6.02a.993.993 0 0 1-.22-1.055c.276-.64.776-1.207 1.416-1.63.423-.64.99-1.14 1.63-1.415a.993.993 0 0 1 1.055.22l.12.12c.276.276.357.69.22 1.055-.275.64-.776 1.207-1.415 1.63-.423.64-.99 1.14-1.63 1.415z" /></svg>; colorClass = 'text-black dark:text-white'; channelName = "Tiktok"; break;
        case 'Taobao': icon = <ShoppingBagIcon className="h-5 w-5" />; colorClass = 'text-red-500'; channelName = "Taobao"; break;
    }

    return (
        <a href={channel.link.startsWith('http') ? channel.link : `tel:${channel.link}`} target="_blank" rel="noopener noreferrer" className="hover:opacity-75">
            <div className="flex items-center gap-2">{icon}<span className={`text-sm font-medium ${colorClass}`}>{channelName}</span></div>
        </a>
    );
};

const SupplierCard: React.FC<SupplierCardProps> = ({ supplier, onEdit, onDelete, onShowHistory, rank }) => {

    // Determine Rank Badge Color
    let rankBadge = null;
    if (rank) {
        let badgeColor = 'bg-gray-100 text-gray-600 border-gray-200';
        if (rank === 1) badgeColor = 'bg-yellow-100 text-yellow-800 border-yellow-300 shadow-sm';
        else if (rank === 2) badgeColor = 'bg-gray-200 text-gray-700 border-gray-300';
        else if (rank === 3) badgeColor = 'bg-orange-100 text-orange-800 border-orange-200';

        rankBadge = (
            <div className={`absolute top-0 left-0 px-3 py-1 rounded-br-lg text-xs font-bold border-r border-b ${badgeColor}`}>
                #{rank}
            </div>
        );
    }

    return (
        <div className="bg-app-card rounded-xl shadow-lg p-5 flex flex-col h-full group relative transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 overflow-hidden">
            {rankBadge}

            <div className="absolute top-3 right-3 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                <button onClick={() => onEdit(supplier)} className="p-2 bg-app-bg/80 backdrop-blur-sm rounded-full text-app-secondary hover:bg-[var(--color-accent-100)] dark:hover:bg-[var(--color-accent-800)]"><PencilIcon className="h-4 w-4" /></button>
                <button onClick={() => onDelete(supplier.id)} className="p-2 bg-app-bg/80 backdrop-blur-sm rounded-full text-app-secondary hover:bg-red-100 dark:hover:bg-red-800/50 hover:text-red-600"><TrashIcon className="h-4 w-4" /></button>
            </div>

            <div className="flex-grow mt-4">
                {/* Header */}
                <div className="mb-4 pl-2">
                    <h5 className="font-bold text-lg text-app-primary truncate flex items-center gap-2">
                        {supplier.name}
                        {supplier.origin === 'foreign' && <span className="text-[10px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded border border-purple-200 uppercase">QT</span>}
                    </h5>
                    <p className="text-sm text-app-secondary font-mono">{supplier.phone}</p>
                    {/* Show country if Foreign */}
                    {supplier.origin === 'foreign' && supplier.country && (
                        <p className="text-xs text-purple-600 mt-1 font-semibold">
                            {supplier.country}
                        </p>
                    )}
                </div>

                {/* Body */}
                <dl className="space-y-4">
                    <div>
                        <dt className="text-xs font-semibold uppercase text-app-secondary tracking-wider">Mặt hàng cung cấp</dt>
                        <dd className="flex flex-wrap gap-2 mt-2">
                            {(supplier.suppliedItems || []).map((item, index) => (
                                <span key={index} className="px-2.5 py-1 bg-[var(--color-accent-100)] text-[var(--color-accent-800)] dark:bg-[var(--color-accent-900)] dark:text-[var(--color-accent-200)] text-xs font-semibold rounded-full">
                                    {item.category === 'Khác' ? item.customCategoryName : item.category}
                                </span>
                            ))}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-xs font-semibold uppercase text-app-secondary tracking-wider">Kênh mua hàng</dt>
                        <dd className="flex flex-wrap gap-x-4 gap-y-2 mt-2">
                            {(supplier.purchaseChannels || []).map((ch, index) => <div key={index}>{renderChannel(ch)}</div>)}
                        </dd>
                    </div>
                </dl>
            </div>

            {/* Footer */}
            <div className="mt-4 border-t border-app pt-4 grid grid-cols-4 text-center">
                <button onClick={() => onShowHistory(supplier, 'pending')} className="hover:bg-app-hover rounded-l-md p-2 transition-colors flex flex-col items-center justify-center">
                    <ClockIcon className="h-5 w-5 mb-1 text-yellow-500" />
                    <p className="font-bold text-lg text-app-primary">{supplier.stats?.pendingCount || 0}</p>
                    <p className="text-xs text-app-secondary">Chờ giao</p>
                </button>
                <button onClick={() => onShowHistory(supplier, 'purchased')} className="hover:bg-app-hover p-2 transition-colors flex flex-col items-center justify-center">
                    <CheckBadgeIcon className="h-5 w-5 mb-1 text-green-500" />
                    <p className="font-bold text-lg text-app-primary">{supplier.stats?.purchasedCount || 0}</p>
                    <p className="text-xs text-app-secondary">Đã mua</p>
                </button>
                <button onClick={() => onShowHistory(supplier, 'canceled')} className="hover:bg-app-hover p-2 transition-colors flex flex-col items-center justify-center">
                    <XCircleIcon className="h-5 w-5 mb-1 text-red-500" />
                    <p className="font-bold text-lg text-app-primary">{supplier.stats?.canceledCount || 0}</p>
                    <p className="text-xs text-app-secondary">Đã hủy</p>
                </button>
                <div className="p-2 flex flex-col items-center justify-center bg-blue-50 dark:bg-blue-900/20 rounded-r-md">
                    <BanknotesIcon className="h-5 w-5 mb-1 text-blue-500" />
                    <p className="font-bold text-sm text-app-primary">{(supplier.stats?.totalSpent || 0).toLocaleString('vi-VN')} đ</p>
                    <p className="text-xs text-app-secondary">Đã chi</p>
                </div>
            </div>
        </div>
    );
};

export default SupplierCard;
