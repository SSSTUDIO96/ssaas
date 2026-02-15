


import React, { useState, useEffect } from 'react';
import { ComboPackage, ComboCategory } from '../../../types';
// import { COMBO_CATEGORIES } from '../../../constants'; // Deprecated for dynamic list
import { useSettings } from '../../../contexts/AppContext';
import { initialGroupImages, GroupImage } from '../../../data/pricing/groupImages';
import { initialComboPackages, sortPackages } from '../../../data/pricing/comboPackages';
import html2canvas from 'html2canvas';

import { generateShootDetails, generateProductDetails } from '../../../utils/pricingDisplayUtils';

import ComboPackageModal from './combo/ComboPackageModal';
import ImagePositioningModal from './combo/ImagePositioningModal';
import SalaryConfigurationModal from './combo/SalaryConfigurationModal';
import PaymentScheduleModal from './combo/PaymentScheduleModal'; // Re-added import
import { useAuth } from '../../../contexts/AuthContext';

interface StudioInfo {
    name: string;
}
interface ComboPackagesProps {
    studioInfo: StudioInfo;
}

// --- Icons ---
const PencilIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" /></svg>);
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.036-2.134H8.716C7.58 2.25 6.67 3.204 6.67 4.384v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>);
const ResetIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0011.664 0l3.181-3.183m-4.991-2.691V5.006h-4.992m0 0L9.18 8.189a8.25 8.25 0 0111.664 0l3.181-3.183" /></svg>);
const CogIcon = (props: React.SVGProps<SVGSVGElement>) => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.894.149c-.424.07-.764.383-.929.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.273-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
const BanknotesIcon = ({ className, ...props }: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className} {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75a.75.75 0 01-.75-.75V15m.75 0H4.5m0 0v-5.51m0 5.51a9.951 9.951 0 013.124-5.509m-3.124 5.51V6m0 0c0-.414.336-.75.75-.75h.75m0 0l3.75 3.843" /></svg>);
const CameraIcon = ({ className, ...props }: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className} {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" /><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" /></svg>);
const EyeIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>);

const ComboPackages: React.FC<ComboPackagesProps> = ({ studioInfo }) => {
    const { checkPermission } = useAuth();
    const { serviceCategories, setServiceCategories, hiddenServiceCategories, setHiddenServiceCategories, comboPackages: packages, setComboPackages: setPackages } = useSettings();
    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);
    const [groupImages, setGroupImages] = useState<Record<string, GroupImage>>(() => {
        const saved = localStorage.getItem('groupImages');
        return saved ? { ...initialGroupImages, ...JSON.parse(saved) } : initialGroupImages;
    });

    useEffect(() => {
        try {
            localStorage.setItem('groupImages', JSON.stringify(groupImages));
        } catch (error) {
            console.error("Failed to save images to localStorage:", error);
            if (error instanceof DOMException && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
                alert("Ảnh bạn tải lên quá lớn, trình duyệt không thể lưu trữ. Vui lòng chọn ảnh dung lượng nhỏ hơn (dưới 1MB).");
            }
        }
    }, [groupImages]);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPackage, setEditingPackage] = useState<ComboPackage | null>(null);
    const [activeTab, setActiveTab] = useState<ComboCategory>('Cưới Studio');
    const [modalCategory, setModalCategory] = useState<ComboCategory>('Cưới Studio');
    const [isPositioningModalOpen, setIsPositioningModalOpen] = useState(false);
    const [editingImageCategory, setEditingImageCategory] = useState<ComboCategory | null>(null);
    const [isSalaryModalOpen, setIsSalaryModalOpen] = useState(false);
    const [isPaymentScheduleModalOpen, setIsPaymentScheduleModalOpen] = useState(false);
    const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState(false); // NEW STATE

    const toSlug = (str: string) => {
        return str
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/đ/g, "d")
            .replace(/\s+/g, "-");
    };

    // Ensure activeTab is valid (fallback if category was deleted or inconsistency)
    useEffect(() => {
        if (!serviceCategories.includes(activeTab)) {
            setActiveTab(serviceCategories[0] as ComboCategory || 'Cưới Studio');
        }
    }, [serviceCategories, activeTab]);


    const handleOpenImageEditor = (category: ComboCategory) => {
        setEditingImageCategory(category);
        setIsPositioningModalOpen(true);
    };

    const handleSaveImage = (newImage: GroupImage) => {
        if (editingImageCategory) {
            setGroupImages(prev => ({
                ...prev,
                [editingImageCategory]: newImage
            }));
        }
        setIsPositioningModalOpen(false);
        setEditingImageCategory(null);
    };

    const handleDownloadQuote = async (category: ComboCategory) => {
        const element = document.getElementById(`pricing-table-${category}`);
        if (!element) return;

        try {
            const canvas = await html2canvas(element, {
                useCORS: true,
                scale: 2, // High resolution
                backgroundColor: null,
                windowWidth: 1920, // Force desktop width context
                onclone: (clonedDoc) => {
                    const clonedElement = clonedDoc.getElementById(`pricing-table-${category}`);
                    if (clonedElement) {
                        // 1. Force container width to 1920px
                        clonedElement.style.width = '1920px';
                        clonedElement.style.height = 'auto'; // Let height adjust automatically

                        // 2. Find the packages container (the flex container)
                        // It's the div with class 'flex flex-wrap justify-center gap-6'
                        // Since we don't have an ID for it, we can query selector inside the cloned element
                        // The structure is: div#pricing-table-{cat} > div.relative.z-10 > div.flex.flex-wrap...
                        const packageContainer = clonedElement.querySelector('.flex.flex-wrap.justify-center.gap-6') as HTMLElement;
                        if (packageContainer) {
                            packageContainer.style.display = 'flex';
                            packageContainer.style.flexWrap = 'wrap';
                            packageContainer.style.justifyContent = 'center';
                            packageContainer.style.gap = '24px';
                        }

                        // 3. Force package items to be 3 columns (approx 31% to fit 3 with gap)
                        const packageItems = clonedElement.querySelectorAll('.rounded-xl.flex.flex-col.group.relative');
                        packageItems.forEach((item) => {
                            (item as HTMLElement).style.width = '31%'; // Force ~1/3 width
                            (item as HTMLElement).style.maxWidth = '31%';
                            (item as HTMLElement).style.flex = '0 0 31%';
                        });
                    }
                }
            });
            const link = document.createElement('a');
            link.download = `Bao_Gia_${category}_${new Date().toISOString().split('T')[0]}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
        } catch (error) {
            console.error("Capture failed:", error);
            alert("Không thể tạo ảnh báo giá. Vui lòng thử lại.");
        }
    };

    const handleSavePackage = (pkgData: ComboPackage) => {
        setPackages(prevPackages => {
            const isEditing = !!editingPackage;
            // Check for duplicate ID
            if (prevPackages.some(p => p.id === pkgData.id && (!isEditing || p.id !== editingPackage!.id))) {
                alert('Mã số gói đã tồn tại. Vui lòng chọn một mã khác.');
                return prevPackages; // Return original state if validation fails
            }

            let newPackages;
            if (isEditing) {
                newPackages = prevPackages.map(p => (p.id === editingPackage!.id ? pkgData : p));
            } else {
                newPackages = [...prevPackages, pkgData];
            }

            return sortPackages(newPackages);
        });
        closeModal();
    };

    const handleDeletePackage = (pkgId: string) => {
        if (window.confirm('Bạn có chắc chắn muốn xóa gói này?')) {
            setPackages(prev => {
                const newPackages = prev.filter(p => p.id !== pkgId);
                return newPackages;
            });
        }
    };

    const openModalForAdd = (category: ComboCategory) => {
        setModalCategory(category);
        setEditingPackage(null);
        setIsModalOpen(true);
    };

    const openModalForEdit = (pkg: ComboPackage) => {
        setModalCategory(pkg.category);
        setEditingPackage(pkg);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingPackage(null);
    };

    const handleResetToDefault = () => {
        if (window.confirm('Hành động này sẽ xóa tất cả các thay đổi bạn đã lưu và quay về danh sách gói mặc định. Bạn có chắc chắn?')) {
            setPackages(sortPackages(initialComboPackages));
            // Reset categories logic needs to be in SettingsContext mostly, but here we can reset images
            setGroupImages(initialGroupImages);
        }
    };

    // FIX: Changed 'details' type to 'any' to accommodate both Contract Event Details and Package Config Details which differ in structure.
    const renderEventDayList = (title: string, details: any, titleColor: string, listColor: string) => {
        if (!details) return null;

        const items = [];
        if ('makeupSessions' in details && details.makeupSessions > 0) {
            let makeupText = `Makeup: ${details.makeupSessions} lần`;
            if ('makeupLocation' in details) {
                if (details.makeupLocation === 'Tại studio') {
                    makeupText += ' tại studio (về nhà Phí di chuyển 20.000đ/km)';
                } else {
                    makeupText += ` tại nhà`;
                    if (details.maxTravelDistance) {
                        makeupText += ` (tối đa ${details.maxTravelDistance}km)`
                    }
                }
            }
            items.push(makeupText);
        }
        if ('photography' in details && details.photography) items.push('Chụp ảnh');
        if ('brideAoDai' in details && details.brideAoDai > 0) items.push(`Áo dài CD: ${details.brideAoDai}`);
        if ('groomAoDai' in details && details.groomAoDai > 0) items.push(`Áo dài CR: ${details.groomAoDai}`);
        if ('groomsmenAoDai' in details && details.groomsmenAoDai > 0) items.push(`Áo dài bê lễ Nam: ${details.groomsmenAoDai} (tối đa)`);
        if ('bridesmaidsAoDai' in details && details.bridesmaidsAoDai > 0) items.push(`Áo dài bê lễ Nữ: ${details.bridesmaidsAoDai} (tối đa)`);
        if ('brideDress' in details && details.brideDress > 0) items.push(`Váy cưới: ${details.brideDress}`);
        if ('groomSuit' in details && details.groomSuit > 0) items.push(`Vest CR: ${details.groomSuit}`);

        if (items.length === 0) return null;

        return (
            <div className={listColor}>
                <strong className={titleColor}>{title}:</strong>
                <ul className="list-disc list-inside pl-4 mt-1">
                    {items.map((item, index) => <li key={index}>{item}</li>)}
                </ul>
            </div>
        );
    };

    const renderCategoryContent = (category: ComboCategory) => {
        const categoryPackages = packages.filter(p => p.category === category);
        const currentImage = groupImages[category] || {
            url: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80',
            position: 'center'
        };

        return (
            <div id={`pricing-table-${category}`} key={category} className="relative rounded-xl shadow-lg overflow-hidden p-6 md:p-8 bg-cover mt-6" style={{ backgroundImage: `url(${currentImage.url})`, backgroundPosition: currentImage.position, backgroundSize: currentImage.size || 'cover' }}>
                <div className="absolute inset-0 bg-black/30 z-0"></div>
                <div className="relative z-10">
                    <div className="relative mb-6">
                        <div className="text-center pt-4 pb-12 sm:py-4">
                            <h3 className="text-3xl font-bold text-white tracking-wider">BẢNG GIÁ GÓI {category.toUpperCase()}</h3>
                            <p className="text-base text-gray-300 mt-2">Các gói chụp {category} tại {studioInfo.name}.</p>
                        </div>
                        {isDirector && (
                            <div data-html2canvas-ignore className="absolute bottom-0 left-1/2 -translate-x-1/2 sm:top-1/2 sm:right-4 sm:left-auto sm:translate-x-0 sm:-translate-y-1/2 flex flex-col items-center sm:items-end gap-2 w-full sm:w-auto pb-4 sm:pb-0">
                                {/* Top: Tools */}
                                <div className="flex items-center gap-2">

                                    <button
                                        onClick={() => handleDownloadQuote(category)}
                                        className="p-1.5 bg-white/20 hover:bg-white/40 rounded-full text-white transition-colors"
                                        title="Tải ảnh báo giá"
                                    >
                                        <CameraIcon className="h-4 w-4" />
                                    </button>
                                    <button
                                        onClick={() => handleOpenImageEditor(category)}
                                        className="p-1.5 bg-white/20 hover:bg-white/40 rounded-full text-white transition-colors cursor-pointer"
                                        title="Thay đổi ảnh bìa"
                                    >
                                        <PencilIcon className="h-4 w-4" />
                                    </button>
                                </div>

                                {/* Middle: Configs */}
                                <div className="flex items-center gap-2">
                                    <a
                                        href={`/?dich-vu=${toSlug(category)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-1.5 px-3 rounded-md shadow-sm text-xs transition-colors flex items-center gap-1.5"
                                        title="Xem trang khách hàng (Landing Page)"
                                    >
                                        <EyeIcon className="h-3.5 w-3.5" />
                                        <span>Xem Web Khách</span>
                                    </a>
                                    <button
                                        onClick={() => { setModalCategory(category); setIsSalaryModalOpen(true); }}
                                        className="bg-white/90 hover:bg-white text-indigo-700 font-bold py-1.5 px-3 rounded-md shadow-sm text-xs transition-colors flex items-center gap-1.5"
                                        title="Cấu hình Lương & Hoa hồng"
                                    >
                                        <CogIcon className="h-3.5 w-3.5" />
                                        <span>Lương & Thưởng</span>
                                    </button>
                                    <button
                                        onClick={() => { setModalCategory(category); setIsPaymentScheduleModalOpen(true); }}
                                        className="bg-white/90 hover:bg-white text-green-700 font-bold py-1.5 px-3 rounded-md shadow-sm text-xs transition-colors flex items-center gap-1.5"
                                        title="Cấu hình Quy trình thanh toán"
                                    >
                                        <BanknotesIcon className="h-3.5 w-3.5" />
                                        <span>Thanh toán</span>
                                    </button>
                                </div>

                                {/* Bottom: Add */}
                                <button
                                    onClick={() => openModalForAdd(category)}
                                    className="bg-white/90 hover:bg-white text-gray-800 font-bold py-1.5 px-3 rounded-md shadow-sm text-xs transition-colors"
                                >
                                    Thêm Gói Mới
                                </button>
                            </div>
                        )}
                    </div>

                    {categoryPackages.length > 0 ? (
                        <div className="flex flex-wrap justify-center gap-6">
                            {categoryPackages.map(pkg => (
                                <div key={pkg.id} className="rounded-xl flex flex-col group relative border border-white/30 p-6 bg-black/30 backdrop-blur-sm w-full md:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]">
                                    {isDirector && (
                                        <div data-html2canvas-ignore className="absolute top-2 right-2 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                            <button onClick={() => openModalForEdit(pkg)} className="p-2 bg-black/40 rounded-full text-white hover:bg-black/60"><PencilIcon className="h-4 w-4" /></button>
                                            <button onClick={() => handleDeletePackage(pkg.id)} className="p-2 bg-black/40 rounded-full text-white hover:bg-black/60"><TrashIcon className="h-4 w-4" /></button>
                                        </div>
                                    )}
                                    <div>
                                        <div className="text-center">
                                            <h4 className="text-xl font-bold text-white">{pkg.name.toUpperCase()}</h4>
                                            <p className="text-sm text-gray-200">({pkg.id})</p>
                                            <div className="my-4">
                                                <div className="flex items-baseline justify-center space-x-2 flex-wrap">
                                                    {pkg.originalPrice && pkg.originalPrice > pkg.salePrice && (
                                                        <span className="text-2xl text-gray-300 line-through">
                                                            {pkg.originalPrice.toLocaleString('vi-VN')}
                                                        </span>
                                                    )}
                                                    <span className="text-4xl font-extrabold text-white">
                                                        {pkg.salePrice.toLocaleString('vi-VN')}
                                                    </span>
                                                    <span className="text-lg font-medium text-gray-200">VND</span>
                                                </div>
                                                {pkg.category === 'Gia đình' && pkg.shootInfo.maxMembers && (
                                                    <p className="text-center text-sm text-gray-300 mt-1">
                                                        (Tối đa {pkg.shootInfo.maxMembers} thành viên)
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <div className="space-y-4 text-sm border-t border-white/20 pt-4 text-gray-200 text-left">
                                            <div>
                                                <strong className="text-white">Thông tin buổi chụp:</strong>
                                                <ul className="list-disc list-inside pl-4 mt-1">
                                                    {(pkg.displayConfig?.shootDetails || generateShootDetails(pkg)).map((line, idx) => (
                                                        <li key={idx}>{line}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                            <div>
                                                <strong className="text-white">Sản phẩm nhận được:</strong>
                                                <ul className="list-disc list-inside pl-4 mt-1">
                                                    {(pkg.displayConfig?.productDetails || generateProductDetails(pkg)).map((line, idx) => (
                                                        <li key={idx}>{line}</li>
                                                    ))}
                                                </ul>
                                            </div>

                                            {pkg.category === 'Cưới Studio' && (
                                                pkg.displayConfig?.eventDetails ? (
                                                    <div>
                                                        <strong className="text-white">Quà tặng ngày tổ chức:</strong>
                                                        <ul className="list-disc list-inside pl-4 mt-1">
                                                            {pkg.displayConfig.eventDetails.map((line, idx) => (
                                                                <li key={idx}>{line}</li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                ) : (
                                                    (pkg.eventDays && (pkg.eventDays.engagement || pkg.eventDays.wedding)) && (
                                                        <div>
                                                            <strong className="text-white">Quà tặng ngày tổ chức:</strong>
                                                            <div className="pl-4 mt-1 space-y-2">
                                                                {renderEventDayList('Ngày ăn hỏi', pkg.eventDays.engagement, 'text-white', 'text-gray-200')}
                                                                {renderEventDayList('Ngày cưới', pkg.eventDays.wedding, 'text-white', 'text-gray-200')}
                                                            </div>
                                                        </div>
                                                    )
                                                )
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-12 bg-black/20 rounded-lg">
                            <p className="text-white">Chưa có gói nào trong nhóm này.</p>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    const displayedCategories = React.useMemo(() => {
        if (isDirector) return serviceCategories;
        return serviceCategories.filter(c => !hiddenServiceCategories.includes(c));
    }, [serviceCategories, hiddenServiceCategories, isDirector]);

    return (
        <div className="space-y-4">
            {isDirector && (
                <ComboPackageModal
                    isOpen={isModalOpen}
                    onClose={closeModal}
                    onSave={handleSavePackage}
                    pkg={editingPackage}
                    category={modalCategory}
                />
            )}

            {isDirector && (
                <SalaryConfigurationModal
                    isOpen={isSalaryModalOpen}
                    onClose={() => setIsSalaryModalOpen(false)}
                    category={modalCategory}
                />
            )}
            {isDirector && (
                <PaymentScheduleModal
                    isOpen={isPaymentScheduleModalOpen}
                    onClose={() => setIsPaymentScheduleModalOpen(false)}
                    category={modalCategory}
                />
            )}

            {isDirector && editingImageCategory && (
                <ImagePositioningModal
                    isOpen={isPositioningModalOpen}
                    onClose={() => setIsPositioningModalOpen(false)}
                    onSave={handleSaveImage}
                    initialImage={groupImages[editingImageCategory] || {
                        url: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80',
                        position: 'center'
                    }}
                />
            )}

            {isDirector && (
                <div className="flex justify-end pb-2 border-b border-app">
                    <button
                        onClick={handleResetToDefault}
                        className="flex items-center space-x-2 bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-300 font-semibold py-2 px-4 rounded-lg shadow-sm text-sm transition-colors hover:bg-red-200 dark:hover:bg-red-900"
                    >
                        <ResetIcon className="h-4 w-4" />
                        <span>Khôi phục mặc định</span>
                    </button>
                </div>
            )}

            {/* Tab Navigation */}
            <div className="border-b border-app">
                <nav className="-mb-px flex space-x-6 overflow-x-auto items-center" aria-label="Tabs">
                    {displayedCategories.map(category => {
                        const isHidden = hiddenServiceCategories.includes(category);
                        return (
                            <button
                                key={category}
                                onClick={() => setActiveTab(category as ComboCategory)}
                                className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors relative
                                    ${activeTab === category
                                        ? 'border-[var(--color-accent-500)] text-[var(--color-accent-600)] dark:text-[var(--color-accent-400)]'
                                        : 'border-transparent text-app-secondary hover:text-app-primary hover:border-gray-300 dark:hover:border-gray-500'
                                    }
                                    ${isHidden ? 'opacity-50' : ''}
                                `}
                            >
                                {category}
                                {isHidden && isDirector && (
                                    <span className="absolute -top-1 -right-2 text-[10px] bg-gray-200 dark:bg-gray-700 text-gray-500 px-1 rounded-full">Ẩn</span>
                                )}
                            </button>
                        );
                    })}

                    {/* ADD NEW CATEGORY BUTTON / MANAGE BUTTON */}
                    {isDirector && (
                        <>
                            <button
                                onClick={() => setIsCategoryManagerOpen(true)}
                                className="bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300 rounded-full p-1 ml-2 transition-colors"
                                title="Quản lý nhóm dịch vụ (Thêm/Ẩn/Hiện)"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
                                </svg>
                            </button>

                            {/* Category Manager Modal */}
                            {isCategoryManagerOpen && (
                                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fadeIn">
                                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-md mx-4 overflow-hidden border border-gray-200 dark:border-gray-700">
                                        <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-700/50">
                                            <h3 className="font-bold text-lg text-gray-800 dark:text-gray-100">Quản lý Nhóm Dịch Vụ</h3>
                                            <button
                                                onClick={() => setIsCategoryManagerOpen(false)}
                                                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                                </svg>
                                            </button>
                                        </div>

                                        <div className="p-4 max-h-[60vh] overflow-y-auto space-y-2">
                                            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 italic">
                                                Tắt công tắc để ẩn nhóm dịch vụ khỏi trang báo giá (Vẫn hiển thị với quản lý).
                                            </p>
                                            {serviceCategories.map(cat => {
                                                const isHidden = hiddenServiceCategories.includes(cat);
                                                return (
                                                    <div key={cat} className="flex items-center justify-between p-3 rounded-lg border border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                                                        <span className={`font-medium ${isHidden ? 'text-gray-400 line-through decoration-gray-400' : 'text-gray-800 dark:text-gray-200'}`}>
                                                            {cat}
                                                        </span>
                                                        <label className="relative inline-flex items-center cursor-pointer">
                                                            <input
                                                                type="checkbox"
                                                                className="sr-only peer"
                                                                checked={!isHidden}
                                                                onChange={() => {
                                                                    setHiddenServiceCategories(prev => {
                                                                        if (isHidden) {
                                                                            return prev.filter(c => c !== cat);
                                                                        } else {
                                                                            return [...prev, cat];
                                                                        }
                                                                    });
                                                                }}
                                                            />
                                                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-300 dark:peer-focus:ring-indigo-800 rounded-full peer dark:bg-gray-600 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-indigo-600"></div>
                                                        </label>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        <div className="p-4 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
                                            <button
                                                onClick={() => {
                                                    const newCat = prompt("Nhập tên nhóm dịch vụ mới (Ví dụ: Sự Kiện, Tiệc Cưới...):");
                                                    if (newCat && newCat.trim()) {
                                                        if (serviceCategories.includes(newCat.trim())) {
                                                            alert("Tên danh mục này đã tồn tại!");
                                                            return;
                                                        }
                                                        setServiceCategories(prev => [...prev, newCat.trim()]);
                                                        // Auto switch to new tab
                                                        setActiveTab(newCat.trim() as ComboCategory);
                                                        // Initialize image
                                                        setGroupImages(prev => ({
                                                            ...prev,
                                                            [newCat.trim()]: {
                                                                url: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80',
                                                                position: 'center'
                                                            }
                                                        }));
                                                        // Close modal
                                                        setIsCategoryManagerOpen(false);
                                                    }
                                                }}
                                                className="w-full flex items-center justify-center gap-2 py-2 px-4 border border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-indigo-500 hover:text-indigo-600 transition-all font-medium text-sm"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                                                </svg>
                                                Thêm nhóm mới
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </nav>
            </div>

            {/* Tab Content */}
            <div>
                {renderCategoryContent(activeTab)}
            </div>
        </div>
    );
};

export default ComboPackages;