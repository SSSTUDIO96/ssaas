
import React, { useMemo, useState, useEffect } from 'react';
import { ComboCategory, InventoryItem, ComboPackage, GalleryAlbum, PaymentScheduleStep } from '../../types';
import { useContracts, useSettings, useInventory, usePersonnel } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import {
    CheckBadgeIcon,
    HeartIcon,
    SparklesIcon,
    ExclamationTriangleIcon,
    BanknotesIcon,
    PhoneIcon,
    MapPinIcon,
    DocumentTextIcon,
    ChevronLeftIcon,
    StarIcon,
    PencilIcon,
    PlusIcon,
    SearchIcon,
    CameraIcon,
    TshirtIcon,
    AdjustmentsHorizontalIcon,
    MagnifyingGlassIcon,
    ClockIcon,
    ArrowUpIcon
} from '../contracts/components/shared/Icons';


// --- Imported Sub-components ---
import {
    StaffCard,
    CostumeCard,
    ServiceCard,
    VideoPlayer,
    renderPackageDetailsList,
    FacebookIcon, TiktokIcon, ZaloIcon,
    CatalogCard,
    PrintProductCard,
    TestimonialCard,
} from './landing/LandingComponents';

import {
    AddLeadModal,
    UnlockPricingModal,
    FullGalleryModal,
    AlbumDetailModal
} from './landing/LandingModals';


interface ServiceLandingPageProps {
    serviceSlug: string;
}

// Reusing AlbumCard component logic locally to handle onClick
// UPDATED: Forced aspect ratio 2:3 using absolute positioning technique for perfect crop
const AlbumCard: React.FC<{ album: GalleryAlbum; onClick: () => void; badge?: string; badgeColor?: string }> = ({ album, onClick, badge, badgeColor }) => {
    const styleLabel = album.style === 'Khác' ? (album.customStyle || 'Khác') : album.style || album.customStyle;
    const displayImage = album.coverImage || album.images[0] || 'https://via.placeholder.com/400x600?text=No+Image';

    return (
        <div className="group cursor-pointer mb-6 h-full" onClick={onClick}>
            {/* Force Aspect Ratio Container */}
            <div className="relative w-full aspect-[2/3] rounded-2xl overflow-hidden shadow-md bg-gray-200">

                {/* Absolute Image Layer - Ensures perfect object-cover fill */}
                <img
                    src={displayImage}
                    alt={album.name}
                    className="absolute inset-0 w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700"
                />

                {/* Dark Overlay on Hover */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors z-10 duration-300"></div>

                {/* Content Overlay */}
                <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 via-black/50 to-transparent opacity-90 z-20">
                    <h4 className="text-white font-bold text-sm truncate drop-shadow-md">{album.name}</h4>
                    {album.conceptCode && (
                        <span className="text-[10px] text-yellow-300 font-mono font-bold">{album.conceptCode}</span>
                    )}
                </div>

                {/* Badges */}
                <div className="absolute top-2 right-2 z-20 flex flex-col items-end gap-1">
                    {badge && (
                        <span className={`${badgeColor || 'bg-red-600'} text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm`}>
                            {badge}
                        </span>
                    )}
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



// --- New Component: Floating Social Sidebar ---
const MessengerIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg viewBox="0 0 28 28" fill="currentColor" {...props}>
        <path d="M14 0C6.18 0 0 5.66 0 12.81c0 4.06 1.82 7.64 4.67 9.89V28l4.7-2.6c1.47.41 3.02.63 4.63.63 7.82 0 14-5.66 14-12.81S21.82 0 14 0zm1.79 17l-3.39-5.25L5.75 17l6.63-7.03 3.5 5.25 6.54-5.25-6.63 7.03z" />
    </svg>
);

const FloatingSocialSidebar: React.FC<{
    facebook?: string;
    tiktok?: string;
    zalo?: string;
    phone?: string;
}> = ({ facebook, tiktok, zalo, phone }) => {
    // Only render if at least one link exists
    // For Zalo, we often use phone number if no direct link is provided, but based on settings, we have a zaloLink field.
    // If zaloLink is empty, we can fallback to https://zalo.me/phone if phone exists.
    const effectiveZalo = zalo || (phone ? `https://zalo.me/${phone}` : undefined);

    if (!facebook && !tiktok && !effectiveZalo && !phone) return null;

    return (
        <div className="fixed right-6 top-1/2 -translate-y-1/2 z-50 flex flex-col gap-3 animate-fade-in-right">
            {facebook && (
                <a
                    href={facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-12 h-12 bg-gradient-to-b from-blue-500 via-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white shadow-lg hover:scale-110 transition-transform duration-300 group relative"
                    title="Chat Messenger"
                >
                    <MessengerIcon className="w-7 h-7" />
                    <span className="absolute right-full mr-3 bg-gray-900 text-white text-xs font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                        Messenger
                    </span>
                </a>
            )}

            {effectiveZalo && (
                <a
                    href={effectiveZalo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-12 h-12 shadow-lg hover:scale-110 transition-transform duration-300 group relative rounded-full overflow-hidden"
                    title="Chat Zalo"
                >
                    <img
                        src="/zalo-icon.png"
                        alt="Zalo"
                        className="w-full h-full object-cover"
                    />
                    <span className="absolute right-full mr-3 bg-gray-900 text-white text-xs font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                        Zalo
                    </span>
                </a>
            )}

            {phone && (
                <a
                    href={`tel:${phone}`}
                    className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center text-white shadow-lg hover:scale-110 transition-transform duration-300 group relative animate-pulse"
                    title="Gọi ngay Hotline"
                >
                    <PhoneIcon className="w-6 h-6" />
                    <span className="absolute right-full mr-3 bg-gray-900 text-white text-xs font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                        Hotline: {phone}
                    </span>
                </a>
            )}

            {tiktok && (
                <a
                    href={tiktok}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-12 h-12 bg-black rounded-full flex items-center justify-center text-white shadow-lg hover:scale-110 transition-transform duration-300 group relative border border-gray-700"
                    title="Ghé thăm Tiktok"
                >
                    <TiktokIcon className="w-5 h-5" />
                    <span className="absolute right-full mr-3 bg-gray-900 text-white text-xs font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                        Tiktok
                    </span>
                </a>
            )}
        </div>
    );
};

const ServiceLandingPage: React.FC<ServiceLandingPageProps> = ({ serviceSlug }) => {
    const { customerViewConfig, studioInfo, salaryRules, serviceCategories } = useSettings();
    const { comboPackages, galleryAlbums, contracts, addLead, catalogs } = useContracts();
    const { inventoryItems } = useInventory();
    const { staffList } = usePersonnel();
    const { isAuthenticated } = useAuth();

    // Dynamic Slug Mapping
    // Normalize string: remove accents, lowercase, replace spaces with hyphens
    const toSlug = (str: string) => {
        return str
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/đ/g, "d")
            .replace(/\s+/g, "-");
    };

    // Find category that matches the slug
    const categoryName = useMemo(() => {
        // Use serviceCategories from SettingsContext which is now the source of truth
        const allCategories = serviceCategories || [];

        // 3. Try perfect slug match first
        const found = allCategories.find(cat => toSlug(cat) === serviceSlug);
        if (found) return found;

        // 4. Fallback for mixed cases or special logic if needed, but primary check is above
        // We can still try to fuzzy match if strict match failed
        return allCategories.find(cat => toSlug(cat).includes(serviceSlug) || serviceSlug.includes(toSlug(cat))) || undefined;
    }, [serviceSlug, serviceCategories]);

    const pageConfig = useMemo(() => {
        if (!categoryName) return undefined;

        // Normalize helper for consistent Vietnamese diacritic comparison
        const normalizeCategory = (s: string) => s.normalize('NFC').trim().toLowerCase();
        const normalizedCategoryName = normalizeCategory(categoryName);

        const foundConfig = customerViewConfig.servicePages?.find(p =>
            normalizeCategory(p.category) === normalizedCategoryName
        );

        // Return found config or a default fallback to ensure page always loads
        return foundConfig || {
            category: categoryName,
            slogan: categoryName,
            description: `Chào mừng bạn đến với trang dịch vụ ${categoryName}`,
            heroImage: '',
            heroVideoUrl: '',
            eduContent: '',
            sloganStyle: { color: '#ffffff', fontSize: '3rem', fontFamily: 'serif', top: 50, left: 50, textAlign: 'center', textShadow: 'lg' }
        } as any; // Cast as any or ServicePageConfig to avoid strict type issues if interface varies
    }, [customerViewConfig, categoryName]);

    // Packages
    const packages = useMemo(() => comboPackages.filter(p => p.category === categoryName), [comboPackages, categoryName]);

    // --- CONCEPT LOGIC (UPDATED FOR NEWEST VS HOTTEST) ---

    // 1. Calculate Usage Counts for "Hottest"
    const conceptUsageCounts = useMemo(() => {
        const counts: Record<string, number> = {};
        contracts.forEach(contract => {
            if (contract.status === 'Đã hủy') return;
            const mainItem = contract.items.find(i => i.type === 'Gói Combo');
            if (mainItem && mainItem.shootDayInfo && (mainItem.item as any).category === categoryName) {
                mainItem.shootDayInfo.concepts.forEach(c => {
                    if (c.conceptId && c.conceptId !== 'custom') {
                        counts[c.conceptId] = (counts[c.conceptId] || 0) + 1;
                    }
                });
            }
        });
        return counts;
    }, [contracts, categoryName]);

    // 2. Base List of Albums for this Category
    const baseAlbums = useMemo(() => {
        if (!categoryName) return [];

        // Normalize: NFC for consistent Vietnamese diacritics, trim & lowercase
        const normalize = (str: string) => str.normalize('NFC').trim().toLowerCase();
        const pageCat = normalize(categoryName);

        return galleryAlbums.filter(a => {
            const albumCat = a.category ? normalize(a.category) : '';
            // Filter: correct category, published, and NOT hidden
            return albumCat === pageCat && a.status === 'published' && !a.hidden;
        });
    }, [galleryAlbums, categoryName]);

    // 3. Derived Lists
    const newestConcepts = useMemo(() => {
        // Sort by ID descending (assuming newer IDs are higher/newer) or create logic if date available
        return [...baseAlbums].reverse().slice(0, 8); // Top 8 Newest
    }, [baseAlbums]);

    const hottestConcepts = useMemo(() => {
        return [...baseAlbums]
            .map(album => ({ ...album, usageCount: conceptUsageCounts[album.id] || 0 }))
            .sort((a, b) => b.usageCount - a.usageCount)
            .slice(0, 8); // Top 8 Hottest
    }, [baseAlbums, conceptUsageCounts]);

    // UI State for Concept Tabs
    const [conceptTab, setConceptTab] = useState<'newest' | 'hottest'>('newest');

    // --- COSTUME LOGIC ---
    const costumeUsageCounts = useMemo(() => {
        const counts: Record<string, number> = {};
        contracts.forEach(contract => {
            if (contract.status === 'Đã hủy') return;
            const mainItem = contract.items.find(i => i.type === 'Gói Combo');
            const weddingDay = mainItem?.studioWeddingDetails?.weddingDay;
            if (weddingDay && weddingDay.date) {
                weddingDay.costumes.bride?.items?.forEach(item => {
                    counts[item.inventoryItemId] = (counts[item.inventoryItemId] || 0) + 1;
                });
            }
        });
        return counts;
    }, [contracts]);

    const allWeddingDresses = useMemo(() => {
        return inventoryItems.filter(item =>
            item.category === 'Trang phục' && item.subCategory === 'Váy' && item.itemType === 'Váy Cưới' &&
            !item.variants.every(v => v.status === 'Loại bỏ')
        ).map(item => ({
            ...item,
            usageCount: costumeUsageCounts[item.id] || 0,
            createdAt: parseInt(item.id.replace(/\D/g, '') || '0', 10)
        }));
    }, [inventoryItems, costumeUsageCounts]);

    const newestDresses = useMemo(() => [...allWeddingDresses].sort((a, b) => b.createdAt - a.createdAt).slice(0, 3), [allWeddingDresses]);
    const popularDresses = useMemo(() => [...allWeddingDresses].sort((a, b) => b.usageCount - a.usageCount).slice(0, 3), [allWeddingDresses]);

    const relatedStaff = useMemo(() => staffList.filter(s => (s.team === 'Photo' || s.team === 'Makeup') && s.title !== 'Học viên').slice(0, 4), [staffList]);

    const feedbacks = useMemo(() => contracts
        .filter(c => c.items.some(i => i.type === 'Gói Combo' && (i.item as any).category === categoryName) && c.feedback && c.feedback.rating >= 4)
        .map(c => ({
            ...c.feedback!,
            name: c.customerInfo.name
        }))
        .slice(0, 6),
        [contracts, categoryName]);

    // State Management
    const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
    const [selectedAlbum, setSelectedAlbum] = useState<GalleryAlbum | null>(null);


    // Modal States for Full View
    const [showAllConcepts, setShowAllConcepts] = useState(false);
    const [conceptSortOrder, setConceptSortOrder] = useState('newest');
    const [showAllCostumes, setShowAllCostumes] = useState(false);
    const [costumeFilters, setCostumeFilters] = useState({ subCategory: 'Tất cả', minPrice: '', maxPrice: '', color: '', design: '' });
    const [costumeSortOrder, setCostumeSortOrder] = useState('newest');

    // Gated Content State
    const [isPricingUnlocked, setIsPricingUnlocked] = useState(isAuthenticated);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [showUnlockModal, setShowUnlockModal] = useState(false);
    const [countdown, setCountdown] = useState(3);

    useEffect(() => {
        if (isAuthenticated) {
            setIsPricingUnlocked(true);
        }
    }, [isAuthenticated]);

    if (!categoryName || !pageConfig) return <div className="min-h-screen flex items-center justify-center text-xl">Dịch vụ không tồn tại.</div>;

    const defaultHeroImage = 'https://images.unsplash.com/photo-1511285560982-1351cdeb9821?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80';

    // --- SORTED LISTS FOR MODALS ---
    const sortedAllAlbums = useMemo(() => {
        let sorted = [...baseAlbums];
        if (conceptSortOrder === 'newest') sorted.reverse();
        else if (conceptSortOrder === 'oldest') { /* already in order */ }
        else if (conceptSortOrder === 'popular') sorted.sort((a, b) => (conceptUsageCounts[b.id] || 0) - (conceptUsageCounts[a.id] || 0));
        return sorted;
    }, [baseAlbums, conceptSortOrder, conceptUsageCounts]);

    const filteredAndSortedCostumes = useMemo(() => {
        let items = inventoryItems.filter(i => (i.category === 'Trang phục' || i.category === 'Phụ kiện') && !i.variants.every(v => v.status === 'Loại bỏ'));

        if (costumeFilters.subCategory !== 'Tất cả') {
            if (costumeFilters.subCategory === 'Phụ kiện') items = items.filter(i => i.category === 'Phụ kiện');
            else items = items.filter(i => i.subCategory === costumeFilters.subCategory);
        } else if (categoryName === 'Cưới Studio') {
            items = items.filter(i => ['Váy', 'Vest', 'Áo dài'].includes(i.subCategory || '') || i.category === 'Phụ kiện');
        }

        if (costumeFilters.minPrice) items = items.filter(i => i.rentalPrice >= Number(costumeFilters.minPrice));
        if (costumeFilters.maxPrice) items = items.filter(i => i.rentalPrice <= Number(costumeFilters.maxPrice));
        if (costumeFilters.color) items = items.filter(i => i.details.color === costumeFilters.color);
        if (costumeFilters.design) items = items.filter(i => i.details.design === costumeFilters.design);

        const itemsWithUsage = items.map(i => ({ ...i, usageCount: costumeUsageCounts[i.id] || 0 }));

        if (costumeSortOrder === 'newest') return itemsWithUsage.sort((a, b) => b.id.localeCompare(a.id));
        if (costumeSortOrder === 'price_asc') return itemsWithUsage.sort((a, b) => a.rentalPrice - b.rentalPrice);
        if (costumeSortOrder === 'price_desc') return itemsWithUsage.sort((a, b) => b.rentalPrice - a.rentalPrice);

        return itemsWithUsage;
    }, [inventoryItems, costumeFilters, costumeSortOrder, categoryName, costumeUsageCounts]);

    const availableCostumeFilters = useMemo(() => {
        const colors = new Set(inventoryItems.map(i => i.details.color).filter(Boolean));
        const designs = new Set(inventoryItems.map(i => i.details.design).filter(Boolean));
        return { color: Array.from(colors), design: Array.from(designs) };
    }, [inventoryItems]);

    // Helpers
    // Navigate to QR page for costume items (unified view)
    const navigateToCostumeView = (item: InventoryItem) => {
        window.location.href = '?item_code=' + item.id;
    };

    const handleUnlockClick = () => {
        setIsAnalyzing(true);
        setCountdown(3);

        const timer = setInterval(() => {
            setCountdown(prev => Math.max(0, prev - 1));
        }, 1000);

        setTimeout(() => {
            clearInterval(timer);
            setIsAnalyzing(false);
            setShowUnlockModal(true);
        }, 3000);
    };

    const handleUnlockSubmit = (lead: any) => {
        const isWedding = categoryName === 'Cưới Studio';

        addLead({
            ...lead,
            source: 'Website',
            sourceDetail: isWedding ? 'Web Cưới báo giá' : `${categoryName} Web báo giá`,
            leadSourceDetail: categoryName
        });

        setShowUnlockModal(false);
        setIsPricingUnlocked(true);
    };

    const defaultServiceCardConfig = customerViewConfig.serviceCardConfig || {
        imageUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80',
        position: { x: 50, y: 50 },
        zoom: 100
    };

    // Choose list to display based on active tab
    const displayConcepts = conceptTab === 'newest' ? newestConcepts : hottestConcepts;

    return (
        <div className="min-h-screen bg-white font-sans text-gray-800">
            <AddLeadModal isOpen={isLeadModalOpen} onClose={() => setIsLeadModalOpen(false)} onSave={addLead} initialService={categoryName} />
            <UnlockPricingModal
                isOpen={showUnlockModal}
                onSave={handleUnlockSubmit}
                categoryName={categoryName}
            />
            {selectedAlbum && (
                <AlbumDetailModal
                    isOpen={!!selectedAlbum}
                    onClose={() => setSelectedAlbum(null)}
                    album={selectedAlbum}
                />
            )}



            {/* Full Gallery Modals */}
            <FullGalleryModal
                isOpen={showAllConcepts}
                onClose={() => setShowAllConcepts(false)}
                title={`Thư viện Concept ${categoryName}`}
                items={sortedAllAlbums}
                type="concept"
                onItemClick={setSelectedAlbum}
                sortOrder={conceptSortOrder}
                onSortChange={setConceptSortOrder}
            />
            <FullGalleryModal
                isOpen={showAllCostumes}
                onClose={() => setShowAllCostumes(false)}
                title={`Kho Trang phục ${categoryName}`}
                items={filteredAndSortedCostumes}
                type="costume"
                onItemClick={navigateToCostumeView}
                sortOrder={costumeSortOrder}
                onSortChange={setCostumeSortOrder}
                filters={costumeFilters}
                onFilterChange={(k, v) => {
                    if (k === 'reset') setCostumeFilters({ subCategory: 'Tất cả', minPrice: '', maxPrice: '', color: '', design: '' });
                    else setCostumeFilters(prev => ({ ...prev, [k]: v }));
                }}
                availableFilters={availableCostumeFilters}
            />

            {/* 1. Hero Section */}
            <div className="relative h-[60vh] min-h-[500px] flex items-center justify-center bg-gray-900 overflow-hidden">
                <div className="absolute inset-0 z-0">
                    <img
                        src={pageConfig.heroImage || defaultHeroImage}
                        className="w-full h-full object-cover opacity-60 transition-transform duration-700"
                        alt={categoryName}
                        style={{
                            objectPosition: `${pageConfig.heroImagePosition?.x || 50}% ${pageConfig.heroImagePosition?.y || 50}%`,
                            transform: `scale(${(pageConfig.heroImageZoom || 100) / 100})`
                        }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30"></div>
                </div>
                <div className="relative z-10 text-center px-4 max-w-4xl mx-auto animate-fade-in-up">
                    <span className="text-yellow-400 font-bold tracking-[0.3em] uppercase text-sm md:text-base mb-4 block">{studioInfo.name} Presents</span>
                    <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 font-serif leading-tight drop-shadow-lg">{pageConfig.slogan}</h1>
                    <p className="text-gray-200 text-lg md:text-xl font-light italic mb-10 max-w-2xl mx-auto">{pageConfig.description}</p>
                    <button onClick={() => setIsLeadModalOpen(true)} className="px-8 py-4 bg-gradient-to-r from-pink-600 to-purple-600 text-white font-bold rounded-full shadow-2xl hover:scale-105 transition-transform border-2 border-white/20">Đăng ký Tư vấn {categoryName}</button>
                </div>
            </div>

            {/* 2. Video Introduction */}
            {pageConfig.heroVideoUrl && (
                <section className="py-16 bg-black text-white">
                    <div className="max-w-5xl mx-auto px-6">
                        <div className="flex items-center gap-4 mb-8 justify-center">
                            <div className="h-px bg-gray-700 w-20"></div><h2 className="text-2xl font-bold uppercase tracking-widest text-center">Video Giới thiệu</h2><div className="h-px bg-gray-700 w-20"></div>
                        </div>
                        <VideoPlayer url={pageConfig.heroVideoUrl} />
                    </div>
                </section>
            )}

            {/* 3. Concept Introduction - UPDATED SECTION */}
            <section id="concepts" className="py-20 bg-white">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="text-center mb-10 max-w-3xl mx-auto">
                        <span className="text-[var(--color-accent-600)] font-bold tracking-wider uppercase text-sm">
                            {pageConfig.conceptSectionLabel || 'Phong cách & Xu hướng'}
                        </span>
                        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mt-2 font-serif mb-6">
                            {pageConfig.conceptSectionTitle || (categoryName === 'Cưới Studio' ? 'Vẻ đẹp thuần khiết - Sự tinh tế trường tồn' : 'Đa dạng Concept - Đậm chất Nghệ thuật')}
                        </h2>
                        <p className="text-gray-600 leading-relaxed text-lg">
                            {pageConfig.conceptSectionDescription || (categoryName === 'Cưới Studio' ? (
                                <>Vẻ đẹp thuần khiết đến từ sự giản đơn. Tại {studioInfo.name}, chúng tôi tin rằng một bức ảnh cưới đẹp nhất không nằm ở sự cầu kỳ của bối cảnh, mà ở ánh mắt và nụ cười hạnh phúc của hai bạn.</>
                            ) : (
                                <>Tại {studioInfo.name}, chúng tôi liên tục cập nhật những xu hướng chụp ảnh mới nhất. Mỗi concept đều được đầu tư kỹ lưỡng về bối cảnh, ánh sáng và trang phục.</>
                            ))}
                        </p>
                    </div>

                    {/* NEW TAB SWITCHER */}
                    <div className="flex justify-center mb-8">
                        <div className="bg-gray-100 p-1 rounded-full inline-flex">
                            <button
                                onClick={() => setConceptTab('newest')}
                                className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${conceptTab === 'newest' ? 'bg-white shadow text-[var(--color-accent-600)]' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                <SparklesIcon className="w-4 h-4 inline-block mr-2" />
                                Concept Mới Nhất
                            </button>
                            <button
                                onClick={() => setConceptTab('hottest')}
                                className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${conceptTab === 'hottest' ? 'bg-white shadow text-red-600' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                <HeartIcon className="w-4 h-4 inline-block mr-2" />
                                Concept Hot Nhất
                            </button>
                        </div>
                    </div>

                    {/* UPDATED GRID with 2:3 Aspect Ratio */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 animate-fade-in">
                        {displayConcepts.map((album) => (
                            <AlbumCard
                                key={album.id}
                                album={album}
                                onClick={() => setSelectedAlbum(album)}
                                badge={conceptTab === 'newest' ? 'NEW' : 'HOT'}
                                badgeColor={conceptTab === 'newest' ? 'bg-blue-600' : 'bg-red-600'}
                            />
                        ))}
                    </div>

                    {displayConcepts.length === 0 && (
                        <div className="text-center py-12 text-gray-400 italic bg-gray-50 rounded-lg">
                            Đang cập nhật concept...
                        </div>
                    )}

                    <div className="mt-12 p-6 bg-gradient-to-r from-purple-50 to-blue-50 rounded-2xl border border-purple-100 text-center">
                        <div className="text-gray-700 italic font-medium leading-relaxed whitespace-pre-line">
                            {pageConfig.eduContent ? (
                                pageConfig.eduContent
                            ) : (
                                categoryName === 'Cưới Studio' ? (
                                    <>
                                        "Ngoài những concept có sẵn trong bộ sưu tập, EKIP {studioInfo.name} luôn lắng nghe ý kiến từ cô dâu và chú rể để hỗ trợ xây dựng những concept **đúng ý và phong cách riêng** của 2 bạn nhất. Hãy chia sẻ câu chuyện của bạn, chúng tôi sẽ vẽ nó bằng hình ảnh!"
                                    </>
                                ) : (
                                    <>
                                        "Ngoài những concept có sẵn, EKIP {studioInfo.name} luôn lắng nghe ý kiến từ khách hàng để xây dựng những concept **đúng ý và phong cách riêng** nhất. Hãy chia sẻ mong muốn của bạn với chúng tôi!"
                                    </>
                                )
                            )}
                        </div>
                        <button onClick={() => setIsLeadModalOpen(true)} className="mt-4 text-sm font-bold text-purple-600 hover:underline">Liên hệ tư vấn Concept riêng &rarr;</button>
                    </div>

                    <div className="text-center mt-10">
                        <button onClick={() => setShowAllConcepts(true)} className="px-6 py-3 border-2 border-gray-900 text-gray-900 font-bold rounded-full hover:bg-gray-900 hover:text-white transition-colors">Xem Toàn Bộ Concept</button>
                    </div>
                </div>
            </section>

            {/* 4. Costume Collection (Optional) */}
            {categoryName === 'Cưới Studio' && (
                <section className="py-20 bg-gray-50 border-t border-gray-200">
                    <div className="max-w-7xl mx-auto px-6">
                        <div className="text-center mb-16">
                            <span className="text-purple-600 font-bold tracking-wider uppercase text-sm">BST Độc Quyền</span>
                            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mt-2 font-serif">Trang Phục Cưới Cao Cấp</h2>
                            <p className="text-gray-500 mt-2">Hàng trăm mẫu thiết kế mới nhất được cập nhật liên tục tại Studio.</p>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                            <div>
                                <h4 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2 border-b-2 border-black pb-2 w-fit">
                                    <SparklesIcon className="h-5 w-5" /> Váy Cưới Mới Về
                                </h4>
                                <div className="grid grid-cols-3 gap-4">
                                    {newestDresses.map(item => (
                                        <div key={item.id} onClick={() => navigateToCostumeView(item)} className="cursor-pointer group">
                                            <div className="aspect-[2/3] rounded-lg overflow-hidden relative shadow-sm">
                                                <img src={item.imageUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                                                <span className="absolute top-1 left-1 bg-blue-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">NEW</span>
                                            </div>
                                            <p className="text-xs font-bold mt-2 truncate">{item.name}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <h4 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2 border-b-2 border-pink-500 pb-2 w-fit">
                                    <HeartIcon className="h-5 w-5 text-pink-500" /> Được Cô Dâu Chọn Nhiều Nhất
                                </h4>
                                <div className="grid grid-cols-3 gap-4">
                                    {popularDresses.map(item => (
                                        <div key={item.id} onClick={() => navigateToCostumeView(item)} className="cursor-pointer group">
                                            <div className="aspect-[2/3] rounded-lg overflow-hidden relative shadow-sm">
                                                <img src={item.imageUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                                                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-1">
                                                    <p className="text-white text-[10px] font-bold text-center">{item.usageCount} lượt chọn</p>
                                                </div>
                                            </div>
                                            <p className="text-xs font-bold mt-2 truncate">{item.name}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="text-center mt-12">
                            <button onClick={() => setShowAllCostumes(true)} className="px-6 py-3 border-2 border-purple-600 text-purple-600 font-bold rounded-full hover:bg-purple-600 hover:text-white transition-colors">
                                Xem Toàn Bộ Kho Trang Phục
                            </button>
                        </div>
                    </div>
                </section>
            )}

            {/* 5. Pricing Packages - Conditionally shown */}
            {pageConfig.showPricingSection !== false && (
                <section className="py-20 bg-white relative overflow-hidden">
                    <div className="max-w-7xl mx-auto px-6 relative z-10">
                        <div className="text-center mb-16">
                            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 font-serif">Báo Giá Gói Chụp {categoryName}</h2>
                            <p className="text-gray-500 mt-2">Chi tiết dịch vụ - Minh bạch - Không phát sinh</p>
                        </div>

                        <div className={`transition-all duration-700 ${!isPricingUnlocked ? 'blur-md opacity-60 pointer-events-none select-none h-[500px] overflow-hidden' : ''}`}>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                                {packages.map(pkg => (
                                    <div key={pkg.id} className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden hover:-translate-y-2 transition-transform duration-300 flex flex-col h-full">
                                        <div className="p-6 border-b border-gray-100 bg-gradient-to-br from-gray-50 to-white text-center">
                                            <h3 className="text-2xl font-bold text-gray-800 mb-1 uppercase tracking-wide">{pkg.name}</h3>
                                            <p className="text-sm font-bold text-gray-500">({pkg.id})</p>
                                            <div className="flex items-baseline gap-2 mt-4 justify-center">
                                                <span className="text-3xl font-bold text-pink-600">{pkg.salePrice.toLocaleString()} đ</span>
                                                {pkg.originalPrice && <span className="text-sm text-gray-400 line-through">{pkg.originalPrice.toLocaleString()} đ</span>}
                                            </div>
                                        </div>
                                        <div className="p-6 flex-grow">
                                            {renderPackageDetailsList(pkg)}
                                        </div>
                                        <div className="p-4 bg-gray-50 mt-auto border-t border-gray-100">
                                            <button onClick={() => setIsLeadModalOpen(true)} className="w-full py-3 bg-gray-900 text-white font-bold rounded-xl hover:bg-gray-800 transition shadow-md hover:shadow-lg transform active:scale-95">Chọn gói này</button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Common Notes (Same as before) */}
                            <div className="mt-16 bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
                                <div className={`p-6 md:p-8 grid grid-cols-1 ${(categoryName === 'Cưới Studio' || salaryRules?.paymentNotes?.[categoryName]) ? 'md:grid-cols-2' : ''} gap-8`}>
                                    {(categoryName === 'Cưới Studio' || salaryRules?.paymentNotes?.[categoryName]) && (
                                        <div>
                                            <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                                                <ExclamationTriangleIcon className="h-5 w-5 text-red-500" /> Lưu ý Quan Trọng (Disclaimer)
                                            </h4>
                                            {salaryRules?.paymentNotes?.[categoryName] ? (
                                                <p className="text-sm text-gray-600 whitespace-pre-line leading-relaxed">
                                                    {salaryRules.paymentNotes[categoryName]}
                                                </p>
                                            ) : (
                                                <ul className="space-y-3 text-sm text-gray-600 list-disc list-inside">
                                                    <li className="text-red-600 font-bold">Gói chụp trên chưa bao gồm chi phí chụp ảnh ngày ăn hỏi, ngày cưới tại nhà.</li>
                                                    <li>Các hạng mục không sử dụng trong gói sẽ <strong>không được quy đổi</strong> sang tiền mặt hoặc quà tặng khác.</li>
                                                    <li>Khách hàng vui lòng tự chuẩn bị các vật dụng cá nhân như: giày, nội y, kem chống nắng... (trừ khi có ghi chú khác).</li>
                                                    <li>Studio giữ quyền sử dụng hình ảnh cho mục đích quảng bá thương hiệu (trừ khi có thỏa thuận bảo mật riêng).</li>
                                                    <li>Thời gian trả ảnh và sản phẩm in ấn được tính từ ngày khách hàng chốt ảnh chỉnh sửa.</li>
                                                </ul>
                                            )}
                                        </div>
                                    )}

                                    <div className="border-t md:border-t-0 md:border-l border-gray-200 pt-6 md:pt-0 md:pl-8">
                                        <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                                            <BanknotesIcon className="h-5 w-5 text-green-600" /> Quy trình Thanh toán
                                        </h4>
                                        <div className="space-y-4 text-sm text-gray-600">
                                            {(salaryRules?.customerPaymentSchedules?.[categoryName]?.length || 0) > 0 ? (
                                                salaryRules.customerPaymentSchedules[categoryName].map((step, idx) => (
                                                    <div key={idx} className="flex flex-col">
                                                        <span className="font-bold text-gray-800">{idx + 1}. {step.label}:</span>
                                                        <p className="mt-0.5 whitespace-pre-line">{step.content}</p>
                                                    </div>
                                                ))
                                            ) : (
                                                <>
                                                    <span className="font-bold text-gray-800">Nhận sản phẩm:</span>
                                                    <p className="mt-0.5">
                                                        {categoryName === 'Cưới Studio'
                                                            ? 'Còn lại sẽ thanh toán khi nhận sản phẩm ảnh in.'
                                                            : 'Thanh toán nốt số tiền còn lại khi nhận đầy đủ ảnh in và file hoàn thiện.'}
                                                    </p>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* GATED OVERLAY */}
                    {!isPricingUnlocked && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center z-20">
                            <div className="bg-white/90 backdrop-blur-md p-8 rounded-2xl shadow-2xl max-w-lg text-center border border-gray-100">
                                <div className="w-16 h-16 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                                    <span className="text-3xl">🔒</span>
                                </div>
                                <h3 className="text-2xl font-bold text-gray-900 mb-2">Xem Bảng Giá Chi Tiết</h3>
                                <p className="text-gray-600 mb-6">
                                    Dữ liệu bảng giá đang được cập nhật liên tục với nhiều ưu đãi hấp dẫn. Vui lòng nhấn nút bên dưới để xem.
                                </p>
                                <button
                                    onClick={handleUnlockClick}
                                    disabled={isAnalyzing}
                                    className="w-full py-4 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold rounded-xl shadow-lg transition-transform hover:scale-105 flex items-center justify-center gap-2"
                                >
                                    {isAnalyzing ? (
                                        <>
                                            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                            <span>Đang tải dữ liệu... {countdown}s</span>
                                        </>
                                    ) : (
                                        "Mở Khóa Bảng Giá"
                                    )}
                                </button>
                            </div>
                        </div>
                    )}
                </section>
            )}


            {/* FLOATING SOCIAL ICONS */}
            <FloatingSocialSidebar
                facebook={studioInfo.facebookLink}
                tiktok={studioInfo.tiktokLink}
                zalo={studioInfo.zaloLink}
                phone={studioInfo.phone}
            />

            {/* Footer - Socials & Copyright */}
            < footer className="bg-gray-900 text-white py-12 border-t border-gray-800" >
                <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="text-center md:text-left">
                        <h4 className="font-bold text-2xl font-serif tracking-widest mb-1">{studioInfo.name}</h4>
                        <p className="text-gray-500 text-xs">© 2026 All rights reserved.</p>
                    </div>
                    <div className="flex gap-4 items-center">
                        {studioInfo.facebookLink && (
                            <a href={studioInfo.facebookLink} target="_blank" rel="noopener noreferrer" className="p-2 bg-gray-800 rounded-full hover:bg-[#1877F2] text-gray-400 hover:text-white transition-all transform hover:-translate-y-1">
                                <FacebookIcon className="h-5 w-5" />
                            </a>
                        )}
                        {studioInfo.tiktokLink && (
                            <a href={studioInfo.tiktokLink} target="_blank" rel="noopener noreferrer" className="p-2 bg-gray-800 rounded-full hover:bg-black text-gray-400 hover:text-white transition-all transform hover:-translate-y-1 border border-gray-700 hover:border-gray-500">
                                <TiktokIcon className="h-5 w-5" />
                            </a>
                        )}
                        {/* Zalo Button */}
                        <a href={`https://zalo.me/${studioInfo.phone}`} target="_blank" rel="noopener noreferrer" className="p-2 bg-gray-800 rounded-full hover:bg-blue-600 text-gray-400 hover:text-white transition-all transform hover:-translate-y-1 border border-gray-700 hover:border-blue-500">
                            <ZaloIcon className="h-5 w-5" />
                        </a>
                    </div>
                </div>
            </footer >
        </div >
    );
};

export default ServiceLandingPage;
