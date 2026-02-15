
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSettings, useContracts, usePersonnel, useInventory } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { ComboPackage, Contract, Staff, CustomerFeedback, GalleryAlbum, InventoryItem, ComboCategory, CatalogItem, PrintProduct, ImageConfig, CustomerProfile, LeadProcessStatus, CustomerSource } from '../../types';
import { COMBO_CATEGORIES } from '../../constants';
import ConceptSlideshow from '../gallery/components/ConceptSlideshow';
import CustomerCostumeGallery from './CustomerCostumeGallery';
import CustomerConceptGallery from './CustomerConceptGallery'; // IMPORT NEW COMPONENT
import { validatePhoneNumber, getPhoneValidationError } from '../../utils/validationUtils';
import { normalizeGroupName } from '../../utils/textUtils';
import CustomerContractTimeline from './components/CustomerContractTimeline';
import CreateContractForm from '../contracts/components/CreateContractForm';
import {
    CheckBadgeIcon,
    HeartIcon,
    CurrencyDollarIcon,
    UserGroupIcon,
    PencilIcon,
    PlusIcon,
    SearchIcon,
    StarIcon,
    XMarkIcon,
    CameraIcon,
    DocumentTextIcon,
    MapPinIcon,
    SparklesIcon,
    TshirtIcon,
    MagnifyingGlassIcon,
    FunnelIcon,
    PhotoIcon
} from '../contracts/components/shared/Icons';

// --- LOCAL ICONS (Not in Shared) ---
const ChevronLeftIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>);
const QuoteIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" {...props}><path d="M14.017 21L14.017 18C14.017 16.054 15.615 14.466 17.57 14.466H17.985C18.752 14.466 19.033 14.186 18.934 13.363C18.556 10.203 15.91 7.58 12.95 7.102L12.95 8.386C12.95 9.173 12.312 9.813 11.522 9.813C10.732 9.813 10.095 9.173 10.095 8.386L10.095 7.102C7.135 7.58 4.489 10.203 4.112 13.363C4.013 14.186 4.293 14.466 5.061 14.466H5.476C7.43 14.466 9.029 16.054 9.029 18V21H14.017ZM8.657 21H4.072C2.948 21 2.029 20.085 2.029 18.962V17.203C2.029 12.041 5.716 7.569 10.731 6.538C10.929 6.498 11.122 6.476 11.312 6.476C11.54 6.476 11.765 6.509 11.977 6.569C17.178 7.853 20.971 12.466 20.971 17.888V18.961C20.971 20.085 20.052 21 18.928 21H14.344C14.164 21 14.017 20.854 14.017 20.674V17.674C14.017 17.494 14.164 17.348 14.344 17.348H17.57C17.75 17.348 17.897 17.202 17.897 17.021C17.897 16.842 17.75 16.696 17.57 16.696H17.204C17.024 16.696 16.877 16.549 16.877 16.37V16.37C16.877 16.189 17.024 16.043 17.204 16.043H17.57C18.088 16.043 18.518 15.699 18.644 15.219C18.736 14.868 18.888 14.603 18.933 14.466C18.978 14.328 19.002 14.184 19.002 14.037C19.002 9.946 15.765 6.464 11.523 6.464C7.281 6.464 4.044 9.946 4.044 14.037C4.044 14.184 4.068 14.328 4.113 14.466C4.158 14.603 4.309 14.868 4.402 15.219C4.528 15.699 4.958 16.043 5.476 16.043H5.842C6.022 16.043 6.169 16.189 6.169 16.37V16.37C6.169 16.549 6.022 16.696 5.842 16.696H5.476C5.296 16.696 5.15 16.842 5.15 17.021C5.15 17.202 5.296 17.348 5.476 17.348H8.657C8.837 17.348 8.983 17.494 8.983 17.674V20.674C8.983 20.854 8.837 21 8.657 21Z" /></svg>);
const PlayIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" /></svg>);
const ExclamationCircleIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg>);
const ArrowRightStartOnRectangleIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" /></svg>);
const ArrowRightIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" /></svg>);
const ArrowLeftIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>);


// --- SOCIAL ICONS ---
const FacebookIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg fill="currentColor" viewBox="0 0 16 16" {...props}><path d="M16 8.049c0-4.446-3.582-8.05-8-8.05S0 3.603 0 8.049c0 4.017 2.926 7.347 6.75 7.951v-5.625h-2.03V8.05H6.75V6.275c0-2.017 1.195-3.131 3.022-3.131.876 0 1.791.157 1.791.157v1.98h-1.009c-.993 0-1.303.621-1.303 1.258v1.51h2.218l-.354 2.326H9.25V16c3.824-.604 6.75-3.934 6.75-7.951z" /></svg>);
const InstagramIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg fill="currentColor" viewBox="0 0 16 16" {...props}><path d="M8 0C5.829 0 5.556.01 4.703.048 3.85.088 3.269.222 2.76.42a3.917 3.917 0 0 0-1.417.923A3.927 3.927 0 0 0 .42 2.76C.222 3.268.087 3.85.048 4.7.01 5.555 0 5.827 0 8.001c0 2.172.01 2.444.048 3.297.04.852.174 1.433.372 1.942.205.526.478.972.923 1.417.444.445.89.719 1.416.923.51.198 1.09.333 1.942.372C5.555 15.99 5.827 16 8 16s2.444-.01 3.298-.048c.851-.04 1.434-.174 1.943-.372a3.916 3.916 0 0 0 1.416-.923c.445-.445.718-.891.923-1.417.197-.509.332-1.09.372-1.942C15.99 10.445 16 10.173 16 8s-.01-2.445-.048-3.299c-.04-.851-.175-1.433-.372-1.941a3.926 3.926 0 0 0-.923-1.417A3.911 3.911 0 0 0 13.24.42c-.51-.198-1.092-.333-1.943-.372C10.443.01 10.172 0 7.998 0h.003zm-.717 1.442h.718c2.136 0 2.389.007 3.232.046.78.035 1.204.166 1.486.275.373.145.64.319.92.599.28.28.453.546.598.92.11.281.24.705.275 1.485.039.843.047 1.096.047 3.231s-.008 2.389-.047 3.232c-.035.78-.166 1.203-.275 1.485a2.47 2.47 0 0 1-.599.919c-.28.28-.546.453-.92.598-.28.11-.704.24-1.485.276-.843.038-1.096.047-3.232.047s-2.39-.009-3.233-.047c-.78-.036-1.203-.166-1.485-.276a2.478 2.478 0 0 1-.92-.598 2.48 2.48 0 0 1-.6-.92c-.109-.281-.24-.705-.275-1.485-.038-.843-.046-1.096-.046-3.233 0-2.136.008-2.388.046-3.231.036-.78.166-1.204.276-1.486.145-.373.319-.64.599-.92.28-.28.546-.453.92-.598.282-.11.705-.24 1.485-.276.738-.034 1.024-.044 2.515-.045v.002zm4.988 1.328a.96.96 0 1 0 0 1.92.96.96 0 0 0 0-1.92zm-4.27 1.122a4.109 4.109 0 1 0 0 8.217 4.109 4.109 0 0 0 0-8.217zm0 1.441a2.667 2.667 0 1 1 0 5.334 2.667 2.667 0 0 1 0-5.334z" /></svg>);
const TiktokIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg fill="currentColor" viewBox="0 0 16 16" {...props}><path d="M9 0h1.98c.144.715.54 1.617 1.235 2.512C12.895 3.389 13.797 4 15 4v2.05h-1.71c-.75.085-1.51.372-2.15.796-.64.424-1.14.99-1.415 1.63a.993.993 0 0 1-.22 1.055l-.12.12a.993.993 0 0 1-1.055.22c-.64-.276-1.207-.776-1.63-1.415-.423-.64-.71-1.4-.795-2.15H7V2h2V0zm7 4.95v2.05h-1.71A.993.993 0 0 1 12.3 6.02a.993.993 0 0 1-.22-1.055c.276-.64.776-1.207 1.416-1.63.423-.64.99-1.14 1.63-1.415a.993.993 0 0 1 1.055.22l.12.12c.276.276.357.69.22 1.055-.275.64-.776 1.207-1.415 1.63-.423.64-.99 1.14-1.63 1.415z" /></svg>);


const CONSULTATION_NEEDS = [
    'Chụp Ảnh Cưới',
    'Chụp Ảnh Gia Đình',
    'Chụp Ảnh Sinh Nhật',
    'Chụp Ảnh Baby',
    'Thuê Trang Phục',
    'Makeup',
    'Khác'
];

// --- SNOW EFFECT COMPONENT ---
const Snowfall: React.FC = () => {
    // Generate random snowflakes
    const snowflakes = useMemo(() => {
        return Array.from({ length: 50 }).map((_, i) => ({
            id: i,
            left: Math.random() * 100 + '%',
            animationDuration: Math.random() * 3 + 2 + 's', // 2-5s
            animationDelay: Math.random() * 5 + 's',
            opacity: Math.random() * 0.5 + 0.3,
            size: Math.random() * 5 + 5 + 'px'
        }));
    }, []);

    return (
        <div className="fixed inset-0 pointer-events-none z-[60] overflow-hidden" aria-hidden="true">
            <style>
                {`
                @keyframes snowfall {
                    0% { transform: translateY(-10vh) translateX(0); }
                    100% { transform: translateY(110vh) translateX(20px); }
                }
                `}
            </style>
            {snowflakes.map(flake => (
                <div
                    key={flake.id}
                    className="absolute bg-white rounded-full blur-[1px]"
                    style={{
                        left: flake.left,
                        top: -20,
                        width: flake.size,
                        height: flake.size,
                        opacity: flake.opacity,
                        animation: `snowfall ${flake.animationDuration} linear infinite`,
                        animationDelay: flake.animationDelay
                    }}
                ></div>
            ))}
        </div>
    );
};

// --- Sub-components Definitions ---

const RankBadge: React.FC<{ rank: string }> = ({ rank }) => {
    let color = 'bg-gray-100 text-gray-600 border-gray-200';
    if (rank === 'Bạc') color = 'bg-slate-100 text-slate-700 border-slate-300';
    if (rank === 'Vàng') color = 'bg-yellow-50 text-yellow-700 border-yellow-300';
    if (rank === 'Kim Cương') color = 'bg-purple-100 text-purple-700 border-purple-300';

    return (
        <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${color} uppercase tracking-wider flex items-center gap-1 w-fit`}>
            {rank === 'Kim Cương' && <span className="text-xs">💎</span>}
            {rank}
        </span>
    );
};

const LeadStatusBadge: React.FC<{ status?: 'New' | 'Processing' | 'Converted' | 'Cancelled' }> = ({ status }) => {
    let color = 'bg-gray-100 text-gray-600';
    let label = 'Mới';
    if (status === 'New') { color = 'bg-blue-100 text-blue-700 border-blue-200'; label = 'Mới tiếp nhận'; }
    else if (status === 'Processing') { color = 'bg-yellow-100 text-yellow-800 border-yellow-200'; label = 'Đang tư vấn'; }
    else if (status === 'Converted') { color = 'bg-green-100 text-green-800 border-green-200'; label = 'Đã chốt HĐ'; }
    else if (status === 'Cancelled') { color = 'bg-red-100 text-red-800 border-red-200'; label = 'Đã hủy'; }

    return <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${color}`}>{label}</span>;
}

const CustomerDetailModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    customer: CustomerProfile;
    contracts: Contract[];
    onSave: (updated: CustomerProfile) => void;
}> = ({ isOpen, onClose, customer, contracts, onSave }) => {
    // Basic implementation for viewing customer details (from previous context)
    // To save space and ensure functionality, providing minimal required structure
    const [editData, setEditData] = useState(customer);
    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => { setEditData(customer); }, [customer, isOpen]);
    if (!isOpen) return null;

    const handleSave = () => { onSave(editData); setIsEditing(false); };
    const inputClass = "block w-full p-2 border rounded-md text-sm bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 disabled:bg-gray-100";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-900 rounded-lg shadow-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
                <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-start bg-gray-50 dark:bg-gray-800">
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white">{customer.name}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
                </div>
                <div className="flex-grow p-6 overflow-y-auto">
                    <div className="space-y-4">
                        <div><label className="text-xs font-medium text-gray-500 uppercase block mb-1">Họ tên</label><input type="text" value={editData.name} onChange={e => setEditData({ ...editData, name: e.target.value })} className={inputClass} disabled={!isEditing} /></div>
                        <div><label className="text-xs font-medium text-gray-500 uppercase block mb-1">Số điện thoại</label><input type="text" value={editData.phone} className={inputClass} disabled title="SĐT là định danh, không thể sửa" /></div>
                        {!isEditing ? <button onClick={() => setIsEditing(true)} className="text-blue-600 underline text-sm">Sửa thông tin</button> : <div className="flex gap-2"><button onClick={handleSave} className="bg-blue-600 text-white px-3 py-1 rounded text-sm">Lưu</button><button onClick={() => setIsEditing(false)} className="bg-gray-200 px-3 py-1 rounded text-sm">Hủy</button></div>}
                    </div>
                </div>
            </div>
        </div>
    );
};

const CatalogCard: React.FC<{ catalog: CatalogItem }> = ({ catalog }) => {
    const handleViewPdf = (pdfUrl: string) => {
        if (pdfUrl.startsWith('http')) { window.open(pdfUrl, '_blank'); return; }
        // Simple base64 handler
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

const ServiceCard: React.FC<{ pkg: ComboPackage, onSelect: () => void, imageConfig: ImageConfig }> = ({ pkg, onSelect, imageConfig }) => {
    const renderDetailedEventBlock = (label: string, details: any) => {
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
                        <div className="flex-1"><p className="font-semibold text-gray-800">Buổi chụp Studio:</p><ul className="list-disc list-inside text-xs space-y-1 mt-1 text-gray-500"><li>{pkg.shootInfo.duration} giờ (Makeup + Chụp)</li><li>{pkg.shootInfo.concepts || 1} Concept</li><li>{pkg.shootInfo.costumes || 1} Trang phục</li></ul></div>
                    </div>
                    <div className="flex items-start gap-3 text-sm text-gray-600">
                        <div className="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center text-green-600 shrink-0 mt-0.5"><CheckBadgeIcon className="h-4 w-4" /></div>
                        <div className="flex-1"><p className="font-semibold text-gray-800">Sản phẩm nhận được:</p><ul className="list-disc list-inside text-xs space-y-1 mt-1 text-gray-500"><li>{pkg.productInfo.editedPhotos} Ảnh chỉnh sửa</li>{pkg.productInfo.includedPrints.map((p, idx) => (<li key={idx}>{p.quantity} x {p.name}</li>))}</ul></div>
                    </div>
                    {(pkg.eventDays?.engagement || pkg.eventDays?.wedding) && (
                        <div className="flex items-start gap-3 text-sm text-gray-600">
                            <div className="w-8 h-8 rounded-full bg-purple-50 flex items-center justify-center text-purple-600 shrink-0 mt-0.5"><SparklesIcon className="h-4 w-4" /></div>
                            <div className="flex-1"><p className="font-semibold text-gray-800">Quà tặng ngày tổ chức:</p><div className="text-gray-500">{renderDetailedEventBlock("Ngày Ăn Hỏi", pkg.eventDays.engagement)}{renderDetailedEventBlock("Ngày Cưới", pkg.eventDays.wedding)}</div></div>
                        </div>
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

const AlbumCard: React.FC<{ album: GalleryAlbum; onClick: () => void }> = ({ album, onClick }) => (
    <div className="group cursor-pointer break-inside-avoid mb-6" onClick={onClick}>
        <div className="relative rounded-2xl overflow-hidden shadow-md">
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors z-10 duration-300"></div>
            <img
                src={album.images[0] || 'https://via.placeholder.com/400x300?text=No+Image'}
                alt={album.name}
                className="w-full h-auto object-cover transform group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20">
                <h4 className="text-white font-bold text-sm truncate">{album.name}</h4>
                <div className="text-[10px] text-gray-300 mt-0.5 bg-white/20 backdrop-blur px-2 py-0.5 rounded w-fit">
                    {album.category}
                </div>
            </div>
        </div>
    </div>
);

const StaffCard: React.FC<{ staff: Staff }> = ({ staff }) => (
    <div className="group flex flex-col items-center text-center p-6 bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-500">
        <div className="relative w-28 h-28 mb-4">
            <img src={staff.avatarUrl} alt={staff.name} className="w-full h-full rounded-full object-cover border-4 border-white shadow-md relative z-10" />
        </div>
        <h5 className="font-bold text-lg text-gray-800">{staff.name}</h5>
        <p className="text-xs text-[var(--color-accent-600)] font-bold uppercase tracking-wider mt-1 mb-3 bg-[var(--color-accent-50)] px-2 py-1 rounded-md">{staff.team}</p>
    </div>
);

const CostumeCard: React.FC<{ item: InventoryItem }> = ({ item }) => (
    <div className="group relative bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-500 overflow-hidden border border-gray-100">
        <div className="aspect-[3/4] bg-gray-100 relative overflow-hidden">
            <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700" loading="lazy" />
        </div>
        <div className="p-4 relative z-20 bg-white">
            <h4 className="font-bold text-sm text-gray-800 truncate group-hover:text-[var(--color-accent-600)] transition-colors">{item.name}</h4>
        </div>
    </div>
);

// --- New Component: Print Product Detail Modal ---
const PrintProductDetailModal: React.FC<{
    product: PrintProduct | null;
    isOpen: boolean;
    onClose: () => void;
}> = ({ product, isOpen, onClose }) => {
    if (!product || !isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in-up" onClick={e => e.stopPropagation()}>
                <div className="relative aspect-[4/3] bg-gray-100">
                    <img
                        src={product.imageUrl || `https://picsum.photos/seed/${product.id}/600/400`}
                        alt={product.name}
                        className="w-full h-full object-cover"
                    />
                    <button onClick={onClose} className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors">
                        <XMarkIcon className="w-6 h-6" />
                    </button>
                </div>

                <div className="p-8">
                    <div className="mb-6">
                        <span className="inline-block px-3 py-1 mb-2 text-xs font-bold tracking-wider text-[var(--color-accent-600)] uppercase bg-[var(--color-accent-50)] rounded-full">
                            {product.group}
                        </span>
                        <h3 className="text-2xl font-bold text-gray-900 leading-tight mb-2">{product.name}</h3>
                    </div>

                    <div className="space-y-4 mb-8">
                        {(product.size || product.material) && (
                            <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 border border-gray-100">
                                <div className="p-2 bg-white rounded-full shadow-sm text-gray-500"><TshirtIcon className="h-5 w-5" /></div>
                                <div>
                                    <p className="text-xs text-gray-400 font-bold uppercase">Kích thước & Chất liệu</p>
                                    <p className="text-sm font-medium text-gray-700">{[product.size, product.material].filter(Boolean).join(' - ')}</p>
                                </div>
                            </div>
                        )}
                        {product.frame && (
                            <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 border border-gray-100">
                                <div className="p-2 bg-white rounded-full shadow-sm text-gray-500"><SparklesIcon className="h-5 w-5" /></div>
                                <div>
                                    <p className="text-xs text-gray-400 font-bold uppercase">Loại khung</p>
                                    <p className="text-sm font-medium text-gray-700">{product.frame}</p>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="flex items-center justify-between pt-6 border-t border-gray-100">
                        <div>
                            <p className="text-xs text-gray-400 font-bold uppercase">Giá niêm yết</p>
                            <p className="text-3xl font-bold text-[var(--color-accent-600)]">{product.salePrice.toLocaleString()} đ</p>
                        </div>
                        <button onClick={onClose} className="px-6 py-3 bg-gray-900 hover:bg-gray-800 text-white font-bold rounded-xl shadow-lg transition-transform hover:scale-105">
                            Đóng
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- New Component: Customer Showroom (Full Gallery) ---
const CustomerShowroom: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    initialGroup?: string;
    products: PrintProduct[];
}> = ({ isOpen, onClose, initialGroup, products }) => {
    const [selectedGroup, setSelectedGroup] = useState<string>(initialGroup || 'Tất cả');
    const [selectedSize, setSelectedSize] = useState<string>('Tất cả');
    const [searchQuery, setSearchQuery] = useState('');
    const [viewDetailProduct, setViewDetailProduct] = useState<PrintProduct | null>(null);

    // Reset filters when opening
    // Live Update: Sync viewDetailProduct
    useEffect(() => {
        if (viewDetailProduct) {
            const updated = products.find(p => p.id === viewDetailProduct.id);
            if (updated && updated !== viewDetailProduct) {
                setViewDetailProduct(updated);
            }
        }
    }, [products, viewDetailProduct]);

    useEffect(() => {
        if (isOpen) {
            setSelectedGroup(initialGroup || 'Tất cả');
            setSelectedSize('Tất cả');
            setSearchQuery('');
            setViewDetailProduct(null);
        }
    }, [isOpen, initialGroup]);

    if (!isOpen) return null;

    // Derived Data for Filters
    const groups = ['Tất cả', ...Array.from(new Set(products.map(p => normalizeGroupName(p.group || '')).filter(Boolean)))];
    const sizes = ['Tất cả', ...Array.from(new Set(products.map(p => p.size).filter(Boolean)))];

    // Filter Logic
    const filteredProducts = products.filter(p => {
        const matchesGroup = selectedGroup === 'Tất cả' || normalizeGroupName(p.group || '') === selectedGroup;
        const matchesSize = selectedSize === 'Tất cả' || p.size === selectedSize;
        const matchesSearch = !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesGroup && matchesSize && matchesSearch;
    });

    return (
        <div className="fixed inset-0 z-[80] bg-white flex flex-col animate-fade-in">
            {/* Header */}
            <div className="bg-white border-b border-gray-100 p-4 shadow-sm flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-4">
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                        <ArrowLeftIcon className="h-6 w-6 text-gray-600" />
                    </button>
                    <h2 className="text-xl font-bold text-gray-900">Phòng Trưng Bày</h2>
                </div>
                <div className="flex items-center gap-3">
                    <div className="relative hidden md:block">
                        <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Tìm kiếm sản phẩm..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            className="pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
                        />
                    </div>
                </div>
            </div>

            {/* Filters Bar */}
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-200 flex flex-wrap items-center gap-4 sticky top-[73px] z-10 overflow-x-auto">
                <div className="flex items-center gap-2">
                    <FunnelIcon className="h-5 w-5 text-gray-500" />
                    <span className="font-medium text-gray-700 text-sm">Bộ lọc:</span>
                </div>

                {/* Group Filter */}
                <select
                    value={selectedGroup}
                    onChange={e => setSelectedGroup(e.target.value)}
                    className="px-3 py-1.5 bg-white border border-gray-300 rounded-md text-sm focus:outline-none focus:border-blue-500"
                >
                    {groups.map(g => <option key={g} value={g}>{g}</option>)}
                </select>

                {/* Size Filter */}
                <select
                    value={selectedSize}
                    onChange={e => setSelectedSize(e.target.value)}
                    className="px-3 py-1.5 bg-white border border-gray-300 rounded-md text-sm focus:outline-none focus:border-blue-500"
                >
                    {sizes.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
            </div>

            {/* Product Grid */}
            <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
                <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                    {filteredProducts.map(product => (
                        <div
                            key={product.id}
                            onClick={() => setViewDetailProduct(product)}
                            className="bg-white rounded-xl shadow-sm hover:shadow-lg transition-all p-3 border border-gray-100 cursor-pointer group hover:-translate-y-1 duration-300 flex flex-col h-full"
                        >
                            <div className="aspect-[4/3] bg-gray-100 rounded-lg mb-3 overflow-hidden relative">
                                <img
                                    src={product.imageUrl || `https://picsum.photos/seed/${product.id}/400/300`}
                                    alt={product.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                                    <span className="bg-white/90 backdrop-blur text-gray-900 px-3 py-1.5 rounded-full text-xs font-bold shadow-lg transform scale-90 group-hover:scale-100 transition-all">
                                        Xem chi tiết
                                    </span>
                                </div>
                            </div>
                            <h4 className="font-bold text-gray-800 text-sm mb-1 line-clamp-2">{product.name}</h4>
                            <div className="mt-auto pt-2 border-t border-gray-50 text-xs text-gray-500">
                                {[product.size, product.material].filter(Boolean).join(' - ')}
                            </div>
                        </div>
                    ))}

                    {filteredProducts.length === 0 && (
                        <div className="col-span-full h-64 flex flex-col items-center justify-center text-gray-400">
                            <PhotoIcon className="h-12 w-12 mb-2 opacity-50" />
                            <p>Không tìm thấy sản phẩm nào phù hợp.</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Detail Modal (Reused) */}
            <PrintProductDetailModal
                product={viewDetailProduct}
                isOpen={!!viewDetailProduct}
                onClose={() => setViewDetailProduct(null)}
            />
        </div>
    );
};

// Updated Card: No Price, Clickable
const PrintProductCard: React.FC<{ product: PrintProduct; onClick: () => void }> = ({ product, onClick }) => (
    <div
        onClick={onClick}
        className="bg-white rounded-xl shadow-sm hover:shadow-xl transition-all p-4 border border-gray-100 flex flex-col h-full group cursor-pointer hover:-translate-y-1 duration-300"
    >
        <div className="aspect-[4/3] bg-gray-200 rounded-lg mb-4 overflow-hidden relative">
            <img src={product.imageUrl || `https://picsum.photos/seed/${product.id}/400/300`} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
            {/* Price Tag Removed */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                <span className="bg-white/90 backdrop-blur text-gray-900 px-4 py-2 rounded-full text-sm font-bold shadow-lg transform scale-90 group-hover:scale-100 transition-all">
                    Xem chi tiết
                </span>
            </div>
        </div>
        <h4 className="font-bold text-gray-800 text-sm mb-1 line-clamp-2 min-h-[2.5em] group-hover:text-[var(--color-accent-600)] transition-colors">{product.name}</h4>

        <div className="mt-auto space-y-1 pt-2 border-t border-gray-50 text-xs text-gray-500">
            {(product.size || product.material) && (
                <div className="flex items-start gap-1">
                    <span className="shrink-0 pt-0.5"><TshirtIcon className="h-3 w-3" /></span>
                    <span className="line-clamp-1">{[product.size, product.material].filter(Boolean).join(' - ')}</span>
                </div>
            )}
            {product.frame && (
                <div className="flex items-start gap-1">
                    <span className="shrink-0 pt-0.5"><SparklesIcon className="h-3 w-3" /></span>
                    <span className="line-clamp-1">{product.frame}</span>
                </div>
            )}
        </div>
    </div>
);

const TestimonialCard: React.FC<{ feedback: any }> = ({ feedback }) => (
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

const AddLeadModal: React.FC<{ isOpen: boolean; onClose: () => void; onSave: (lead: any) => void; }> = ({ isOpen, onClose, onSave }) => {
    const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [address, setAddress] = useState(''); const [source, setSource] = useState('Facebook'); const [facebookLink, setFacebookLink] = useState(''); const [need, setNeed] = useState('Chụp Ảnh Cưới'); const [notes, setNotes] = useState('');
    if (!isOpen) return null;
    const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (!name || !phone) { alert("Vui lòng nhập tên và SĐT"); return; } const fullNotes = `[Nhu cầu: ${need}] ${notes}`; onSave({ name, phone, address, source, facebookUrl: source === 'Facebook' ? facebookLink : undefined, notes: fullNotes, leadSourceDetail: need, leadStatus: 'New' }); onClose(); };
    const inputClass = "block w-full p-2 border rounded-md text-sm bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700";
    return (<div className="fixed inset-0 bg-black bg-opacity-60 z-[60] flex justify-center items-center p-4" onClick={onClose}><div className="bg-white dark:bg-gray-900 rounded-lg shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}><h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Thêm Khách hàng Tiềm năng (Lead)</h3><form onSubmit={handleSubmit} className="space-y-4"><div className="grid grid-cols-2 gap-4"><div className="col-span-2"><label className="block text-xs font-medium text-gray-500 uppercase mb-1">Họ tên *</label><input type="text" value={name} onChange={e => setName(e.target.value)} className={inputClass} required /></div><div className="col-span-1"><label className="block text-xs font-medium text-gray-500 uppercase mb-1">Số điện thoại *</label><input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className={inputClass} required /></div><div className="col-span-1"><label className="block text-xs font-medium text-gray-500 uppercase mb-1">Nhu cầu tư vấn</label><select value={need} onChange={e => setNeed(e.target.value)} className={inputClass}>{CONSULTATION_NEEDS.map(n => <option key={n} value={n}>{n}</option>)}</select></div></div><div><label className="block text-xs font-medium text-gray-500 uppercase mb-1">Địa chỉ</label><input type="text" value={address} onChange={e => setAddress(e.target.value)} className={inputClass} placeholder="Nhập địa chỉ..." /></div><div className="grid grid-cols-2 gap-4"><div className="col-span-1"><label className="block text-xs font-medium text-gray-500 uppercase mb-1">Nguồn</label><select value={source} onChange={e => setSource(e.target.value)} className={inputClass}><option value="Facebook">Facebook</option><option value="Zalo">Zalo</option><option value="Tiktok">Tiktok</option><option value="Trực tiếp">Trực tiếp</option><option value="Khác">Khác</option></select></div>{source === 'Facebook' && (<div className="col-span-1"><label className="block text-xs font-medium text-gray-500 uppercase mb-1">Link Facebook</label><input type="text" value={facebookLink} onChange={e => setFacebookLink(e.target.value)} className={inputClass} placeholder="https://..." /></div>)}</div><div><label className="block text-xs font-medium text-gray-500 uppercase mb-1">Ghi chú thêm</label><textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} className={inputClass} placeholder="Khách quan tâm gói nào, ghi chú đặc biệt..." /></div><div className="flex justify-end gap-3 pt-2"><button type="button" onClick={onClose} className="px-4 py-2 text-sm bg-gray-200 rounded hover:bg-gray-300">Hủy</button><button type="submit" className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">Lưu</button></div></form></div></div>);
}

const ConsultLeadModal: React.FC<{ isOpen: boolean; onClose: () => void; lead: CustomerProfile; onUpdate: (lead: CustomerProfile) => void; }> = ({ isOpen, onClose, lead, onUpdate }) => {
    return null;
}

const CreateContractModalWrapper: React.FC<{ isOpen: boolean; onClose: () => void; lead: CustomerProfile; onSave: (contract: Contract) => void; }> = ({ isOpen, onClose, lead, onSave }) => {
    if (!isOpen) return null;
    const initialCustomerData = { name: lead.name, phone: lead.phone, address: lead.address || '', source: lead.source as any, sourceDetail: lead.leadSourceDetail || '', };
    return (<div className="fixed inset-0 bg-black bg-opacity-80 z-[70] flex justify-center items-start p-4 overflow-y-auto" onClick={onClose}><div className="bg-app-bg rounded-lg shadow-2xl w-full max-w-6xl my-8 relative" onClick={e => e.stopPropagation()}><button onClick={onClose} className="absolute top-4 right-4 z-10 text-gray-500 hover:text-gray-800 text-2xl">&times;</button><div className="p-4"><CreateContractForm onSaveContract={(contract) => { onSave(contract); onClose(); }} setActivePage={() => { }} initialCustomerData={initialCustomerData} /></div></div></div>);
}

// --- Interfaces ---
interface CustomerOverviewProps {
    onBack?: () => void;
    onLoginClick?: () => void; // New prop
}

// --- Main Component ---
const CustomerOverview: React.FC<CustomerOverviewProps> = ({ onBack, onLoginClick }) => {
    const { studioInfo, customerViewConfig, printProducts, setPrintProducts, serviceCategories, hiddenServiceCategories } = useSettings();
    const { contracts, galleryAlbums, comboPackages, addLead, catalogs, updateContract, customers } = useContracts();
    const { staffList } = usePersonnel();
    const { inventoryItems } = useInventory();
    const { logout, isAuthenticated } = useAuth(); // Access auth state

    // State: View Management
    const [view, setView] = useState<'landing' | 'costumes' | 'concepts'>('landing');

    // Dynamic Categories
    const visibleCategories = useMemo(() => {
        return serviceCategories.filter(c => !hiddenServiceCategories.includes(c));
    }, [serviceCategories, hiddenServiceCategories]);

    // Tab States for Landing Page Sections
    const [activeServiceTab, setActiveServiceTab] = useState<string>('Cưới Studio');
    const [activeCollectionTab, setActiveCollectionTab] = useState('Váy Cưới');

    // NEW: Tab State for Concept Preview Section
    const [previewConceptCategory, setPreviewConceptCategory] = useState<string>('Cưới Studio');

    // Auto-switch tabs if hidden
    useEffect(() => {
        if (visibleCategories.length > 0) {
            if (!visibleCategories.includes(activeServiceTab)) {
                setActiveServiceTab(visibleCategories[0]);
            }
            if (!visibleCategories.includes(previewConceptCategory)) {
                setPreviewConceptCategory(visibleCategories[0]);
            }
        }
    }, [visibleCategories, activeServiceTab, previewConceptCategory]);

    // Lookup Modal State
    const [isLookupModalOpen, setIsLookupModalOpen] = useState(false);
    const [foundContract, setFoundContract] = useState<Contract | null>(null);
    const [phoneNumber, setPhoneNumber] = useState('');
    const [contractId, setContractId] = useState('');
    const [searchError, setSearchError] = useState<string | null>(null);

    const [slideshowAlbum, setSlideshowAlbum] = useState<GalleryAlbum | null>(null);

    // Product Detail Modal State
    const [selectedProduct, setSelectedProduct] = useState<PrintProduct | null>(null);

    // Showroom State
    const [showShowroom, setShowShowroom] = useState(false);
    const [showroomInitialGroup, setShowroomInitialGroup] = useState<string | undefined>(undefined);

    // Auto-fix Data Logic (Bọc -> bọc)


    // Logic to open showroom
    const handleOpenShowroom = (group?: string) => {
        setShowroomInitialGroup(group);
        setShowroom(true);
    };

    // Live Update: Sync selectedProduct with printProducts changes
    useEffect(() => {
        if (selectedProduct) {
            const updated = printProducts.find(p => p.id === selectedProduct.id);
            if (updated && updated !== selectedProduct) {
                setSelectedProduct(updated);
            }
        }
    }, [printProducts, selectedProduct]);

    // Internal Showroom Live Update Logic (Injecting into CustomerShowroom is tricky if it's defined outside)
    // I will move this logic into CustomerShowroom component definition if possible, or pass it down.
    // Since CustomerShowroom is defined in this file, I can edit it.

    // Contact Form State
    const [contactName, setContactName] = useState('');
    const [contactPhone, setContactPhone] = useState('');
    const [contactService, setContactService] = useState('');
    const [contactMessage, setContactMessage] = useState('');
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [submittedName, setSubmittedName] = useState('');

    const availableGroups = useMemo(() => {
        const groups = Array.from(new Set(printProducts.map(p => normalizeGroupName(p.group || '')).filter(Boolean))) as string[];
        // Ensure our priority groups are at the top if they exist
        const priority = ['Ảnh Phóng', 'Ảnh Để Bàn', 'Ảnh Treo Tường', 'Ảnh In Thường']; // Normalized Priorities

        // Sort: Priority groups first, then others
        return groups.sort((a, b) => {
            const idxA = priority.indexOf(a); // Exact match since both are normalized
            const idxB = priority.indexOf(b);
            if (idxA !== -1 && idxB !== -1) return idxA - idxB;
            if (idxA !== -1) return -1;
            if (idxB !== -1) return 1;
            return a.localeCompare(b);
        });
    }, [printProducts]);

    // Data Filtering
    const visiblePackages = useMemo(() => {
        return comboPackages.filter(p => p.category === activeServiceTab);
    }, [comboPackages, activeServiceTab]);

    const costumeCollections = useMemo(() => {
        return inventoryItems.filter(item => {
            if (item.category !== 'Trang phục' && item.category !== 'Phụ kiện') return false;
            if (item.variants.every(v => v.status === 'Loại bỏ')) return false;

            if (activeCollectionTab === 'Váy Cưới') return item.subCategory === 'Váy';
            if (activeCollectionTab === 'Vest Nam') return item.subCategory === 'Vest';
            if (activeCollectionTab === 'Áo Dài') return item.subCategory === 'Áo dài';
            if (activeCollectionTab === 'Phụ Kiện') return item.category === 'Phụ kiện';
            return false;
        }).sort((a, b) => b.rentalPrice - a.rentalPrice).slice(0, 8);
    }, [inventoryItems, activeCollectionTab]);

    // PREVIEW CONCEPTS for Landing Page (Filtered by new tab state)
    const previewConcepts = useMemo(() => {
        return galleryAlbums.filter(a => {
            if (a.status !== 'published') return false;
            return a.category === previewConceptCategory;
        }).slice(0, 8); // Limit to 8 items for preview
    }, [galleryAlbums, previewConceptCategory]);

    const featuredStaff = useMemo(() => staffList.filter(s => ['Photo', 'Makeup', 'Lễ Tân'].includes(s.team)).slice(0, 8), [staffList]);
    const realFeedbacks = useMemo(() => contracts.filter(c => c.feedback && c.feedback.rating >= 4 && c.feedback.comment).map(c => ({ name: c.customerInfo.name, rating: c.feedback!.rating, comment: c.feedback!.comment, date: c.feedback!.date })).slice(0, 6), [contracts]);
    // const photoProductGroups = ['Ảnh Phóng', 'Ảnh để bàn', 'Ảnh treo tường', 'Ảnh in thường'];

    // Handlers
    const scrollTo = (id: string) => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setSearchError(null);

        const cleanPhone = phoneNumber.trim();
        const cleanContractId = contractId.trim();

        if (!cleanPhone || !validatePhoneNumber(cleanPhone)) {
            setSearchError("Số điện thoại không hợp lệ (cần 10-12 số).");
            return;
        }

        if (!cleanContractId) {
            setSearchError("Vui lòng nhập mã hợp đồng.");
            return;
        }

        const contractById = contracts.find(c =>
            c.id.toLowerCase() === cleanContractId.toLowerCase()
        );

        if (!contractById) {
            setSearchError('Mã số hợp đồng không tồn tại hoặc không đúng.');
            return;
        }

        if (contractById.customerInfo.phone !== cleanPhone) {
            setSearchError('SĐT không tồn tại hoặc không đúng so với thông tin đăng ký của hợp đồng này.');
            return;
        }

        setFoundContract(contractById);
        setIsLookupModalOpen(false);
    };

    const handleUpdateContract = (updatedContract: Contract) => {
        updateContract(updatedContract);
        setFoundContract(updatedContract);
    };

    const handleContactSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!contactName || !contactPhone) {
            alert("Vui lòng điền Họ tên và Số điện thoại để chúng tôi liên hệ.");
            return;
        }

        const phoneError = getPhoneValidationError(contactPhone);
        if (phoneError) {
            alert(phoneError);
            return;
        }

        if (!contactService) {
            alert("Vui lòng lựa chọn dịch vụ bạn quan tâm.");
            return;
        }

        const fullNotes = `[Quan tâm: ${contactService}] ${contactMessage}`;

        addLead({
            name: contactName,
            phone: contactPhone,
            source: 'Website',
            leadSourceDetail: '',
            notes: fullNotes,
            address: '',
        });

        setSubmittedName(contactName);
        setShowSuccessModal(true);
        setContactName('');
        setContactPhone('');
        setContactService('');
        setContactMessage('');
    };

    if (foundContract) {
        return (
            <div className="min-h-screen bg-slate-200 pb-20 font-sans animate-fade-in">
                <div className="bg-white shadow-md sticky top-0 z-20">
                    <div className="max-w-3xl mx-auto px-4 py-4 flex justify-between items-center">
                        <div className="flex items-center gap-3">
                            <button onClick={() => setFoundContract(null)} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
                                <ChevronLeftIcon className="h-6 w-6 text-gray-600" />
                            </button>
                            <div>
                                <h2 className="font-bold text-gray-800 text-lg">{studioInfo.name}</h2>
                                <p className="text-xs text-gray-500">Hợp đồng số: {foundContract.id}</p>
                            </div>
                        </div>
                        <button onClick={() => setFoundContract(null)} className="text-sm text-red-500 font-bold hover:bg-red-50 px-3 py-1 rounded-full transition-colors">Thoát</button>
                    </div>
                </div>

                <div className="max-w-3xl mx-auto p-4 space-y-6 mt-4">
                    <CustomerContractTimeline contract={foundContract} onUpdateContract={handleUpdateContract} />
                </div>
            </div>
        );
    }

    // --- Routing based on View State ---
    if (view === 'costumes') {
        return <CustomerCostumeGallery onBack={() => setView('landing')} />;
    }

    if (view === 'concepts') {
        return <CustomerConceptGallery onBack={() => setView('landing')} />;
    }

    // Default Images (Fallback)
    const defaultHeroImage = customerViewConfig.imageUrl || 'https://images.unsplash.com/photo-1511285560982-1351cdeb9821?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80';
    const defaultAboutImage = customerViewConfig.aboutImageUrl || 'https://images.unsplash.com/photo-1554048612-387768052bf7?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80';
    const defaultServiceCardConfig = customerViewConfig.serviceCardConfig || {
        imageUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80',
        position: { x: 50, y: 50 },
        zoom: 100
    };


    return (
        <div className="min-h-screen flex flex-col font-sans text-gray-800 bg-white scroll-smooth relative overflow-x-hidden">
            {/* Snowfall Effect */}
            {customerViewConfig.enableSnowEffect && <Snowfall />}

            {showSuccessModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md text-center relative transform transition-all scale-100">
                        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce">
                            <span className="text-4xl">🎉</span>
                        </div>
                        <h3 className="text-2xl font-bold text-gray-800 mb-4">Đăng ký thành công!</h3>
                        <p className="text-gray-600 mb-8 leading-relaxed">
                            Cảm ơn <strong>{submittedName}</strong> đã tin tưởng lựa chọn {studioInfo.name}! ❤️<br /><br />
                            Thông tin của bạn đã được ghi nhận. Đội ngũ tư vấn viên sẽ liên hệ lại trong ít phút nữa. Bạn nhớ để ý điện thoại nhé! 🌟
                        </p>
                        <button onClick={() => setShowSuccessModal(false)} className="w-full py-3 bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white rounded-xl font-bold shadow-lg transition-transform hover:scale-105">Tuyệt vời!</button>
                    </div>
                </div>
            )}

            {/* Header Navigation */}
            <header className="fixed top-0 w-full z-50 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-sm transition-all duration-300">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex justify-between items-center">
                    {/* Logo & Main Nav Group */}
                    <div className="flex items-center gap-6 lg:gap-10">
                        <div className="text-2xl font-bold text-gray-900 tracking-widest cursor-pointer font-serif flex items-center whitespace-nowrap" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                            {studioInfo.name}
                        </div>

                        {/* Navigation Links - Single Row */}
                        <nav className="hidden lg:flex items-center gap-2 text-sm font-medium text-gray-600">
                            <button onClick={() => scrollTo('about')} className="px-4 py-2 rounded-full hover:bg-gray-100 hover:text-[var(--color-accent-600)] transition-all duration-200 whitespace-nowrap">Về chúng tôi</button>
                            <button onClick={() => scrollTo('services')} className="px-4 py-2 rounded-full hover:bg-gray-100 hover:text-[var(--color-accent-600)] transition-all duration-200 whitespace-nowrap">Bảng giá</button>
                            <button onClick={() => scrollTo('products')} className="px-4 py-2 rounded-full hover:bg-gray-100 hover:text-[var(--color-accent-600)] transition-all duration-200 whitespace-nowrap">Sản phẩm</button>
                            <button onClick={() => scrollTo('collections')} className="px-4 py-2 rounded-full hover:bg-gray-100 hover:text-[var(--color-accent-600)] transition-all duration-200 whitespace-nowrap">Bộ sưu tập</button>
                            <button onClick={() => scrollTo('concepts')} className="px-4 py-2 rounded-full hover:bg-gray-100 hover:text-[var(--color-accent-600)] transition-all duration-200 whitespace-nowrap">Concept</button>
                        </nav>
                    </div>

                    {/* Separator for clarity (Optional visual aid, but spacing is better) */}

                    {/* Action Buttons Group */}
                    <div className="flex items-center gap-3">
                        {/* 1. Đăng ký Tư vấn */}
                        <button
                            onClick={() => scrollTo('contact')}
                            className="hidden md:block px-6 py-2.5 bg-[var(--color-accent-600)] text-white rounded-full font-bold text-sm shadow-md hover:bg-[var(--color-accent-700)] hover:shadow-lg transition-all transform hover:-translate-y-0.5 whitespace-nowrap"
                        >
                            Đăng ký Tư vấn
                        </button>

                        {/* 2. Tra cứu HĐ */}
                        <button
                            onClick={() => { setIsLookupModalOpen(true); setSearchError(null); }}
                            className="hidden sm:flex items-center gap-2 px-5 py-2.5 rounded-full bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 transition-all duration-200 text-sm font-bold whitespace-nowrap"
                        >
                            <SearchIcon className="h-4 w-4" /> <span>Tra cứu HĐ</span>
                        </button>

                        {/* Divider */}
                        <div className="h-8 w-px bg-gray-200 mx-1 hidden sm:block"></div>

                        {/* 3. Đăng nhập / Thoát - PINK BUTTON */}
                        {isAuthenticated ? (
                            <button
                                onClick={logout}
                                className="px-6 py-2.5 rounded-full bg-red-50 text-red-600 font-bold text-sm hover:bg-red-100 border border-red-100 transition-all duration-200 whitespace-nowrap"
                            >
                                Thoát
                            </button>
                        ) : (
                            <button
                                onClick={onLoginClick}
                                className="flex items-center gap-2 px-6 py-2.5 rounded-full font-bold text-sm shadow-md hover:shadow-lg transition-all transform hover:-translate-y-0.5 text-white bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 whitespace-nowrap"
                            >
                                Đăng nhập
                            </button>
                        )}
                    </div>
                </div>
            </header>

            {/* Hero Section */}
            <section
                className="relative h-screen min-h-[600px] flex items-center justify-center bg-cover bg-center overflow-hidden"
                style={!customerViewConfig.homeVideoUrl ? {
                    backgroundImage: `url('${defaultHeroImage}')`,
                    backgroundPosition: `${customerViewConfig.position.x}% ${customerViewConfig.position.y}%`,
                    backgroundSize: `${customerViewConfig.zoom}%`,
                } : undefined}
            >
                {/* Video Background Support */}
                {customerViewConfig.homeVideoUrl ? (
                    <div className="absolute inset-0 z-0 select-none pointer-events-none">
                        <iframe
                            className="w-full h-full object-cover scale-125" // Scale up to hide controls if needed
                            src={`${customerViewConfig.homeVideoUrl}?autoplay=1&mute=1&loop=1&controls=0&showinfo=0&rel=0&playlist=${customerViewConfig.homeVideoUrl.split('/').pop()}`}
                            title="Hero Video"
                            allow="autoplay; encrypted-media"
                            frameBorder="0"
                        />
                        {/* Overlay to prevent clicking video */}
                        <div className="absolute inset-0 bg-transparent" />
                    </div>
                ) : (
                    <div className="absolute inset-0 bg-black/40"></div>
                )}

                {/* Visual Editor Content Rendering */}
                {customerViewConfig.homeSloganStyle ? (
                    <div
                        className="absolute z-10 p-4"
                        style={{
                            top: `${customerViewConfig.homeSloganStyle.top}%`,
                            left: `${customerViewConfig.homeSloganStyle.left}%`,
                            transform: 'translate(-50%, -50%)',
                            color: customerViewConfig.homeSloganStyle.color,
                            textAlign: customerViewConfig.homeSloganStyle.textAlign as any,
                            width: '80%', // Container width to allow centering
                            maxWidth: '1200px'
                        }}
                    >
                        <h1
                            className="font-bold mb-4 tracking-tight leading-tight"
                            style={{
                                fontSize: customerViewConfig.homeSloganStyle.fontSize,
                                fontFamily: customerViewConfig.homeSloganStyle.fontFamily === 'serif' ? 'Playfair Display, serif' : 'Inter, sans-serif',
                                textShadow: customerViewConfig.homeSloganStyle.textShadow === 'none' ? 'none' : '2px 2px 4px rgba(0,0,0,0.8)'
                            }}
                        >
                            {customerViewConfig.homeSlogan || 'Slogan Mặc Định'}
                        </h1>

                        {customerViewConfig.homeDescription && (
                            <p className="text-xl md:text-2xl font-light text-white/90 mb-8 max-w-3xl mx-auto drop-shadow-md whitespace-pre-line leading-relaxed">
                                {customerViewConfig.homeDescription}
                            </p>
                        )}

                        <div className={`flex flex-col sm:flex-row gap-4 mt-8 ${customerViewConfig.homeSloganStyle.textAlign === 'center' ? 'justify-center' : customerViewConfig.homeSloganStyle.textAlign === 'right' ? 'justify-end' : 'justify-start'}`}>
                            <button onClick={() => scrollTo('services')} className="px-8 py-3 bg-white text-gray-900 font-bold rounded-full shadow-xl hover:bg-gray-100 transition transform hover:scale-105">Xem Bảng Giá</button>
                            <button onClick={() => scrollTo('contact')} className="px-8 py-3 bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white font-bold rounded-full shadow-xl transition transform hover:scale-105 border border-[var(--color-accent-500)]">Nhận Ưu Đãi</button>
                        </div>
                    </div>
                ) : (
                    // FALLBACK LEGACY RENDER (If no new config exists)
                    <div className="relative z-10 text-center text-white px-4 animate-fade-in-up max-w-5xl mx-auto mt-16">
                        <p className="text-lg md:text-xl font-light tracking-[0.3em] uppercase mb-4 text-gray-200">Welcome to</p>
                        <h1 className="text-6xl md:text-8xl font-bold mb-6 tracking-tight drop-shadow-2xl font-serif">{studioInfo.name}</h1>
                        <p className="text-xl md:text-3xl font-light italic text-gray-100 mb-10 max-w-4xl mx-auto leading-relaxed drop-shadow-md">
                            "{customerViewConfig.homeSlogan || 'Chuẩn từng nếp váy, đẹp từng góc hình'}"
                        </p>

                        <div className="flex flex-col sm:flex-row gap-4 justify-center">
                            <button onClick={() => scrollTo('services')} className="px-8 py-4 bg-white text-gray-900 font-bold rounded-full shadow-2xl hover:bg-gray-100 transition transform hover:scale-105">Xem Bảng Giá</button>
                            <button onClick={() => scrollTo('contact')} className="px-8 py-4 bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white font-bold rounded-full shadow-2xl transition transform hover:scale-105 border border-[var(--color-accent-500)]">Nhận Ưu Đãi Ngay</button>
                        </div>
                    </div>
                )}

                <div className="absolute bottom-10 animate-bounce cursor-pointer z-20" onClick={() => scrollTo('about')}>
                    <svg className="w-10 h-10 text-white/70" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
                </div>
            </section>

            {/* Optional Edu Content from Home Config */}
            {customerViewConfig.homeEduContent && (
                <div className="bg-gray-900 text-white py-8 px-4 text-center">
                    <p className="text-lg italic font-light max-w-4xl mx-auto opacity-90">"{customerViewConfig.homeEduContent}"</p>
                </div>
            )}

            {/* About Us */}
            <section id="about" className="py-24 bg-white">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                        <div className="space-y-6">
                            <span className="text-[var(--color-accent-600)] font-bold tracking-wider uppercase text-sm">Về chúng tôi</span>
                            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 font-serif leading-tight">{customerViewConfig.aboutTitle || <>Chuyên nghiệp,<br />Tận tâm & Sáng tạo</>}</h2>
                            <p className="text-gray-600 leading-relaxed text-lg">
                                {customerViewConfig.aboutContent || `Tại ${studioInfo.name}, chúng tôi tin rằng mỗi bức ảnh là một câu chuyện. Với đội ngũ nhiếp ảnh gia và chuyên gia trang điểm hàng đầu, chúng tôi cam kết mang đến cho bạn không chỉ là những bức hình đẹp, mà là trải nghiệm dịch vụ đẳng cấp và những kỷ niệm vô giá.`}
                            </p>
                            <div className="grid grid-cols-2 gap-8 pt-4">
                                <div><h4 className="text-4xl font-bold text-gray-900 mb-1">5000+</h4><p className="text-gray-500">Khách hàng hài lòng</p></div>
                                <div><h4 className="text-4xl font-bold text-gray-900 mb-1">10+</h4><p className="text-gray-500">Năm kinh nghiệm</p></div>
                            </div>
                            <button onClick={() => scrollTo('team')} className="inline-flex items-center text-[var(--color-accent-600)] font-bold hover:underline mt-4">Gặp gỡ Đội ngũ &rarr;</button>
                        </div>
                        <div className="relative">
                            <div className="absolute -top-4 -left-4 w-24 h-24 bg-[var(--color-accent-100)] rounded-full z-0"></div>
                            <div className="absolute -bottom-4 -right-4 w-32 h-32 bg-blue-100 rounded-full z-0"></div>
                            <img
                                src={defaultAboutImage}
                                alt="Studio Team"
                                className="rounded-2xl shadow-2xl relative z-10 transform hover:scale-[1.02] transition duration-500 w-full object-cover h-[500px]"
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* EKIP Section */}
            <section id="team" className="py-24 bg-gray-50">
                <div className="max-w-7xl mx-auto px-6 text-center mb-16">
                    <span className="text-[var(--color-accent-600)] font-bold tracking-wider uppercase text-sm">Đội ngũ chuyên gia</span>
                    <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mt-2 font-serif">{customerViewConfig.teamTitle || 'Gặp gỡ EKIP Sáng tạo'}</h2>
                </div>
                <div className="max-w-7xl mx-auto px-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                        {featuredStaff.map(staff => (
                            <StaffCard key={staff.id} staff={staff} />
                        ))}
                    </div>
                </div>
            </section>

            {/* Services Pricing */}
            <section id="services" className="py-24 bg-white">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 font-serif">{customerViewConfig.pricingTitle || 'Bảng Giá Dịch Vụ Nổi Bật'}</h2>
                        <p className="text-gray-600 max-w-2xl mx-auto">{customerViewConfig.pricingSubtitle || 'Lựa chọn gói chụp phù hợp nhất với nhu cầu của bạn. Tất cả các gói đều được cam kết chất lượng và không phát sinh chi phí ẩn.'}</p>
                    </div>

                    <div className="flex flex-wrap justify-center gap-3 mb-10">
                        {visibleCategories.map(cat => (
                            <button
                                key={cat}
                                onClick={() => setActiveServiceTab(cat)}
                                className={`px-6 py-2.5 rounded-full text-sm font-bold transition-all duration-300 ${activeServiceTab === cat
                                    ? 'bg-[var(--color-accent-600)] text-white shadow-lg transform scale-105'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                    }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                    {visiblePackages.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 animate-fade-in">
                            {visiblePackages.map(pkg => (
                                <ServiceCard
                                    key={pkg.id}
                                    pkg={pkg}
                                    imageConfig={defaultServiceCardConfig}
                                    onSelect={() => {
                                        setContactService(pkg.name);
                                        setContactMessage(`Tôi quan tâm đến gói ${pkg.name} (${pkg.salePrice.toLocaleString()}đ)`);
                                        scrollTo('contact');
                                    }}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-10 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                            <p className="text-gray-500 italic">Hiện tại chưa có gói chụp nào trong danh mục này.</p>
                        </div>
                    )}

                    <div className="text-center mt-12">
                        <p className="text-gray-500 italic">Liên hệ để được tư vấn gói chụp thiết kế riêng theo nhu cầu!</p>
                    </div>
                </div>
            </section>

            {/* Print Product Modal */}
            <PrintProductDetailModal
                product={selectedProduct}
                isOpen={!!selectedProduct}
                onClose={() => setSelectedProduct(null)}
            />

            {/* Customer Showroom (Full View) */}
            <CustomerShowroom
                isOpen={showShowroom}
                onClose={() => setShowShowroom(false)}
                initialGroup={showroomInitialGroup}
                products={printProducts} // Pass all products to Showroom
            />

            {/* Photo Products Section */}
            <section id="products" className="py-24 bg-gray-50 border-t border-gray-100">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 font-serif">{customerViewConfig.productsTitle || 'Sản Phẩm Ảnh Cao Cấp'}</h2>
                        <p className="text-gray-600 max-w-2xl mx-auto">{customerViewConfig.productsSubtitle || 'Chất lượng in ấn sắc nét, bền đẹp theo thời gian. Đa dạng mẫu mã khung và chất liệu.'}</p>
                    </div>

                    {catalogs && catalogs.length > 0 && (
                        <div className="mb-12 p-6 bg-blue-50 rounded-xl border border-blue-100">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-2 bg-blue-100 text-blue-600 rounded-lg"><DocumentTextIcon className="h-6 w-6" /></div>
                                <h4 className="text-lg font-bold text-blue-800">Tài liệu & Báo giá (PDF)</h4>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                {catalogs.map(catalog => (
                                    <CatalogCard key={catalog.id} catalog={catalog} />
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="space-y-12">
                        {availableGroups.map(group => {
                            const productsInGroup = printProducts.filter(p => normalizeGroupName(p.group || '') === group);
                            if (productsInGroup.length === 0) return null;
                            const displayedProducts = productsInGroup.slice(0, 4);

                            return (
                                <div key={group}>
                                    <div className="flex items-center justify-between mb-4 border-l-4 border-[var(--color-accent-500)] pl-3">
                                        <h4 className="text-xl font-bold text-app-primary">{group}</h4>
                                        {productsInGroup.length > 4 && (
                                            <button
                                                onClick={() => handleOpenShowroom(group)}
                                                className="text-sm font-bold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1"
                                            >
                                                Xem tất cả ({productsInGroup.length}) <ArrowRightIcon className="h-4 w-4" />
                                            </button>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        {displayedProducts.map(product => (
                                            <PrintProductCard
                                                key={product.id}
                                                product={product}
                                                onClick={() => setSelectedProduct(product)}
                                            />
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Costume Collections */}
            <section id="collections" className="py-24 bg-white">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 font-serif">Bộ Sưu Tập Trang Phục</h2>
                        <p className="text-gray-600 max-w-2xl mx-auto">Hơn 500 mẫu váy cưới, áo dài và vest nam thời thượng được cập nhật liên tục.</p>
                    </div>

                    <div className="flex flex-wrap justify-center gap-3 mb-10">
                        {['Váy Cưới', 'Vest Nam', 'Áo Dài', 'Phụ Kiện'].map(col => (
                            <button
                                key={col}
                                onClick={() => setActiveCollectionTab(col)}
                                className={`px-6 py-2.5 rounded-full text-sm font-bold transition-all duration-300 ${activeCollectionTab === col
                                    ? 'bg-gray-900 text-white shadow-lg transform scale-105'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                    }`}
                            >
                                {col}
                            </button>
                        ))}
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6 animate-fade-in">
                        {costumeCollections.length > 0 ? costumeCollections.map(item => (
                            <CostumeCard key={item.id} item={item} />
                        )) : (
                            <div className="col-span-4 text-center py-10 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                                <p className="text-gray-500 italic">Đang cập nhật bộ sưu tập {activeCollectionTab}.</p>
                            </div>
                        )}
                    </div>

                    <div className="text-center mt-8">
                        <button onClick={() => setView('costumes')} className="px-8 py-3 bg-[var(--color-accent-600)] text-white font-bold rounded-full shadow-lg hover:bg-[var(--color-accent-700)] transition">Xem Toàn Bộ Kho Đồ Online</button>
                    </div>
                </div>
            </section>

            {/* Concepts & Makeup - UPDATED: TABBED INTERFACE */}
            <section id="concepts" className="py-24 bg-gray-900 text-white overflow-hidden">
                <div className="max-w-7xl mx-auto px-6 mb-12 text-center">
                    <h2 className="text-3xl md:text-4xl font-bold mb-2 font-serif">Thư viện Concept & Layout Makeup</h2>
                    <p className="text-gray-400">Khám phá những phong cách chụp ảnh và trang điểm mới nhất</p>
                </div>

                <div className="max-w-7xl mx-auto px-6">
                    {/* Category Tabs */}
                    <div className="flex flex-wrap justify-center gap-3 mb-10">
                        {visibleCategories.map(cat => (
                            <button
                                key={cat}
                                onClick={() => setPreviewConceptCategory(cat)}
                                className={`px-5 py-2 rounded-full text-xs font-bold transition-all duration-300 border ${previewConceptCategory === cat
                                    ? 'bg-yellow-500 text-black border-yellow-500 shadow-md transform scale-105'
                                    : 'bg-transparent text-gray-300 border-gray-600 hover:border-gray-400 hover:text-white'
                                    }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                    {/* Preview Grid */}
                    {previewConcepts.length > 0 ? (
                        <div className="columns-2 md:columns-4 gap-4 space-y-4 animate-fade-in">
                            {previewConcepts.map((album) => (
                                <div key={album.id} className="break-inside-avoid">
                                    <AlbumCard album={album} onClick={() => setSlideshowAlbum(album)} />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-12 border-2 border-dashed border-gray-700 rounded-xl bg-white/5">
                            <p className="text-gray-400 italic">Chưa có concept nào trong nhóm này.</p>
                        </div>
                    )}

                    <div className="text-center mt-12">
                        <button
                            onClick={() => setView('concepts')}
                            className="px-8 py-3 bg-white text-gray-900 font-bold rounded-full shadow-lg hover:bg-gray-100 transition transform hover:scale-105 flex items-center gap-2 mx-auto"
                        >
                            <SparklesIcon className="h-5 w-5 text-yellow-600" />
                            Xem Toàn Bộ Bộ Sưu Tập
                        </button>
                    </div>
                </div>
            </section>

            {/* Testimonials */}
            <section className="py-24 bg-white">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 font-serif">Khách hàng nói gì về chúng tôi?</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {realFeedbacks.map((fb, idx) => (
                            <TestimonialCard key={idx} feedback={fb} />
                        ))}
                        {realFeedbacks.length === 0 && (
                            <div className="col-span-3 text-center text-gray-400 italic">Chưa có đánh giá nào được hiển thị.</div>
                        )}
                    </div>
                </div>
            </section>

            {/* Contact Section */}
            <section id="contact" className="py-24 bg-white">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="bg-[var(--color-accent-50)] rounded-3xl p-8 md:p-16 shadow-inner border border-[var(--color-accent-100)]">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                            <div>
                                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">Liên Hệ & Đăng Ký Tư Vấn</h2>
                                <p className="text-gray-600 mb-8 text-lg">Đừng ngần ngại chia sẻ những ý tưởng của bạn. Đội ngũ {studioInfo.name} luôn sẵn sàng lắng nghe và hiện thực hóa giấc mơ của bạn.</p>
                                <div className="space-y-6 mb-8">
                                    {/* Address */}
                                    <div className="flex items-start gap-4">
                                        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm text-[var(--color-accent-600)]"><MapPinIcon className="h-6 w-6" /></div>
                                        <div>
                                            <h5 className="font-bold text-gray-800 text-lg">Địa chỉ Studio</h5>
                                            <a
                                                href={studioInfo.googleMapLink || '#'}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className={`text-gray-600 ${studioInfo.googleMapLink ? 'hover:text-[var(--color-accent-600)] hover:underline' : ''}`}
                                            >
                                                {studioInfo.address}
                                            </a>
                                        </div>
                                    </div>
                                    {/* Hotline */}
                                    <div className="flex items-start gap-4">
                                        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm text-[var(--color-accent-600)]"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg></div>
                                        <div>
                                            <h5 className="font-bold text-gray-800 text-lg">Hotline</h5>
                                            <a
                                                href={`tel:${studioInfo.phone}`}
                                                className="text-gray-600 hover:text-[var(--color-accent-600)] hover:underline"
                                            >
                                                {studioInfo.phone}
                                            </a>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="bg-white p-8 md:p-10 rounded-2xl shadow-xl">
                                <h3 className="text-2xl font-bold text-gray-800 mb-6">Đăng ký ngay</h3>
                                <form className="space-y-5" onSubmit={handleContactSubmit}>
                                    <div className="space-y-2">
                                        <label htmlFor="ho_ten" className="block text-sm font-medium text-gray-600">Họ tên của bạn</label>
                                        <input id="ho_ten" type="text" placeholder="Nhập họ tên" className="w-full p-4 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[var(--color-accent-500)] outline-none bg-gray-50" value={contactName} onChange={(e) => setContactName(e.target.value)} required />
                                    </div>
                                    <div className="space-y-2">
                                        <label htmlFor="so_dien_thoai" className="block text-sm font-medium text-gray-600">Số điện thoại</label>
                                        <input id="so_dien_thoai" type="tel" placeholder="Nhập số điện thoại" className="w-full p-4 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[var(--color-accent-500)] outline-none bg-gray-50" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} required />
                                    </div>
                                    <div className="space-y-2">
                                        <label htmlFor="dich_vu_quan_tam" className="block text-sm font-medium text-gray-600">Quan tâm dịch vụ nào?</label>
                                        <select id="dich_vu_quan_tam" className="w-full p-4 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[var(--color-accent-500)] outline-none bg-gray-50 text-gray-500" value={contactService} onChange={(e) => setContactService(e.target.value)}>
                                            <option value="" disabled>Lựa chọn dịch vụ tư vấn</option>
                                            <option value="Chụp Ảnh Cưới">Chụp Ảnh Cưới</option>
                                            <option value="Chụp Ảnh Sinh Nhật">Chụp Ảnh Sinh Nhật</option>
                                            <option value="Chụp Ảnh Baby Gia Đình">Chụp Ảnh Baby Gia Đình</option>
                                            <option value="Thuê trang phục (Váy cưới, Vest, Áo dài)">Thuê trang phục (Váy cưới, Vest, Áo dài)</option>
                                            <option value="Makeup">Makeup</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label htmlFor="loi_nhan" className="block text-sm font-medium text-gray-600">Lời nhắn (nếu có)</label>
                                        <textarea id="loi_nhan" placeholder="Ghi chú thêm..." rows={3} className="w-full p-4 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[var(--color-accent-500)] outline-none bg-gray-50 resize-none" value={contactMessage} onChange={(e) => setContactMessage(e.target.value)}></textarea>
                                    </div>
                                    <button type="submit" className="w-full py-4 bg-[var(--color-accent-600)] text-white font-bold rounded-xl hover:bg-[var(--color-accent-700)] transition shadow-lg transform hover:scale-[1.02] text-lg">Gửi thông tin</button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <footer className="bg-gray-900 text-white pt-16 pb-8 border-t border-gray-800">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="flex flex-col md:flex-row justify-between items-center md:items-start gap-8 mb-10">
                        {/* LEFT: Branding & Address & Copyright */}
                        <div className="text-center md:text-left space-y-4">
                            <div>
                                <h4 className="font-bold text-3xl font-serif tracking-widest">{studioInfo.name}</h4>
                                <p className="text-gray-500 text-xs mt-1">© 2026 All rights reserved.</p>
                            </div>

                            {/* Address with Map Icon - Clickable */}
                            <a
                                href={studioInfo.googleMapLink || '#'}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-start justify-center md:justify-start gap-2 group hover:opacity-100 opacity-90 transition-opacity max-w-md"
                            >
                                <MapPinIcon className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                                <span className="text-sm text-gray-300 group-hover:text-white text-left leading-relaxed">
                                    {studioInfo.address}
                                </span>
                            </a>
                        </div>

                        {/* RIGHT: Hotline & Socials */}
                        <div className="flex flex-col items-center md:items-end gap-6">
                            {/* Big Hotline */}
                            <a href={`tel:${studioInfo.phone}`} className="flex items-center gap-3 group bg-white/5 px-5 py-3 rounded-2xl border border-white/10 hover:bg-white/10 transition-all">
                                <div className="p-2 bg-green-500/20 rounded-full text-green-500 group-hover:bg-green-500 group-hover:text-white transition-colors">
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v-2.25z" />
                                    </svg>
                                </div>
                                <div className="text-left">
                                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Hotline hỗ trợ</p>
                                    <p className="text-2xl font-black text-white tracking-wide group-hover:text-green-400 transition-colors">{studioInfo.phone}</p>
                                </div>
                            </a>

                            {/* Social Icons */}
                            <div className="flex gap-4 items-center">
                                {studioInfo.facebookLink && (
                                    <a href={studioInfo.facebookLink} target="_blank" rel="noopener noreferrer" className="p-2 bg-gray-800 rounded-full hover:bg-[#1877F2] text-gray-400 hover:text-white transition-all transform hover:-translate-y-1">
                                        <FacebookIcon className="h-5 w-5" />
                                    </a>
                                )}
                                {studioInfo.instagramLink && (
                                    <a href={studioInfo.instagramLink} target="_blank" rel="noopener noreferrer" className="p-2 bg-gray-800 rounded-full hover:bg-gradient-to-tr hover:from-orange-500 hover:to-purple-600 text-gray-400 hover:text-white transition-all transform hover:-translate-y-1">
                                        <InstagramIcon className="h-5 w-5" />
                                    </a>
                                )}
                                {studioInfo.tiktokLink && (
                                    <a href={studioInfo.tiktokLink} target="_blank" rel="noopener noreferrer" className="p-2 bg-gray-800 rounded-full hover:bg-black text-gray-400 hover:text-white transition-all transform hover:-translate-y-1 border border-gray-700 hover:border-gray-500">
                                        <TiktokIcon className="h-5 w-5" />
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Bottom Line: Socials & Copyright (maybe move copyright here if not above) */}
                    <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
                        <div className="text-gray-500 text-xs">
                            Thiết kế bởi {studioInfo.name} Team.
                        </div>
                    </div>
                </div>
            </footer>

            {/* Lookup Modal */}
            {isLookupModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md relative">
                        <button onClick={() => { setIsLookupModalOpen(false); setSearchError(null); }} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><XMarkIcon className="h-6 w-6" /></button>
                        <div className="text-center mb-6"><h2 className="text-2xl font-bold text-gray-800">Tra cứu Hợp Đồng</h2></div>
                        <form onSubmit={handleSearch} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Số điện thoại</label>
                                <input
                                    type="tel"
                                    value={phoneNumber}
                                    onChange={e => { setPhoneNumber(e.target.value); setSearchError(null); }}
                                    className="w-full p-3 border rounded-lg bg-gray-50 focus:ring-2 focus:ring-[var(--color-accent-500)] outline-none"
                                    placeholder="Nhập SĐT..."
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Mã Hợp đồng</label>
                                <input
                                    type="text"
                                    value={contractId}
                                    onChange={e => { setContractId(e.target.value); setSearchError(null); }}
                                    className="w-full p-3 border rounded-lg bg-gray-50 focus:ring-2 focus:ring-[var(--color-accent-500)] outline-none"
                                    placeholder="VD: S4.201025.01"
                                    required
                                />
                            </div>

                            {searchError && (
                                <div className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-600 animate-pulse flex items-start gap-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                    </svg>
                                    <span>{searchError}</span>
                                </div>
                            )}

                            <button type="submit" className="w-full py-3 bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white rounded-lg font-bold shadow-lg mt-2">Tra cứu ngay</button>
                        </form>
                    </div>
                </div>
            )}

            {slideshowAlbum && <ConceptSlideshow album={slideshowAlbum} musicUrl="" onClose={() => setSlideshowAlbum(null)} />}
        </div>
    );
};

export default CustomerOverview;
