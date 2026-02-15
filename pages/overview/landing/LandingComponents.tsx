
import React from 'react';
import { Staff, InventoryItem, PrintProduct, ComboPackage, ImageConfig, CatalogItem, GalleryAlbum } from '../../../types';
import { generateShootDetails, generateProductDetails, generateEventDetails } from '../../../utils/pricingDisplayUtils';
import {
    StarIcon,
    CameraIcon,
    CheckBadgeIcon,
    SparklesIcon,
    HeartIcon,
    DocumentTextIcon
} from '../../contracts/components/shared/Icons';

// --- ICONS (Local) ---
export const QuoteIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" {...props}><path d="M14.017 21L14.017 18C14.017 16.054 15.615 14.466 17.57 14.466H17.985C18.752 14.466 19.033 14.186 18.934 13.363C18.556 10.203 15.91 7.58 12.95 7.102L12.95 8.386C12.95 9.173 12.312 9.813 11.522 9.813C10.732 9.813 10.095 9.173 10.095 8.386L10.095 7.102C7.135 7.58 4.489 10.203 4.112 13.363C4.013 14.186 4.293 14.466 5.061 14.466H5.476C7.43 14.466 9.029 16.054 9.029 18V21H14.017ZM8.657 21H4.072C2.948 21 2.029 20.085 2.029 18.962V17.203C2.029 12.041 5.716 7.569 10.731 6.538C10.929 6.498 11.122 6.476 11.312 6.476C11.54 6.476 11.765 6.509 11.977 6.569C17.178 7.853 20.971 12.466 20.971 17.888V18.961C20.971 20.085 20.052 21 18.928 21H14.344C14.164 21 14.017 20.854 14.017 20.674V17.674C14.017 17.494 14.164 17.348 14.344 17.348H17.57C17.75 17.348 17.897 17.202 17.897 17.021C17.897 16.842 17.75 16.696 17.57 16.696H17.204C17.024 16.696 16.877 16.549 16.877 16.37V16.37C16.877 16.189 17.024 16.043 17.204 16.043H17.57C18.088 16.043 18.518 15.699 18.644 15.219C18.736 14.868 18.888 14.603 18.933 14.466C18.978 14.328 19.002 14.184 19.002 14.037C19.002 9.946 15.765 6.464 11.523 6.464C7.281 6.464 4.044 9.946 4.044 14.037C4.044 14.184 4.068 14.328 4.113 14.466C4.158 14.603 4.309 14.868 4.402 15.219C4.528 15.699 4.958 16.043 5.476 16.043H5.842C6.022 16.043 6.169 16.189 6.169 16.37V16.37C6.169 16.549 6.022 16.696 5.842 16.696H5.476C5.296 16.696 5.15 16.842 5.15 17.021C5.15 17.202 5.296 17.348 5.476 17.348H8.657C8.837 17.348 8.983 17.494 8.983 17.674V20.674C8.983 20.854 8.837 21 8.657 21Z" /></svg>);
export const FacebookIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg fill="currentColor" viewBox="0 0 16 16" {...props}><path d="M16 8.049c0-4.446-3.582-8.05-8-8.05S0 3.603 0 8.049c0 4.017 2.926 7.347 6.75 7.951v-5.625h-2.03V8.05H6.75V6.275c0-2.017 1.195-3.131 3.022-3.131.876 0 1.791.157 1.791.157v1.98h-1.009c-.993 0-1.303.621-1.303 1.258v1.51h2.218l-.354 2.326H9.25V16c3.824-.604 6.75-3.934 6.75-7.951z" /></svg>);
export const TiktokIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg fill="currentColor" viewBox="0 0 16 16" {...props}><path d="M9 0h1.98c.144.715.54 1.617 1.235 2.512C12.895 3.389 13.797 4 15 4v2.05h-1.71c-.75.085-1.51.372-2.15.796-.64.424-1.14.99-1.415 1.63a.993.993 0 0 1-.22 1.055l-.12.12a.993.993 0 0 1-1.055.22c-.64-.276-1.207-.776-1.63-1.415-.423-.64-.71-1.4-.795-2.15H7V2h2V0zm7 4.95v2.05h-1.71A.993.993 0 0 1 12.3 6.02a.993.993 0 0 1-.22-1.055c.276-.64.776-1.207 1.416-1.63.423-.64.99-1.14 1.63-1.415a.993.993 0 0 1 1.055.22l.12.12c.276.276.357.69.22 1.055-.275.64-.776 1.207-1.415 1.63-.423.64-.99 1.14-1.63 1.415z" /></svg>);
export const ZaloIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg viewBox="0 0 448 512" fill="currentColor" {...props}><path d="M274.8 212.1a47.8 47.8 0 10-48.4-48.4 47.8 47.8 0 0048.4 48.4zm-48.4-64.4a16.6 16.6 0 11-16.6 16.6 16.6 16.6 0 0116.6-16.6zM448 248.2c0 137.4-111.8 248.2-249.2 248.2S0 385.6 0 248.2 100.8 0 238.2 0 448 110.8 448 248.2zM321.6 322.3v-49.5c0-10.8-8.7-19.5-19.5-19.5s-19.5 8.7-19.5 19.5v49.5c0 10.8 8.7 19.5 19.5 19.5s19.5-8.7 19.5-19.5zm-65-27.5h-52c-10.8 0-19.5 8.7-19.5 19.5s8.7 19.5 19.5 19.5h52c10.8 0 19.5-8.7 19.5-19.5s-8.7-19.5-19.5-19.5zm-119.2 0H85.3c-10.8 0-19.5 8.7-19.5 19.5s8.7 19.5 19.5 19.5h52c10.8 0 19.5-8.7 19.5-19.5s-8.7-19.5-19.5-19.5zM321.6 220.3c0-10.8-8.7-19.5-19.5-19.5s-19.5 8.7-19.5 19.5v22c0 10.8 8.7 19.5 19.5 19.5s19.5-8.7 19.5-19.5v-22z" /></svg>);

export const VideoPlayer: React.FC<{ url: string }> = ({ url }) => {
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
        const videoId = url.split('v=')[1] || url.split('/').pop();
        return (<div className="aspect-video w-full rounded-xl overflow-hidden shadow-2xl"><iframe width="100%" height="100%" src={`https://www.youtube.com/embed/${videoId}?autoplay=0&rel=0`} title="Video giới thiệu" frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen></iframe></div>);
    }
    return (<div className="aspect-video w-full rounded-xl overflow-hidden shadow-2xl bg-black"><video controls className="w-full h-full object-contain"><source src={url} type="video/mp4" />Trình duyệt không hỗ trợ video.</video></div>);
};

export const StaffCard: React.FC<{ staff: Staff }> = ({ staff }) => (
    <div className="group flex flex-col items-center text-center p-6 bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-500">
        <div className="relative w-24 h-24 mb-4">
            <img src={staff.avatarUrl} alt={staff.name} className="w-full h-full rounded-full object-cover border-4 border-white shadow-md relative z-10" />
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-[var(--color-accent-500)] to-purple-500 opacity-0 group-hover:opacity-20 transition-opacity duration-500"></div>
        </div>
        <h5 className="font-bold text-lg text-gray-800">{staff.name}</h5>
        <p className="text-xs text-[var(--color-accent-600)] font-bold uppercase tracking-wider mt-1 mb-3 bg-[var(--color-accent-50)] px-2 py-1 rounded-md">{staff.team}</p>
    </div>
);

export const CostumeCard: React.FC<{ item: InventoryItem; usageCount?: number; onClick?: () => void }> = ({ item, usageCount, onClick }) => (
    <div className="group relative bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-500 overflow-hidden border border-gray-100 h-full flex flex-col cursor-pointer" onClick={() => onClick ? onClick() : window.location.href = '?item_code=' + item.id}>
        <div className="aspect-[3/4] bg-gray-100 relative overflow-hidden">
            <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700" loading="lazy" />
            <div className="absolute top-2 left-2 bg-white/90 backdrop-blur px-2 py-1 rounded text-[10px] font-bold uppercase text-gray-800 shadow-sm">{item.subCategory}</div>
            {usageCount !== undefined && (
                <div className="absolute bottom-2 right-2 bg-pink-600/90 text-white px-2 py-1 rounded text-[10px] font-bold shadow-sm">
                    ❤️ {usageCount} lựa chọn
                </div>
            )}
        </div>
        <div className="p-3 bg-white flex flex-col flex-grow">
            <h4 className="font-bold text-sm text-gray-800 truncate group-hover:text-[var(--color-accent-600)] transition-colors">{item.name}</h4>
            <p className="text-xs text-gray-500 mt-1 line-clamp-2">{item.details?.design || 'Thiết kế độc quyền'}</p>
            <p className="text-sm font-bold text-green-600 mt-auto pt-2">{item.rentalPrice.toLocaleString()} đ</p>
        </div>
    </div>
);

export const PrintProductCard: React.FC<{ product: PrintProduct }> = ({ product }) => (
    <div className="bg-white rounded-xl shadow-sm hover:shadow-lg transition-all p-4 border border-gray-100">
        <div className="aspect-[4/3] bg-gray-200 rounded-lg mb-4 overflow-hidden">
            <img src={product.imageUrl || `https://picsum.photos/seed/${product.id}/400/300`} alt={product.name} className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" />
        </div>
        <h4 className="font-bold text-gray-800 text-sm mb-1">{product.name}</h4>
    </div>
);

export const TestimonialCard: React.FC<{ feedback: any }> = ({ feedback }) => (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all h-full flex flex-col">
        <div className="flex items-center gap-1 mb-4">
            {[...Array(5)].map((_, i) => (<StarIcon key={i} className={`h-4 w-4 ${i < feedback.rating ? 'text-yellow-400' : 'text-gray-200'}`} />))}
        </div>
        <div className="relative flex-grow">
            <QuoteIcon className="h-8 w-8 text-gray-100 absolute -top-2 -left-2" />
            <p className="text-gray-600 text-sm italic relative z-10 line-clamp-4">"{feedback.comment}"</p>
        </div>
        <div className="mt-6 pt-4 border-t border-gray-50 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center text-blue-600 font-bold text-sm">{feedback.name.charAt(0)}</div>
            <div><p className="font-bold text-sm text-gray-800">{feedback.name}</p><p className="text-xs text-gray-400">{new Date(feedback.date).toLocaleDateString('vi-VN')}</p></div>
        </div>
    </div>
);

export const CatalogCard: React.FC<{ catalog: CatalogItem }> = ({ catalog }) => {
    const handleViewPdf = (pdfUrl: string) => {
        if (pdfUrl.startsWith('http')) { window.open(pdfUrl, '_blank'); return; }
        const win = window.open();
        if (win) win.document.write('<iframe src="' + pdfUrl + '" frameborder="0" style="border:0; top:0px; left:0px; bottom:0px; right:0px; width:100%; height:100%;" allowfullscreen></iframe>');
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all p-4 flex items-start gap-4 group">
            <div className="p-3 bg-red-50 rounded-lg text-red-600 shrink-0"><DocumentTextIcon className="h-8 w-8" /></div>
            <div className="flex-grow min-w-0">
                <h4 className="font-bold text-gray-800 truncate group-hover:text-blue-600 transition-colors">{catalog.name}</h4>
                <p className="text-xs text-gray-500 mt-1 line-clamp-2">{catalog.description}</p>
                <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => handleViewPdf(catalog.pdfUrl)} className="text-xs font-bold bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1.5 rounded-full transition-colors flex items-center gap-1">Xem Online</button>
                    <a href={catalog.pdfUrl} download className="text-xs font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 px-3 py-1.5 rounded-full transition-colors">Tải về</a>
                </div>
            </div>
        </div>
    )
};

export const ServiceCard: React.FC<{ pkg: ComboPackage, onSelect: () => void, imageConfig: ImageConfig }> = ({ pkg, onSelect, imageConfig }) => {
    const renderDetailedEventBlock = (label: string, details: any) => {
        // Updated: If custom eventDetails exist, this block-based logic is tricky. 
        // ServiceCard (the caller) should rely on displayConfig.eventDetails if present.
        // But ServiceCard iterates details... 

        // Let's modify ServiceCard to use one unified logic.
        // So this helper might become obsolete or only used if no displayConfig.

        if (!details) return null;
        const hasServices = details.makeupSessions > 0 || details.photography || details.brideAoDai > 0 || details.groomAoDai > 0 || details.brideDress > 0 || details.groomSuit > 0 || details.bridesmaidsAoDai > 0 || details.groomsmenAoDai > 0;
        if (!hasServices) return null;
        const items = [];
        if (details.makeupSessions > 0) items.push(`${details.makeupSessions} lần Makeup`);
        if (details.photography) items.push("Chụp ảnh sự kiện");
        if (details.brideAoDai > 0) items.push(`Áo dài Cô dâu: ${details.brideAoDai}`);
        if (details.brideDress > 0) items.push(`Váy cưới: ${details.brideDress}`);
        return (
            <div className="mt-3 pl-2 border-l-2 border-purple-300">
                <span className="font-bold text-purple-700 block text-xs uppercase mb-1">{label}:</span>
                <ul className="list-disc list-inside text-xs text-gray-600 space-y-1">{items.map((item, idx) => <li key={idx}>{item}</li>)}</ul>
            </div>
        );
    };

    return (
        <div className="group relative bg-white rounded-xl shadow-md hover:shadow-2xl transition-all duration-500 border border-gray-100 overflow-hidden flex flex-col h-full transform hover:-translate-y-2">
            <div className="h-56 bg-gray-200 relative overflow-hidden">
                <div className="absolute inset-0 bg-black/30 group-hover:bg-black/20 transition-colors z-10"></div>
                <div className="w-full h-full bg-no-repeat bg-center transform group-hover:scale-105 transition-transform duration-700" style={{ backgroundImage: `url(${imageConfig.imageUrl})`, backgroundPosition: `${imageConfig.position.x}% ${imageConfig.position.y}%`, backgroundSize: `${imageConfig.zoom}%`, }} />
                <div className="absolute top-3 right-3 z-20 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide shadow-sm text-gray-800">{pkg.category}</div>
                {pkg.originalPrice && pkg.originalPrice > pkg.salePrice && (<div className="absolute top-3 left-3 z-20 bg-red-600/90 text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide shadow-sm">Giảm {Math.round(((pkg.originalPrice - pkg.salePrice) / pkg.originalPrice) * 100)}%</div>)}
                <div className="absolute bottom-0 left-0 right-0 z-20 p-4 bg-gradient-to-t from-black/90 to-transparent text-white flex flex-col justify-end h-full pointer-events-none"><h4 className="text-2xl font-bold truncate uppercase text-center drop-shadow-lg">{pkg.name}</h4></div>
            </div>
            <div className="p-6 flex-grow flex flex-col">
                <div className="flex-grow space-y-4 mb-6">
                    <div className="flex items-start gap-3 text-sm text-gray-600">
                        <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 shrink-0 mt-0.5"><CameraIcon className="h-4 w-4" /></div>
                        <div className="flex-1">
                            <p className="font-semibold text-gray-800">Thông tin buổi chụp:</p>
                            <ul className="list-disc list-inside text-xs space-y-1 mt-1 text-gray-500">
                                {(pkg.displayConfig?.shootDetails || generateShootDetails(pkg)).map((line, idx) => (
                                    <li key={idx}>{line}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                    <div className="flex items-start gap-3 text-sm text-gray-600">
                        <div className="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center text-green-600 shrink-0 mt-0.5"><CheckBadgeIcon className="h-4 w-4" /></div>
                        <div className="flex-1">
                            <p className="font-semibold text-gray-800">Sản phẩm nhận được:</p>
                            <ul className="list-disc list-inside text-xs space-y-1 mt-1 text-gray-500">
                                {(pkg.displayConfig?.productDetails || generateProductDetails(pkg)).map((line, idx) => (
                                    <li key={idx}>{line}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                    {/* EVENT DAYS SECTION - Only for 'Cưới Studio' */}
                    {pkg.category === 'Cưới Studio' && (
                        pkg.displayConfig?.eventDetails ? (
                            <div className="flex items-start gap-3 text-sm text-gray-600">
                                <div className="w-8 h-8 rounded-full bg-purple-50 flex items-center justify-center text-purple-600 shrink-0 mt-0.5"><SparklesIcon className="h-4 w-4" /></div>
                                <div className="flex-1">
                                    <p className="font-semibold text-gray-800">Quà tặng ngày tổ chức:</p>
                                    <div className="mt-2 pl-2 border-l-2 border-purple-300">
                                        <ul className="list-disc list-inside text-xs text-gray-600 space-y-1">
                                            {pkg.displayConfig.eventDetails.map((line, idx) => <li key={idx}>{line}</li>)}
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            (pkg.eventDays?.engagement || pkg.eventDays?.wedding) && (
                                <div className="flex items-start gap-3 text-sm text-gray-600">
                                    <div className="w-8 h-8 rounded-full bg-purple-50 flex items-center justify-center text-purple-600 shrink-0 mt-0.5"><SparklesIcon className="h-4 w-4" /></div>
                                    <div className="flex-1"><p className="font-semibold text-gray-800">Quà tặng ngày tổ chức:</p><div className="text-gray-500">{renderDetailedEventBlock("Ngày Ăn Hỏi", pkg.eventDays.engagement)}{renderDetailedEventBlock("Ngày Cưới", pkg.eventDays.wedding)}</div></div>
                                </div>
                            )
                        )
                    )}
                </div>
                <div className="pt-4 border-t border-gray-100 flex justify-between items-end mt-auto">
                    <div className="flex flex-col"><span className="text-xs text-gray-400 font-medium uppercase">Giá trọn gói</span><div className="flex flex-col">{pkg.originalPrice && <span className="text-xs text-gray-400 line-through decoration-gray-300">{pkg.originalPrice.toLocaleString()} đ</span>}<span className="text-xl font-bold text-[var(--color-accent-600)]">{pkg.salePrice.toLocaleString()} đ</span></div></div>
                    <button onClick={onSelect} className="px-5 py-2 bg-gray-900 text-white text-xs font-bold rounded-lg hover:bg-[var(--color-accent-600)] hover:shadow-lg transition-all duration-300 transform active:scale-95">Tư vấn ngay</button>
                </div>
            </div>
        </div>
    );
};

export const AlbumCard: React.FC<{ album: GalleryAlbum; onClick: () => void }> = ({ album, onClick }) => {
    // Only show style if available
    const styleLabel = album.style === 'Khác' ? (album.customStyle || 'Khác') : album.style || album.customStyle;

    // Prioritize coverImage, fallback to first image
    const displayImage = album.coverImage || album.images[0] || 'https://via.placeholder.com/400x600?text=No+Image';

    return (
        <div className="group cursor-pointer break-inside-avoid mb-6" onClick={onClick}>
            <div className="relative rounded-2xl overflow-hidden shadow-md aspect-[2/3] bg-gray-100">
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors z-10 duration-300"></div>
                <img
                    src={displayImage}
                    alt={album.name}
                    className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20">
                    <h4 className="text-white font-bold text-sm truncate">{album.name}</h4>
                    {album.description && <p className="text-gray-200 text-xs mt-0.5 line-clamp-2">{album.description}</p>}
                </div>
                {/* Category Badge Removed. Only show Style Badge if exists */}
                <div className="absolute top-2 right-2 z-20 flex flex-col items-end gap-1">
                    {styleLabel && (
                        <span className="bg-pink-600/90 backdrop-blur text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm">
                            {styleLabel}
                        </span>
                    )}
                </div>
            </div>
        </div>
    )
};

// --- HELPER ---
export const renderPackageDetailsList = (pkg: ComboPackage) => {
    const shootDetails = pkg.displayConfig?.shootDetails || generateShootDetails(pkg);
    const productDetails = pkg.displayConfig?.productDetails || generateProductDetails(pkg);
    const engagementDetails = pkg.displayConfig?.eventDetails ? [] : generateEventDetails(pkg, 'engagement'); // If custom event details exist, we might format differently, asking user to split logic later or assume custom overrides structure. 
    // Wait, the request implies overriding text. `eventDetails` in types was a single array. 
    // But UI splits Engagement/Wedding. 
    // Let's assume for now `displayConfig.eventDetails` if present overrides BOTH, or we should have split them.
    // Re-reading plan: I defined `eventDetails?: string[]`.
    // If I use that, I lose the nice split.
    // Let's strictly follow the plan for now, but maybe `eventDetails` allows custom rich text?
    // Actually, `ServiceCard` above calls `renderDetailedEventBlock` which I didn't update yet.
    // Let's refactor `renderDetailedEventBlock` first or just update this helper.

    // ADJUSTMENT: The existing `renderPackageDetailsList` is used in the Modal "Info" tooltip maybe? Or Landing?
    // It seems to be used for the "Detailed View".

    // For `ServiceCard` (the card view), I updated the shoot/product parts. 
    // For `eventDays`, `ServiceCard` calls `renderDetailedEventBlock`.

    // Let's stick to generating fresh arrays for now.

    const conceptCount = pkg.shootInfo.concepts || 1;
    const conceptNote = pkg.category === 'Cưới Studio'
        ? `Cô dâu và chú rể mặc ${conceptCount} trang phục ${conceptCount > 1 ? 'khác nhau ' : ''}và chụp ${conceptCount} bối cảnh ${conceptCount > 1 ? 'khác nhau' : ''}`
        : `Khách hàng mặc ${conceptCount} trang phục và chụp ${conceptCount} bối cảnh`;

    return (
        <div className="space-y-4 text-sm text-gray-600">
            <div className="border-b border-dashed border-gray-200 pb-3">
                <strong className="text-gray-800 block mb-1.5 flex items-center gap-2"><CameraIcon className="w-5 h-5 text-blue-500" /> Thông tin buổi chụp:</strong>
                <ul className="list-disc list-inside pl-2 space-y-1.5 ml-1">
                    {shootDetails.map((line, idx) => <li key={idx}>{line}</li>)}
                    {/* Keep the concept note if not custom config, or just always show it? 
                        If custom config exists, maybe they want to hide it.
                        For now, append it if NO custom config.
                    */}
                    {!pkg.displayConfig?.shootDetails && (
                        <div className="text-xs italic text-gray-500 pl-4 mt-0.5 leading-tight opacity-90 font-normal">({conceptNote})</div>
                    )}
                </ul>
            </div>

            <div className="border-b border-dashed border-gray-200 pb-3">
                <strong className="text-gray-800 block mb-1.5 flex items-center gap-2"><CheckBadgeIcon className="w-5 h-5 text-green-500" /> Sản phẩm nhận được:</strong>
                <ul className="list-disc list-inside pl-2 space-y-1.5 ml-1">
                    {productDetails.map((line, idx) => (
                        <li key={idx}>{line}
                            {/* Special note for edited photos if using default */}
                            {!pkg.displayConfig?.productDetails && line.includes('Ảnh chỉnh sửa') && (
                                <span className="block text-xs text-green-600 italic pl-5 mt-0.5 font-medium">* Đã bao gồm file chỉnh sửa của ảnh in</span>
                            )}
                        </li>
                    ))}
                </ul>
            </div>

            <div className="pt-1 space-y-3">
                {pkg.category === 'Cưới Studio' && (
                    <>
                        {/* If we have generic custom event details, show them block-less? or try to put them somewhere? 
                            The types I defined `eventDetails` as a single array. 
                            If used, I'll just render one block.
                        */}
                        {pkg.displayConfig?.eventDetails ? (
                            <div className="bg-purple-50 p-2.5 rounded-lg border border-purple-100">
                                <strong className="text-purple-700 block mb-1 flex items-center gap-2">
                                    <SparklesIcon className="w-5 h-5" /> Quà tặng / Sự kiện:
                                </strong>
                                <ul className="list-disc list-inside pl-2 space-y-1 ml-1 text-xs text-gray-700">
                                    {pkg.displayConfig.eventDetails.map((line, idx) => <li key={idx}>{line}</li>)}
                                </ul>
                            </div>
                        ) : (
                            <>
                                <div className="bg-pink-50 p-2.5 rounded-lg border border-pink-100">
                                    <strong className="text-pink-700 block mb-1 flex items-center gap-2">
                                        <SparklesIcon className="w-5 h-5" /> Ngày Ăn Hỏi:
                                    </strong>
                                    {generateEventDetails(pkg, 'engagement').length > 0 ? (
                                        <ul className="list-disc list-inside pl-2 space-y-1 ml-1 text-xs text-gray-700">
                                            {generateEventDetails(pkg, 'engagement').map((item, idx) => <li key={idx}>{item}</li>)}
                                        </ul>
                                    ) : (
                                        <p className="text-xs text-gray-500 italic pl-2">Không có dịch vụ</p>
                                    )}
                                </div>
                                <div className="bg-purple-50 p-2.5 rounded-lg border border-purple-100">
                                    <strong className="text-purple-700 block mb-1 flex items-center gap-2">
                                        <HeartIcon className="w-5 h-5" /> Ngày Cưới:
                                    </strong>
                                    {generateEventDetails(pkg, 'wedding').length > 0 ? (
                                        <ul className="list-disc list-inside pl-2 space-y-1 ml-1 text-xs text-gray-700">
                                            {generateEventDetails(pkg, 'wedding').map((item, idx) => <li key={idx}>{item}</li>)}
                                        </ul>
                                    ) : (
                                        <p className="text-xs text-gray-500 italic pl-2">Không có dịch vụ</p>
                                    )}
                                </div>
                            </>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};