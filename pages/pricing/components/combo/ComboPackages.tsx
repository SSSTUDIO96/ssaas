


import React, { useState } from 'react';
import { ComboPackage, ComboCategory } from '../../../../types';
import { COMBO_CATEGORIES } from '../../../../constants';
import { initialGroupImages, GroupImage } from '../../../../data/pricing/groupImages';
import { loadPackages, savePackages, resetPackages, initialComboPackages, sortPackages } from '../../../../data/pricing/comboPackages';
import html2canvas from 'html2canvas';

import SalaryConfigurationModal from './SalaryConfigurationModal'; // NEW IMPORT
import PaymentScheduleModal from './PaymentScheduleModal'; // NEW IMPORT
import ComboPackageModal from './ComboPackageModal';
import ImagePositioningModal from './ImagePositioningModal';
import { useAuth } from '../../../../contexts/AuthContext';

interface StudioInfo {
    name: string;
}
interface ComboPackagesProps {
    studioInfo: StudioInfo;
}

// --- Icons ---
const PencilIcon = ({ className, ...props }: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className} {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" /></svg>);
const TrashIcon = ({ className, ...props }: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className} {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.036-2.134H8.716C7.58 2.25 6.67 3.204 6.67 4.384v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>);
const ResetIcon = ({ className, ...props }: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className} {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0011.664 0l3.181-3.183m-4.991-2.691V5.006h-4.992m0 0L9.18 8.189a8.25 8.25 0 0111.664 0l3.181-3.183" /></svg>);
const CogIcon = ({ className, ...props }: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className} {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.894.149c-.424.07-.764.383-.929.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.273-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>);
const BanknotesIcon = ({ className, ...props }: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className} {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75a.75.75 0 01-.75-.75V15m.75 0H4.5m0 0v-5.51m0 5.51a9.951 9.951 0 013.124-5.509m-3.124 5.51V6m0 0c0-.414.336-.75.75-.75h.75m0 0l3.75 3.843" /></svg>);
const CameraIcon = ({ className, ...props }: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className} {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" /><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" /></svg>);


const ComboPackages: React.FC<ComboPackagesProps> = ({ studioInfo }) => {
    const { checkPermission } = useAuth();
    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);

    const [packages, setPackages] = useState<ComboPackage[]>(loadPackages);
    const [groupImages, setGroupImages] = useState(initialGroupImages);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPackage, setEditingPackage] = useState<ComboPackage | null>(null);
    const [activeTab, setActiveTab] = useState<ComboCategory>('Cưới Studio');
    const [modalCategory, setModalCategory] = useState<ComboCategory>('Cưới Studio');
    const [isPositioningModalOpen, setIsPositioningModalOpen] = useState(false);
    const [editingImageCategory, setEditingImageCategory] = useState<ComboCategory | null>(null);
    const [isSalaryModalOpen, setIsSalaryModalOpen] = useState(false); // NEW STATE
    const [isPaymentScheduleModalOpen, setIsPaymentScheduleModalOpen] = useState(false);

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
                backgroundColor: null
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

            const sortedPackages = sortPackages(newPackages);
            savePackages(sortedPackages); // Save to localStorage
            return sortedPackages;
        });
        closeModal();
    };

    const handleDeletePackage = (pkgId: string) => {
        if (window.confirm('Bạn có chắc chắn muốn xóa gói này?')) {
            setPackages(prev => {
                const newPackages = prev.filter(p => p.id !== pkgId);
                savePackages(newPackages);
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
            resetPackages();
            setPackages(sortPackages(initialComboPackages));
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

        return (
            <div id={`pricing-table-${category}`} key={category} className="relative rounded-xl shadow-lg overflow-hidden p-6 md:p-8 bg-cover mt-6" style={{ backgroundImage: `url(${groupImages[category].url})`, backgroundPosition: groupImages[category].position, backgroundSize: groupImages[category].size || 'cover' }}>
                <div className="absolute inset-0 bg-black/30 z-0"></div>
                <div className="relative z-10">
                    <div className="relative mb-6">
                        <div className="text-center pt-4 pb-12 sm:py-4">
                            <h3 className="text-3xl font-bold text-white tracking-wider">BẢNG GIÁ GÓI {category.toUpperCase()}</h3>
                            <p className="text-base text-gray-300 mt-2">Các gói chụp {category} tại {studioInfo.name}.</p>
                        </div>
                        {isDirector && (
                            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 sm:top-1/2 sm:right-4 sm:left-auto sm:translate-x-0 sm:-translate-y-1/2 flex flex-col items-center sm:items-end gap-2 w-full sm:w-auto pb-4 sm:pb-0">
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
                                        title="Cấu hình Quy trình thanh toán & Lưu ý"
                                    >
                                        <BanknotesIcon className="h-3.5 w-3.5" />
                                        <span>Lưu ý và thanh toán</span>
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
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {categoryPackages.map(pkg => (
                                <div key={pkg.id} className="rounded-xl flex flex-col group relative border border-white/30 p-6 bg-black/30 backdrop-blur-sm">
                                    {isDirector && (
                                        <div className="absolute top-2 right-2 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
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
                                                <strong className="text-white">Thông tin hôm chụp:</strong>
                                                <ul className="list-disc list-inside pl-4 mt-1">
                                                    <li>Thời gian Makeup và chụp dự kiến khoảng: {pkg.shootInfo.duration} giờ</li>
                                                    {pkg.shootInfo.concepts && <li>Số concept: {pkg.shootInfo.concepts}</li>}
                                                    {pkg.shootInfo.costumes && <li>Số lượng trang phục: {pkg.shootInfo.costumes}</li>}
                                                    {pkg.shootInfo.maxMembers && <li>Số thành viên tối đa: {pkg.shootInfo.maxMembers}</li>}
                                                    <li>{pkg.description || 'Makeup làm tóc theo concept'}</li>
                                                </ul>
                                            </div>
                                            <div>
                                                <strong className="text-white">Hạng mục sản phẩm:</strong>
                                                <ul className="list-disc list-inside pl-4 mt-1">
                                                    <li>
                                                        Số lượng ảnh sửa: {pkg.productInfo.editedPhotos}
                                                        {pkg.productInfo.includedPrints && pkg.productInfo.includedPrints.length > 0 && (
                                                            <span className="text-xs text-gray-300 italic"> (Đã bao gồm File sửa của ảnh in)</span>
                                                        )}
                                                    </li>
                                                    {pkg.productInfo.includedPrints.map(print => (
                                                        <li key={print.id}>{print.quantity} x {print.name}</li>
                                                    ))}
                                                </ul>
                                            </div>

                                            {(pkg.eventDays && (pkg.eventDays.engagement || pkg.eventDays.wedding)) && (
                                                <div>
                                                    <strong className="text-white">Quà tặng ngày tổ chức:</strong>
                                                    <div className="pl-4 mt-1 space-y-2">
                                                        {renderEventDayList('Ngày ăn hỏi', pkg.eventDays.engagement, 'text-white', 'text-gray-200')}
                                                        {renderEventDayList('Ngày cưới', pkg.eventDays.wedding, 'text-white', 'text-gray-200')}
                                                    </div>
                                                </div>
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

    return (
        <div className="space-y-4">
            {isDirector && (
                <>
                    <ComboPackageModal
                        isOpen={isModalOpen}
                        onClose={closeModal}
                        onSave={handleSavePackage}
                        pkg={editingPackage}
                        category={modalCategory}
                    />
                    <SalaryConfigurationModal
                        isOpen={isSalaryModalOpen}
                        onClose={() => setIsSalaryModalOpen(false)}
                        category={modalCategory}
                    />
                    <PaymentScheduleModal
                        isOpen={isPaymentScheduleModalOpen}
                        onClose={() => setIsPaymentScheduleModalOpen(false)}
                        category={modalCategory}
                    />
                </>
            )}

            {isDirector && editingImageCategory && (
                <ImagePositioningModal
                    isOpen={isPositioningModalOpen}
                    onClose={() => setIsPositioningModalOpen(false)}
                    onSave={handleSaveImage}
                    initialImage={groupImages[editingImageCategory]}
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
                <nav className="-mb-px flex space-x-6 overflow-x-auto" aria-label="Tabs">
                    {COMBO_CATEGORIES.map(category => (
                        <button
                            key={category}
                            onClick={() => { setActiveTab(category); setModalCategory(category); }}
                            className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors
                                ${activeTab === category
                                    ? 'border-[var(--color-accent-500)] text-[var(--color-accent-600)] dark:text-[var(--color-accent-400)]'
                                    : 'border-transparent text-app-secondary hover:text-app-primary hover:border-gray-300 dark:hover:border-gray-500'
                                }
                            `}
                        >
                            {category}
                        </button>
                    ))}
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