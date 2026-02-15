import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useContracts, useInventory, useSettings } from '../../contexts/AppContext';
import { InventoryItem, PrintProduct, PrintProductGroup, GalleryAlbum, ComboCategory, ConceptStyle, Page, MusicLibrary, MusicTrack, CatalogItem } from '../../types';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import {
    PencilIcon, TrashIcon, ArrowPathIcon as ResetIcon, CogIcon, BanknotesIcon, CameraIcon, EyeIcon, EyeSlashIcon,
    SparklesIcon, HeartIcon, ExclamationTriangleIcon, Bars3Icon, PlusIcon, XMarkIcon, ArrowDownTrayIcon,
    FunnelIcon, MagnifyingGlassIcon, PhotoIcon
} from '@heroicons/react/24/outline';
import {
    CalendarIcon as CalendarSolidIcon, UserGroupIcon as UserGroupSolidIcon,
    CreditCardIcon as CreditCardSolidIcon, ArchiveBoxIcon as ArchiveBoxSolidIcon
} from '@heroicons/react/24/solid';
import { COMBO_CATEGORIES, CONCEPT_STYLES } from '../../constants';
import { initialPrintProducts } from '../../data/pricing/printProducts';
import ImageDetailLightbox from '../../components/ImageDetailLightbox';
import { initialMusicLibrary } from '../../data/musicLibrary';
import ConceptSlideshow from './components/ConceptSlideshow';
import { useAuth } from '../../contexts/AuthContext';
import { uploadImage } from '../../services/uploadService';


// --- ICONS ---
const TagIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z" /><path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6z" /></svg>);
const TshirtIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9 4.5v15m6-15v15m-10.875 0h15.75c.621 0 1.125-.504 1.125-1.125V5.625c0-.621-.504-1.125-1.125-1.125H4.125C3.504 4.5 3 5.004 3 5.625v12.75c0 .621.504 1.125 1.125 1.125z" /></svg>);
const LightBulbIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M12 18v-5.25m0 0a6.01 6.01 0 001.5-.189m-1.5.189a6.01 6.01 0 01-1.5-.189m3.75 7.478a12.06 12.06 0 01-4.5 0m3.75 2.311a7.5 7.5 0 01-7.5 0c-1.255 0-2.45-.243-3.543-.681a.75.75 0 01-.13-1.298l.633-.633a.75.75 0 011.08.022c.287.282.62.53.98.743a.75.75 0 01-.028 1.08l-.75.75a.75.75 0 01-1.058-.022c-.318-.31-.59-.648-.813-.996a.75.75 0 01.03-1.057l.633-.633a.75.75 0 011.08.022c.281.286.533.616.74.974a.75.75 0 01-.028 1.08l-.75.75a.75.75 0 01-1.058-.022c-.324-.325-.602-.682-.82-1.06a.75.75 0 01.028-1.058l.633-.633a.75.75 0 011.08.022c.274.29.513.61.714.954a.75.75 0 01-.028 1.08l-.75.75a.75.75 0 01-1.058-.022c-.33-.332-.615-.695-.84-1.082a.75.75 0 01.028-1.058l.633-.633a.75.75 0 011.08.022c.266.305.492.633.678.98a.75.75 0 01-.028 1.08l-.75.75a.75.75 0 01-1.058-.022c-.338-.346-.628-.72-.86-1.122a.75.75 0 01.028-1.058l.633-.633a.75.75 0 011.08.022c.257.32.474.66.65.997a.75.75 0 01-.028 1.08l-.75.75a.75.75 0 01-1.058-.022A12.06 12.06 0 0 13 18.25m18 0a12.06 12.06 0 0 0-4.5-2.311" /></svg>);
const MusicalNoteIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9 9l10.5-3m0 6.553v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 11-.99-3.467l2.31-.66a2.25 2.25 0 001.632-2.163zm0 0V7.5A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.75" /></svg>);
const DocumentTextIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m.75 12l3 3m0 0l3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>);
const UploadIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /></svg>);
const StarIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}> <path fillRule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.006z" clipRule="evenodd" /> </svg>);


// --- Helper Functions ---
const fileToDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
};
const getCreationDateFromId = (id: string): string => {
    try {
        const parts = id.split('-');
        if (parts.length >= 2) {
            const timestamp = parseInt(parts[1]);
            if (!isNaN(timestamp)) {
                return new Date(timestamp).toLocaleDateString('vi-VN');
            }
        }
    } catch {
        return '';
    }
    return '';
};

// Helper to open PDF safely (bypassing browser restriction on opening base64 in new tab)
const handleViewPdf = (pdfUrl: string) => {
    // If it's a regular URL (http/https), just open it
    if (pdfUrl.startsWith('http')) {
        window.open(pdfUrl, '_blank');
        return;
    }

    // If it's a base64 string (data:application/pdf...)
    if (pdfUrl.startsWith('data:')) {
        try {
            const base64Data = pdfUrl.split(',')[1];
            const byteCharacters = atob(base64Data);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            const blob = new Blob([byteArray], { type: 'application/pdf' });
            const blobUrl = URL.createObjectURL(blob);
            window.open(blobUrl, '_blank');

            // Note: Ideally we revoke the object URL later, but for this simple usage,
            // letting browser cleanup on page unload is acceptable for a demo.
        } catch (e) {
            console.error("Error opening PDF:", e);
            alert("Không thể mở file PDF này.");
        }
    }
};


// ===================================================================================
// TAB 1: PHOTO PRODUCTS VIEW
// ===================================================================================
const PhotoProductsView: React.FC = () => {
    const [activeFilter, setActiveFilter] = useState<string>('Tất cả');
    const [zoomedProduct, setZoomedProduct] = useState<PrintProduct | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

    const productGroups = useMemo(() => {
        return ['Tất cả', ...Array.from(new Set(initialPrintProducts.map(p => p.group)))];
    }, []);

    const filteredProducts = useMemo(() => {
        let result = initialPrintProducts;

        // Apply Search
        if (activeFilter !== 'Tất cả') {
            result = result.filter(p => p.group === activeFilter);
        }

        // Apply Search Term
        if (searchTerm.trim()) {
            const lowerTerm = searchTerm.toLowerCase();
            result = result.filter(p => p.name.toLowerCase().includes(lowerTerm));
        }

        // Apply Sort
        if (sortOrder === 'newest') {
            // Assuming IDs are incremental or we can just reverse original order for "newest" if data is static
            return [...result].reverse();
        }

        return result;
    }, [activeFilter, searchTerm, sortOrder]);

    return (
        <div className="space-y-6">
            {zoomedProduct && (
                <div
                    className="fixed inset-0 bg-black bg-opacity-80 z-50 flex justify-center items-center p-4 transition-opacity duration-300"
                    onClick={() => setZoomedProduct(null)}
                >
                    <button onClick={() => setZoomedProduct(null)} className="absolute top-2 right-4 text-white text-5xl font-light z-20 hover:text-gray-300 transition-colors">&times;</button>
                    <img
                        src={zoomedProduct.imageUrl || `https://picsum.photos/seed/${zoomedProduct.id}/800`}
                        alt={zoomedProduct.name}
                        className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg shadow-2xl"
                        onClick={e => e.stopPropagation()}
                    />
                </div>
            )}
            <h3 className="text-2xl font-bold text-app-primary">Thư viện Sản phẩm Ảnh</h3>
            <p className="text-app-secondary">Khám phá các lựa chọn ảnh in chất lượng cao của chúng tôi, từ ảnh phóng lớn đến ảnh để bàn tinh xảo.</p>

            {/* --- UNIFIED FILTER BAR --- */}
            <div className="flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row gap-3 bg-app-card p-3 rounded-lg border border-app shadow-sm">
                    <div className="relative flex-1">
                        <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Tìm kiếm sản phẩm..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 rounded-md border-app bg-app-bg text-sm focus:ring-1 focus:ring-[var(--color-accent-500)]"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <FunnelIcon className="h-5 w-5 text-gray-400" />
                        <span className="text-sm font-medium text-app-secondary whitespace-nowrap">Sắp xếp:</span>
                        <select
                            value={sortOrder}
                            onChange={e => setSortOrder(e.target.value as any)}
                            className="bg-app-bg border-app rounded-md text-sm py-2 px-3 focus:ring-1 focus:ring-[var(--color-accent-500)]"
                        >
                            <option value="newest">Mới nhất</option>
                            <option value="oldest">Cũ nhất</option>
                        </select>
                    </div>
                </div>

                {/* Group Filter Buttons */}
                <div className="flex flex-wrap gap-2">
                    {productGroups.map(group => (
                        <button
                            key={group}
                            onClick={() => setActiveFilter(group)}
                            className={`px-4 py-2 text-sm font-semibold rounded-full transition-colors ${activeFilter === group
                                ? 'bg-[var(--color-accent-600)] text-white shadow-md'
                                : 'bg-app-bg text-app-secondary hover:bg-app-hover'
                                }`}
                        >
                            {group}
                        </button>
                    ))}
                </div>
            </div>


            {/* Product Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {filteredProducts.map(product => (
                    <div
                        key={product.id}
                        className="bg-app-card rounded-lg shadow-lg overflow-hidden group cursor-pointer transform hover:-translate-y-1 transition-transform"
                        onClick={() => setZoomedProduct(product)}
                    >
                        <div className="relative h-56 bg-gray-200 dark:bg-gray-700">
                            <img
                                src={product.imageUrl || `https://picsum.photos/seed/${product.id}/400/300`}
                                alt={product.name}
                                className="w-full h-full object-cover"
                                loading="lazy"
                            />
                        </div>
                        <div className="p-4">
                            <h4 className="font-bold text-app-primary truncate" title={product.name}>{product.name}</h4>
                            <p className="text-sm font-semibold text-green-600 mt-1">{product.salePrice.toLocaleString('vi-VN')} đ</p>
                        </div>
                    </div>
                ))}
            </div>
            {filteredProducts.length === 0 && <p className="text-center text-app-secondary py-8">Không có sản phẩm nào trong nhóm này.</p>}
        </div>
    );
};

// ===================================================================================
// TAB 2: COSTUMES & ACCESSORIES VIEW
// ===================================================================================
const CostumesView: React.FC = () => {
    const { inventoryItems } = useInventory();
    const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
    const [filters, setFilters] = useState({ category: 'All', subCategory: 'All' });
    const [searchTerm, setSearchTerm] = useState('');
    const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

    const categories = useMemo(() => ['All', ...Array.from(new Set(inventoryItems.map(i => i.category)))], [inventoryItems]);
    const subCategories = useMemo(() => {
        if (filters.category === 'All') return [];
        return ['All', ...Array.from(new Set(inventoryItems.filter(i => i.category === filters.category).map(i => i.subCategory).filter(Boolean))) as string[]];
    }, [inventoryItems, filters.category]);

    const filteredItems = useMemo(() => {
        let result = inventoryItems.filter(item => {
            const categoryMatch = filters.category === 'All' || item.category === filters.category;
            const subCategoryMatch = filters.subCategory === 'All' || item.subCategory === filters.subCategory;
            return categoryMatch && subCategoryMatch;
        });

        // Apply Search Term
        if (searchTerm.trim()) {
            const lowerTerm = searchTerm.toLowerCase();
            result = result.filter(item => item.name.toLowerCase().includes(lowerTerm) || item.id.toLowerCase().includes(lowerTerm));
        }

        // Apply Sort
        if (sortOrder === 'newest') {
            // IDs often contain timestamp or are sequential
            return [...result].reverse();
        }

        return result;
    }, [inventoryItems, filters, searchTerm, sortOrder]);

    const handleFilterChange = (level: 'category' | 'subCategory', value: string) => {
        setFilters(prev => {
            const newState = { ...prev, [level]: value };
            if (level === 'category') newState.subCategory = 'All';
            return newState;
        });
    };

    const inputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";

    return (
        <div className="space-y-6">
            {selectedItem && (
                <ImageDetailLightbox
                    isOpen={!!selectedItem}
                    onClose={() => setSelectedItem(null)}
                    imageUrl={selectedItem.imageUrl}
                    title={selectedItem.name}
                    subtitle={`Mã: ${selectedItem.id}`}
                    details={[
                        { label: 'Giá thuê', value: <span className="font-mono text-green-400">{selectedItem.rentalPrice.toLocaleString('vi-VN')} đ</span> },
                        { label: 'Chất liệu', value: selectedItem.details.material || 'N/A' },
                        { label: 'Thiết kế', value: selectedItem.details.design || 'N/A' },
                        { label: 'Màu sắc', value: selectedItem.details.color || 'N/A' },
                        { label: 'Sizes có sẵn', value: selectedItem.variants.map(v => v.size || 'N/A').join(', ') },
                    ]}
                />
            )}
            <h3 className="text-2xl font-bold text-app-primary">Thư viện Trang phục & Phụ kiện</h3>

            {/* --- UNIFIED FILTER BAR --- */}
            <div className="flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row gap-3 bg-app-card p-3 rounded-lg border border-app shadow-sm">
                    <div className="relative flex-1">
                        <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Tìm kiếm trang phục theo tên, mã..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 rounded-md border-app bg-app-bg text-sm focus:ring-1 focus:ring-[var(--color-accent-500)]"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <FunnelIcon className="h-5 w-5 text-gray-400" />
                        <span className="text-sm font-medium text-app-secondary whitespace-nowrap">Sắp xếp:</span>
                        <select
                            value={sortOrder}
                            onChange={e => setSortOrder(e.target.value as any)}
                            className="bg-app-bg border-app rounded-md text-sm py-2 px-3 focus:ring-1 focus:ring-[var(--color-accent-500)]"
                        >
                            <option value="newest">Mới nhất</option>
                            <option value="oldest">Cũ nhất</option>
                        </select>
                    </div>
                </div>

                <div className="flex flex-wrap gap-4 p-4 bg-app-card rounded-md border border-app">
                    <select value={filters.category} onChange={e => handleFilterChange('category', e.target.value)} className={inputClass}>
                        {categories.map(c => <option key={c} value={c}>{c === 'All' ? 'Tất cả Danh mục' : c}</option>)}
                    </select>
                    {subCategories.length > 0 && (
                        <select value={filters.subCategory} onChange={e => handleFilterChange('subCategory', e.target.value)} className={inputClass}>
                            {subCategories.map(sc => <option key={sc} value={sc}>{sc === 'All' ? 'Tất cả Nhóm con' : sc}</option>)}
                        </select>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {filteredItems.map(item => (
                    <div key={item.id} className="bg-app-card rounded-lg shadow-lg overflow-hidden group cursor-pointer transform hover:-translate-y-1 transition-transform" onClick={() => setSelectedItem(item)}>
                        <div className="relative h-64">
                            <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="p-4">
                            <h4 className="font-bold text-app-primary truncate">{item.name}</h4>
                            <p className="text-sm font-semibold text-green-600">{item.rentalPrice.toLocaleString('vi-VN')} đ</p>
                        </div>
                    </div>
                ))}
            </div>
            {filteredItems.length === 0 && <p className="text-center text-app-secondary py-8">Không có sản phẩm nào.</p>}
        </div>
    );
};

// ===================================================================================
// TAB 3 & 5: CONCEPTS VIEW (Shared Logic)
// ===================================================================================



const NewAlbumModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: { name: string; category: ComboCategory; description: string; images: string[]; style: ConceptStyle; customStyle?: string; coverImage?: string; }) => void;
    defaultCategory?: ComboCategory; // Added default category prop
    existingAlbums: GalleryAlbum[]; // Added to check duplicates
}> = ({ isOpen, onClose, onSave, defaultCategory, existingAlbums }) => {
    const { serviceCategories } = useSettings(); // Use dynamic settings
    // Safety check
    const safeCategories = (serviceCategories && serviceCategories.length > 0) ? serviceCategories : ['Khác'];

    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState<ComboCategory>(defaultCategory || (safeCategories[0] as ComboCategory));
    const [images, setImages] = useState<string[]>([]);
    const [coverImage, setCoverImage] = useState<string>(''); // New State
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState('');

    const [style, setStyle] = useState<ConceptStyle>('Hàn Quốc');
    const [customStyle, setCustomStyle] = useState('');
    const [conceptCode, setConceptCode] = useState('');
    const { studioInfo } = useSettings();

    // Generate Code Logic matches AddConceptShootModal
    const generateConceptCode = (cat: ComboCategory) => {
        if (!studioInfo?.name) return '';
        const name = studioInfo.name.trim().toUpperCase();
        let prefix = '';
        if (name.length <= 4) {
            prefix = name;
        } else {
            const words = name.split(/\s+/);
            prefix = words.map(w => w[0]).join('');
        }
        // Count existing albums in this group
        const existingCount = existingAlbums.filter(a => a.category === cat).length;
        return `${prefix}${String(existingCount + 1).padStart(2, '0')}`;
    };

    // Auto-generate code when category changes or modal opens
    useEffect(() => {
        if (isOpen) {
            const cat = defaultCategory || (safeCategories[0] as ComboCategory);
            setCategory(cat);
            setConceptCode(generateConceptCode(cat));
            setName('');
            setDescription('');
            setImages([]);
            setCoverImage('');
            setStyle('Hàn Quốc');
            setCustomStyle('');
        }
    }, [isOpen, defaultCategory, serviceCategories]);

    // Re-generate if category manually changed
    const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newCat = e.target.value as ComboCategory;
        setCategory(newCat);
        setConceptCode(generateConceptCode(newCat));
    };



    if (!isOpen) return null;

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setIsUploading(true);
            setUploadProgress('Đang chuẩn bị...');
            const files = Array.from(e.target.files) as File[];
            const total = files.length;
            let processed = 0;

            try {
                const urls: string[] = [];
                for (const file of files) {
                    try {
                        const url = await uploadImage(file, 'gallery');
                        urls.push(url);
                        processed++;
                        setUploadProgress(`Đang tải lên ${processed}/${total} ảnh...`);
                    } catch (err) {
                        console.error("Failed to upload image:", file.name, err);
                        processed++; // Still count as processed to avoid stall
                    }
                }

                setImages(prev => {
                    const newImages = [...prev, ...urls];
                    // If no cover image set, default to first image
                    if (!coverImage && newImages.length > 0) {
                        setCoverImage(newImages[0]);
                    }
                    return newImages;
                });
            } catch (error) {
                console.error("Error uploading files:", error);
                alert("Đã xảy ra lỗi khi tải ảnh. Vui lòng thử lại.");
            } finally {
                setIsUploading(false);
                setUploadProgress('');
            }
        }
    };

    const handleRemoveImage = (index: number) => {
        const removedImage = images[index];
        const newImages = images.filter((_, i) => i !== index);
        setImages(newImages);
        // If removed image was cover, reset cover to first available
        if (coverImage === removedImage) {
            setCoverImage(newImages.length > 0 ? newImages[0] : '');
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmedName = name.trim();
        if (!trimmedName) {
            alert('Vui lòng nhập tên album.');
            return;
        }

        // Check for duplicate name in the same category
        const isDuplicate = existingAlbums.some(a =>
            a.category === category &&
            a.name.toLowerCase() === trimmedName.toLowerCase()
        );

        if (isDuplicate) {
            alert(`Album tên "${trimmedName}" đã tồn tại trong nhóm ${category}. Vui lòng chọn tên khác.`);
            return;
        }

        // Construct full name with code to match automation
        const fullName = conceptCode ? `${conceptCode} - ${trimmedName}` : trimmedName;
        onSave({
            name: fullName,
            category,
            description,
            images,
            coverImage: coverImage || images[0], // Ensure cover is set
            style,
            customStyle: style === 'Khác' ? customStyle : undefined,
            conceptCode: conceptCode, // Pass generated code
            source: 'upload'
        });
    };

    const inputClass = "block w-full rounded-md border-app bg-app-bg shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-2xl" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit}>
                    <div className="p-6 border-b border-app">
                        <h3 className="text-xl font-bold text-app-primary">Tạo Album Concept Mới</h3>
                    </div>
                    <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                        <div className="space-y-4">
                            {/* Name & Code Row */}
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                                <div className="sm:col-span-1">
                                    <label className="block text-sm font-medium text-app-secondary mb-1">Mã số (Tự động)</label>
                                    <input
                                        type="text"
                                        value={conceptCode}
                                        onChange={(e) => setConceptCode(e.target.value)}
                                        className="block w-full rounded-md border-app bg-gray-100 text-gray-500 shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2"
                                    />
                                </div>
                                <div className="sm:col-span-3">
                                    <label className="block text-sm font-medium text-app-secondary mb-1">Tên Album (Layout) *</label>
                                    <input
                                        type="text"
                                        placeholder="VD: Layout Makeup Hàn Quốc..."
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-app-secondary mb-1">Nhóm Concept</label>
                                    <select
                                        value={category}
                                        onChange={handleCategoryChange}
                                        className="block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary"
                                    >
                                        {safeCategories.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-app-secondary mb-1">Phong cách (Style)</label>
                                    <select
                                        value={style}
                                        onChange={(e) => setStyle(e.target.value as ConceptStyle)}
                                        className="block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary"
                                    >
                                        {CONCEPT_STYLES.map(s => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </div>
                            </div>

                            {style === 'Khác' && (
                                <div>
                                    <label className="block text-sm font-medium text-app-secondary mb-1">Tên phong cách tùy chỉnh</label>
                                    <input
                                        type="text"
                                        value={customStyle}
                                        onChange={(e) => setCustomStyle(e.target.value)}
                                        className="block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary"
                                        placeholder="Nhập tên phong cách..."
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-app-secondary mb-1">Tải ảnh lên (Chọn ảnh bìa bằng cách click vào ảnh)</label>
                                <input
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    onChange={handleImageUpload}
                                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[var(--color-accent-50)] file:text-[var(--color-accent-700)] hover:file:bg-[var(--color-accent-100)] dark:file:bg-[var(--color-accent-900)] dark:file:text-[var(--color-accent-300)]"
                                />
                                {isUploading && (
                                    <div className="mt-2">
                                        <div className="w-full bg-gray-200 rounded-full h-1.5 dark:bg-gray-700 mb-1">
                                            <div className="bg-blue-600 h-1.5 rounded-full transition-all duration-300" style={{ width: '100%' }}></div>
                                        </div>
                                        <p className="text-xs text-blue-600 font-medium animate-pulse">{uploadProgress}</p>
                                    </div>
                                )}
                            </div>

                            {/* Image Preview Grid */}
                            {images.length > 0 && (
                                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 mt-2 max-h-48 overflow-y-auto">
                                    {images.map((img, idx) => (
                                        <div key={idx} className={`relative group aspect-square rounded overflow-hidden border-2 cursor-pointer ${coverImage === img ? 'border-[var(--color-accent-500)] ring-2 ring-[var(--color-accent-500)] ring-opacity-50' : 'border-transparent'}`} onClick={() => setCoverImage(img)}>
                                            <img src={img} alt={`Preview ${idx}`} className="w-full h-full object-cover" />
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleRemoveImage(idx); }}
                                                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                            >
                                                <XMarkIcon className="h-3 w-3" />
                                            </button>
                                            {coverImage === img && <div className="absolute bottom-0 left-0 right-0 bg-[var(--color-accent-500)] text-white text-[10px] text-center font-bold">Ảnh bìa</div>}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="flex justify-end p-4 bg-app-bg/50 border-t border-app space-x-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md font-medium text-sm transition-colors dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            disabled={!name || images.length === 0}
                            className="px-4 py-2 bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white rounded-md font-medium text-sm shadow-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Tạo
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const EditAlbumModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (album: GalleryAlbum) => void;
    album: GalleryAlbum;
    existingAlbums: GalleryAlbum[];
}> = ({ isOpen, onClose, onSave, album, existingAlbums }) => {
    const { serviceCategories } = useSettings();
    const categories = (serviceCategories && serviceCategories.length > 0) ? serviceCategories : COMBO_CATEGORIES;

    // State
    const [name, setName] = useState('');
    const [conceptCode, setConceptCode] = useState('');
    const [category, setCategory] = useState<ComboCategory>(categories[0]);
    const [description, setDescription] = useState('');
    const [images, setImages] = useState<string[]>([]);
    const [coverImage, setCoverImage] = useState<string>('');
    const [style, setStyle] = useState<ConceptStyle>('Hàn Quốc');
    const [customStyle, setCustomStyle] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState('');

    useEffect(() => {
        if (isOpen && album) {
            // Parse Name and Code
            let parsedName = album.name;
            let parsedCode = album.conceptCode || '';

            // If no explicit code, try parsing from name pattern "CODE - Name"
            if (!parsedCode) {
                const match = album.name.match(/^([A-Z]+[0-9]+)\s-\s(.+)$/);
                if (match) {
                    parsedCode = match[1];
                    parsedName = match[2];
                }
            } else {
                // If code exists, strip it from name for display if it's there
                if (parsedName.startsWith(`${parsedCode} - `)) {
                    parsedName = parsedName.substring(`${parsedCode} - `.length);
                }
            }

            setName(parsedName);
            setConceptCode(parsedCode);
            setCategory(album.category);
            setDescription(album.description || '');
            setImages(album.images || []);
            setCoverImage(album.coverImage || (album.images && album.images.length > 0 ? album.images[0] : ''));
            setStyle(album.style || 'Hàn Quốc');
            setCustomStyle(album.customStyle || '');
        }
    }, [isOpen, album]);

    const handleSave = () => {
        const fullName = conceptCode ? `${conceptCode} - ${name}` : name;

        // Handle Custom Style Logic
        const finalCustomStyle = style === 'Khác' ? customStyle : undefined;

        onSave({
            ...album,
            name: fullName,
            conceptCode: conceptCode,
            category,
            description,
            images,
            style,
            customStyle: finalCustomStyle,
            coverImage: coverImage || (images.length > 0 ? images[0] : undefined)
        });
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setIsUploading(true);
            setUploadProgress('Đang chuẩn bị...');
            const files = Array.from(e.target.files) as File[];
            const total = files.length;
            let processed = 0;

            try {
                const urls: string[] = [];
                for (const file of files) {
                    try {
                        const url = await uploadImage(file, 'gallery');
                        urls.push(url);
                        processed++;
                        setUploadProgress(`Đang tải lên ${processed}/${total} ảnh...`);
                    } catch (err) {
                        console.error("Failed to upload edit image:", file.name, err);
                        processed++;
                    }
                }

                setImages(prev => {
                    const newImages = [...prev, ...urls];
                    if (!coverImage && newImages.length > 0) setCoverImage(newImages[0]);
                    return newImages;
                });
            } catch (error) {
                console.error("Error reading/compressing files:", error);
                alert("Đã xảy ra lỗi khi xử lý ảnh.");
            } finally {
                setIsUploading(false);
                setUploadProgress('');
            }
        }
    };

    const handleRemoveImage = (index: number) => {
        const removedImage = images[index];
        const newImages = images.filter((_, i) => i !== index);
        setImages(newImages);
        if (coverImage === removedImage) {
            setCoverImage(newImages.length > 0 ? newImages[0] : '');
        }
    };

    const handleRemoveAllImages = () => {
        if (window.confirm('Bạn có chắc chắn muốn xóa toàn bộ ảnh trong album này?')) {
            setImages([]);
            setCoverImage('');
        }
    };

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) {
            alert('Vui lòng nhập tên album.');
            return;
        }
        handleSave();
    };

    const inputClass = "block w-full rounded-md border-app bg-app-bg shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-2xl" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit}>
                    <div className="p-6 border-b border-app">
                        <h3 className="text-xl font-bold text-app-primary">Chỉnh sửa Album Concept</h3>
                    </div>
                    <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                        <div className="space-y-4">
                            {/* Name & Code Row */}
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                                <div className="sm:col-span-1">
                                    <label className={labelClass}>Mã số</label>
                                    <div className="flex gap-1">
                                        <input
                                            type="text"
                                            value={conceptCode}
                                            onChange={(e) => setConceptCode(e.target.value)}
                                            className="block w-full rounded-md border-app bg-gray-100 text-gray-500 shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2"
                                            placeholder="Tự động..."
                                        />
                                        {!conceptCode && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const prefixMap: Record<string, string> = { 'Baby': 'BB', 'Cưới Studio': 'CS', 'Gia đình': 'GD', 'Couple': 'CP', 'Bầu': 'BAU', 'Concept': 'CON' };
                                                    const prefix = prefixMap[category] || 'GEN';
                                                    const count = existingAlbums.filter(a => a.category === category).length + 1;
                                                    setConceptCode(`${prefix}${count.toString().padStart(2, '0')}`);
                                                }}
                                                className="px-2 py-1 bg-blue-100 text-blue-600 rounded text-xs hover:bg-blue-200"
                                                title="Tạo mã"
                                            >
                                                Tạo
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <div className="sm:col-span-3">
                                    <label className={labelClass}>Tên Album (Layout) *</label>
                                    <input
                                        type="text"
                                        placeholder="VD: Layout Makeup Hàn Quốc..."
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className={labelClass}>Nhóm Concept</label>
                                    <select
                                        value={category}
                                        onChange={(e) => setCategory(e.target.value as ComboCategory)}
                                        className={inputClass}
                                    >
                                        {categories.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className={labelClass}>Phong cách (Style)</label>
                                    <select
                                        value={style}
                                        onChange={(e) => setStyle(e.target.value as ConceptStyle)}
                                        className={inputClass}
                                    >
                                        {CONCEPT_STYLES.map(s => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </div>
                            </div>

                            {style === 'Khác' && (
                                <div>
                                    <label className={labelClass}>Tên phong cách tùy chỉnh</label>
                                    <input
                                        type="text"
                                        value={customStyle}
                                        onChange={(e) => setCustomStyle(e.target.value)}
                                        className={inputClass}
                                        placeholder="Nhập tên phong cách..."
                                    />
                                </div>
                            )}

                            <div>
                                <label className={labelClass}>Mô tả</label>
                                <textarea
                                    placeholder="Mô tả ý tưởng, câu chuyện..."
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    rows={3}
                                    className={inputClass}
                                />
                            </div>

                            {/* Image Upload Area */}
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <label className={labelClass}>
                                        Tải ảnh lên <span className="text-xs font-normal text-gray-400">(Click vào ảnh để chọn làm bìa)</span>
                                    </label>
                                    {images.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={handleRemoveAllImages}
                                            className="text-xs text-red-500 hover:text-red-700 font-medium hover:underline flex items-center gap-1"
                                        >
                                            <TrashIcon className="h-3 w-3" /> Xóa toàn bộ ảnh
                                        </button>
                                    )}
                                </div>
                                <input
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    onChange={handleImageUpload}
                                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[var(--color-accent-50)] file:text-[var(--color-accent-700)] hover:file:bg-[var(--color-accent-100)] dark:file:bg-[var(--color-accent-900)] dark:file:text-[var(--color-accent-300)]"
                                />
                                {isUploading && (
                                    <div className="mt-2">
                                        <div className="w-full bg-gray-200 rounded-full h-1.5 dark:bg-gray-700 mb-1">
                                            <div className="bg-blue-600 h-1.5 rounded-full transition-all duration-300" style={{ width: '100%' }}></div>
                                        </div>
                                        <p className="text-xs text-blue-600 font-medium animate-pulse">{uploadProgress}</p>
                                    </div>
                                )}
                            </div>

                            {/* Image Preview Grid */}
                            {images.length > 0 && (
                                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 mt-2 max-h-48 overflow-y-auto">
                                    {images.map((img, idx) => (
                                        <div key={idx} className={`relative group aspect-square rounded overflow-hidden border-2 cursor-pointer ${coverImage === img ? 'border-[var(--color-accent-500)] ring-2 ring-[var(--color-accent-500)] ring-opacity-50' : 'border-transparent'}`} onClick={() => setCoverImage(img)}>
                                            <img src={img} alt={`Preview ${idx}`} className="w-full h-full object-cover" />
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleRemoveImage(idx); }}
                                                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                            >
                                                <XMarkIcon className="h-3 w-3" />
                                            </button>
                                            {coverImage === img && <div className="absolute bottom-0 left-0 right-0 bg-[var(--color-accent-500)] text-white text-[10px] text-center font-bold">Ảnh bìa</div>}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="flex justify-end p-4 bg-app-bg/50 border-t border-app space-x-3">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md font-medium text-sm transition-colors dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                        >
                            Hủy
                        </button>
                        <button type="submit" className="px-6 py-2 text-sm rounded-md bg-blue-600 text-white hover:bg-blue-700">Lưu thay đổi</button>
                    </div >
                </form >
            </div >
        </div >
    );
};

// --- NEW MODAL: Missing Inventory Warning ---
const MissingInventoryModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    items: InventoryItem[];
}> = ({ isOpen, onClose, items }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[100] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-lg p-6 relative border-l-4 border-yellow-500" onClick={e => e.stopPropagation()}>
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"><XMarkIcon className="h-6 w-6" /></button>
                <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-yellow-100 rounded-full text-yellow-600">
                        <ExclamationTriangleIcon className="h-6 w-6" />
                    </div>
                    <h3 className="text-xl font-bold text-app-primary">Cảnh báo: Trang phục thiếu</h3>
                </div>
                <p className="text-sm text-app-secondary mb-4">
                    Các trang phục sau đây có trong Concept này nhưng hiện tại trong kho đã bị đánh dấu là "Loại bỏ" (Hỏng/Mất) hoặc không còn phiên bản nào sử dụng được:
                </p>
                <div className="space-y-3 max-h-60 overflow-y-auto">
                    {items.map(item => (
                        <div key={item.id} className="flex items-center gap-3 p-2 bg-red-50 dark:bg-red-900/20 rounded border border-red-100 dark:border-red-800">
                            <img src={item.imageUrl} alt={item.name} className="w-10 h-10 rounded object-cover" />
                            <div>
                                <p className="font-bold text-sm text-red-700 dark:text-red-300">{item.name}</p>
                                <p className="text-xs text-red-600 dark:text-red-400 font-mono">{item.id}</p>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="mt-6 flex justify-end">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded text-sm font-bold text-gray-700">Đã hiểu</button>
                </div>
            </div>
        </div>
    );
};


const ConceptsView: React.FC<{
    musicLibrary: MusicLibrary,
    onSlideshowStart: (album: GalleryAlbum) => void,
    filterType: 'concepts' | 'makeup_layouts' // Distinguish between general concepts and makeup specific layouts
}> = ({ musicLibrary, onSlideshowStart, filterType }) => {
    const { galleryAlbums, updateGalleryAlbum, addGalleryAlbum, deleteGalleryAlbum, contracts } = useContracts();
    const { inventoryItems } = useInventory(); // Correctly use useInventory here
    const { user, checkPermission } = useAuth();
    const { serviceCategories, hiddenServiceCategories } = useSettings();
    const allCategories = (serviceCategories && serviceCategories.length > 0) ? serviceCategories : COMBO_CATEGORIES;
    const categories = useMemo(() => allCategories.filter(c => !hiddenServiceCategories.includes(c)), [allCategories, hiddenServiceCategories]);
    const [activeTab, setActiveTab] = useState<ComboCategory>(categories[0] || 'Khác');

    // Update activeTab if categories change and current tab is invalid
    useEffect(() => {
        if (categories.length > 0 && !categories.includes(activeTab)) {
            setActiveTab(categories[0]);
        }
    }, [categories, activeTab]);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [editingAlbum, setEditingAlbum] = useState<GalleryAlbum | null>(null);
    const [isDownloading, setIsDownloading] = useState(false);

    // --- SEARCH & SORT STATE ---
    const [searchTerm, setSearchTerm] = useState('');
    const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'popular'>('newest');

    // New State for Warning Modal
    const [missingModalData, setMissingModalData] = useState<{ isOpen: boolean, items: InventoryItem[] }>({ isOpen: false, items: [] });

    // --- DATE FILTER STATE ---
    const [filterDateType, setFilterDateType] = useState<'all' | 'month' | 'year' | 'range'>('all');
    const [filterMonth, setFilterMonth] = useState<string>(new Date().toISOString().slice(0, 7));
    const [filterYear, setFilterYear] = useState<number>(new Date().getFullYear());
    const [filterStartDate, setFilterStartDate] = useState<string>('');
    const [filterEndDate, setFilterEndDate] = useState<string>('');

    // Permission Check: Director or Leader can edit
    // IMPORTANT: Sale team can view but CANNOT edit.
    // Freelancers: Can view relevant tabs (filtered in parent), but NOT edit.
    const isFreelancer = user?.title === 'Freelancer';
    const canEdit = !isFreelancer && checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);

    // --- HELPER: Count Usage ---
    const getAlbumUsageCount = useMemo(() => {
        const counts: Record<string, number> = {};
        galleryAlbums.forEach(album => {
            let count = 0;
            contracts.forEach(c => {
                if (c.status === 'Đã hủy') return;
                const mainItem = c.items.find(i => i.type === 'Gói Combo');
                if (mainItem && mainItem.shootDayInfo) {
                    // Check direct conceptId binding or code match
                    const hasConcept = mainItem.shootDayInfo.concepts.some(con =>
                        con.conceptId === album.id ||
                        (album.conceptCode && con.conceptName && con.conceptName.includes(album.conceptCode)) // Loose match on code/name
                    );
                    if (hasConcept) count++;
                }
            });
            counts[album.id] = count;
        });
        return counts;
    }, [galleryAlbums, contracts]);

    const albumsByCategory = useMemo(() => {
        const filteredAlbums = galleryAlbums.filter(album => {
            if (filterType === 'makeup_layouts') return album.customStyle === 'Layout Makeup';
            if (filterType === 'concepts') return album.customStyle !== 'Layout Makeup';
            return true;
        });

        // Apply Search
        let searched = filteredAlbums;
        if (searchTerm.trim()) {
            const lowerTerm = searchTerm.toLowerCase();
            searched = filteredAlbums.filter(a =>
                a.name.toLowerCase().includes(lowerTerm) ||
                (a.conceptCode && a.conceptCode.toLowerCase().includes(lowerTerm)) ||
                (a.style && a.style.toLowerCase().includes(lowerTerm))
            );
        }

        // Apply Date Filter
        if (filterDateType !== 'all') {
            searched = searched.filter(a => {
                const parts = a.id.split('-');
                if (parts.length < 2) return false;
                const timestamp = parseInt(parts[1]);
                if (isNaN(timestamp)) return false;
                const date = new Date(timestamp);

                if (filterDateType === 'month') {
                    return date.toISOString().slice(0, 7) === filterMonth;
                }
                if (filterDateType === 'year') {
                    return date.getFullYear() === filterYear;
                }
                if (filterDateType === 'range') {
                    // Reset time to 00:00:00 for accurate comparison
                    const d = new Date(timestamp).setHours(0, 0, 0, 0);
                    const start = filterStartDate ? new Date(filterStartDate).setHours(0, 0, 0, 0) : null;
                    const end = filterEndDate ? new Date(filterEndDate).setHours(23, 59, 59, 999) : null;

                    if (start && d < start) return false;
                    if (end && d > end) return false;
                    return true;
                }
                return true;
            });
        }

        // Apply Sorting — hidden albums always go to the bottom
        searched.sort((a, b) => {
            // Hidden albums go to bottom
            if (a.hidden && !b.hidden) return 1;
            if (!a.hidden && b.hidden) return -1;

            if (sortOrder === 'popular') {
                return (getAlbumUsageCount[b.id] || 0) - (getAlbumUsageCount[a.id] || 0);
            }
            const timeA = parseInt(a.id.split('-')[1]) || 0;
            const timeB = parseInt(b.id.split('-')[1]) || 0;
            return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
        });

        // Group
        return searched.reduce((acc, album) => {
            if (!acc[album.category]) acc[album.category] = [];
            acc[album.category].push(album);
            return acc;
        }, {} as Record<string, GalleryAlbum[]>);
    }, [galleryAlbums, filterType, searchTerm, sortOrder, contracts, filterDateType, filterMonth, filterYear, filterStartDate, filterEndDate, getAlbumUsageCount]);

    const handleSaveNewAlbum = async (data: { name: string; category: ComboCategory; description: string; images: string[]; style: ConceptStyle; customStyle?: string; coverImage?: string; conceptCode?: string; source?: 'upload' | 'shoot' }) => {
        const newAlbum: Omit<GalleryAlbum, 'id'> = {
            ...data,
            customStyle: filterType === 'makeup_layouts' ? 'Layout Makeup' : (data.customStyle || data.style || 'Mẫu tự tạo'), // Handle custom styles
            status: 'published'
        };
        const success = await addGalleryAlbum(newAlbum);
        if (success) {
            setIsAddModalOpen(false);
            setActiveTab(data.category);
        } else {
            alert('Lỗi khi tạo album. Vui lòng thử lại.');
        }
    };

    const handleUpdateAlbum = (updatedAlbum: GalleryAlbum) => {
        updateGalleryAlbum(updatedAlbum);
        setEditingAlbum(null);
    };

    const handleDownloadAlbum = async (album: GalleryAlbum) => {
        setIsDownloading(true);
        try {
            const zip = new JSZip();
            const folder = zip.folder(album.name) || zip;

            // Process Images
            await Promise.all(album.images.map(async (imgSrc, idx) => {
                try {
                    const isCover = imgSrc === album.coverImage;
                    // Prepare Image
                    const img = new Image();
                    img.crossOrigin = 'Anonymous';
                    img.src = imgSrc;
                    await new Promise(resolve => { img.onload = resolve; });

                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const ctx = canvas.getContext('2d');
                    if (ctx) {
                        ctx.drawImage(img, 0, 0);

                        // Watermark Logic for Cover
                        if (isCover && album.conceptCode) {
                            const text = album.conceptCode;
                            // Position: 45% from top (moved down 10% from previous 35%)
                            const x = canvas.width / 2;
                            const y = (canvas.height / 2) - (canvas.height * 0.05);

                            const fontSize = canvas.width * 0.04; // 4% width
                            ctx.font = `bold ${fontSize}px sans-serif`;
                            ctx.textAlign = 'center';
                            ctx.textBaseline = 'middle';

                            // Measure text for background box
                            const metrics = ctx.measureText(text);
                            const textWidth = metrics.width;
                            const paddingX = fontSize * 0.6;
                            const paddingY = fontSize * 0.3;
                            const boxWidth = textWidth + (paddingX * 2);
                            const boxHeight = fontSize * 1.4; // Approx height
                            const boxX = x - (boxWidth / 2);
                            const boxY = y - (boxHeight / 2);
                            const radius = fontSize * 0.2; // Rounded corners relative to size

                            // Draw Rounded Rectangle (Black Background)
                            ctx.fillStyle = 'black';
                            ctx.beginPath();
                            ctx.moveTo(boxX + radius, boxY);
                            ctx.lineTo(boxX + boxWidth - radius, boxY);
                            ctx.quadraticCurveTo(boxX + boxWidth, boxY, boxX + boxWidth, boxY + radius);
                            ctx.lineTo(boxX + boxWidth, boxY + boxHeight - radius);
                            ctx.quadraticCurveTo(boxX + boxWidth, boxY + boxHeight, boxX + boxWidth - radius, boxY + boxHeight);
                            ctx.lineTo(boxX + radius, boxY + boxHeight);
                            ctx.quadraticCurveTo(boxX, boxY + boxHeight, boxX, boxY + boxHeight - radius);
                            ctx.lineTo(boxX, boxY + radius);
                            ctx.quadraticCurveTo(boxX, boxY, boxX + radius, boxY);
                            ctx.closePath();
                            ctx.fill();

                            // Draw Text (White)
                            ctx.fillStyle = 'white';
                            ctx.fillText(text, x, y);
                        }

                        const blob = await new Promise<Blob | null>(resolve =>
                            canvas.toBlob(resolve, 'image/jpeg', 0.95)
                        );
                        if (blob) {
                            folder.file(`${isCover ? 'COVER_' : ''}image_${idx + 1}.jpg`, blob);
                        }
                    }
                } catch (e) {
                    console.error("Failed to process image", imgSrc, e);
                }
            }));

            // Generate Zip
            const content = await zip.generateAsync({ type: "blob" });
            saveAs(content, `${album.name}.zip`);

        } catch (error) {
            console.error("Download failed", error);
            alert("Lỗi khi tạo file nén. Vui lòng thử lại.");
        } finally {
            setIsDownloading(false);
        }
    };

    // --- CHECK INVENTORY STATUS FOR ALBUM ---
    const checkAlbumInventoryStatus = (album: GalleryAlbum) => {
        if (!album.linkedInventoryIds || album.linkedInventoryIds.length === 0) return { hasIssue: false, missingItems: [] };

        const missingItems: InventoryItem[] = [];
        let hasIssue = false;

        album.linkedInventoryIds.forEach(id => {
            const item = inventoryItems.find(i => i.id === id);
            if (!item) return; // Item deleted from DB?

            // Logic: Check if ALL variants are 'Loại bỏ' OR if there are NO active variants
            // Simplified: Check if *any* variant is usable (Sẵn sàng, Đang thuê, Chờ lấy)
            const hasUsableVariant = item.variants.some(v => v.status !== 'Loại bỏ');

            if (!hasUsableVariant) {
                hasIssue = true;
                missingItems.push(item);
            }
        });

        return { hasIssue, missingItems };
    };

    // --- RENDER ---
    const displayedAlbums = albumsByCategory[activeTab] || [];

    return (
        <div className="space-y-6">
            {/* ... Modal Rendering ... */}
            <NewAlbumModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                onSave={handleSaveNewAlbum}
                defaultCategory={activeTab}
                existingAlbums={galleryAlbums}
            />
            {editingAlbum && (
                <EditAlbumModal
                    isOpen={!!editingAlbum}
                    onClose={() => setEditingAlbum(null)}
                    onSave={handleUpdateAlbum}
                    album={editingAlbum}
                    existingAlbums={galleryAlbums}
                />
            )}
            <MissingInventoryModal
                isOpen={missingModalData.isOpen}
                onClose={() => setMissingModalData({ isOpen: false, items: [] })}
                items={missingModalData.items}
            />

            {/* Header / Controls */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-app pb-4">
                <h3 className="text-2xl font-bold text-app-primary">
                    {filterType === 'makeup_layouts' ? 'Thư viện Layout Makeup' : 'Thư viện Concept Chụp'}
                </h3>
                {canEdit && (
                    <button
                        onClick={() => setIsAddModalOpen(true)}
                        className="flex items-center gap-2 bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white px-4 py-2 rounded-lg shadow transition-colors text-sm font-bold"
                    >
                        <PlusIcon className="h-5 w-5" />
                        <span>Tạo Album Mới</span>
                    </button>
                )}
            </div>

            {/* Filters & Tabs */}
            <div className="flex flex-col gap-4">
                {/* Search & Sort Bar */}
                <div className="flex flex-col sm:flex-row gap-3 bg-app-card p-3 rounded-lg border border-app shadow-sm">
                    <div className="relative flex-1">
                        <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Tìm kiếm theo tên, mã số, style..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 rounded-md border-app bg-app-bg text-sm focus:ring-1 focus:ring-[var(--color-accent-500)]"
                        />
                    </div>

                    {/* Date Filters */}
                    <div className="flex flex-col sm:flex-row gap-3 items-center">
                        <div className="flex items-center gap-2">
                            <CalendarSolidIcon className="h-5 w-5 text-gray-400" />
                            <span className="text-sm font-medium text-app-secondary whitespace-nowrap">Lọc thời gian:</span>
                            <select
                                value={filterDateType}
                                onChange={e => setFilterDateType(e.target.value as any)}
                                className="bg-app-bg border-app rounded-md text-sm py-2 px-3 focus:ring-1 focus:ring-[var(--color-accent-500)]"
                            >
                                <option value="all">Tất cả</option>
                                <option value="month">Theo Tháng</option>
                                <option value="year">Theo Năm</option>
                                <option value="range">Khoảng thời gian</option>
                            </select>
                        </div>

                        {filterDateType === 'month' && (
                            <input
                                type="month"
                                value={filterMonth}
                                onChange={e => setFilterMonth(e.target.value)}
                                className="bg-app-bg border-app rounded-md text-sm py-2 px-3 focus:ring-1 focus:ring-[var(--color-accent-500)]"
                            />
                        )}

                        {filterDateType === 'year' && (
                            <select
                                value={filterYear}
                                onChange={e => setFilterYear(parseInt(e.target.value))}
                                className="bg-app-bg border-app rounded-md text-sm py-2 px-3 focus:ring-1 focus:ring-[var(--color-accent-500)]"
                            >
                                {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(year => (
                                    <option key={year} value={year}>{year}</option>
                                ))}
                            </select>
                        )}

                        {filterDateType === 'range' && (
                            <div className="flex items-center gap-2">
                                <input
                                    type="date"
                                    value={filterStartDate}
                                    onChange={e => setFilterStartDate(e.target.value)}
                                    className="bg-app-bg border-app rounded-md text-sm py-2 px-3 focus:ring-1 focus:ring-[var(--color-accent-500)]"
                                />
                                <span className="text-gray-400">-</span>
                                <input
                                    type="date"
                                    value={filterEndDate}
                                    onChange={e => setFilterEndDate(e.target.value)}
                                    className="bg-app-bg border-app rounded-md text-sm py-2 px-3 focus:ring-1 focus:ring-[var(--color-accent-500)]"
                                />
                            </div>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <FunnelIcon className="h-5 w-5 text-gray-400" />
                        <span className="text-sm font-medium text-app-secondary whitespace-nowrap">Sắp xếp:</span>
                        <select
                            value={sortOrder}
                            onChange={e => setSortOrder(e.target.value as any)}
                            className="bg-app-bg border-app rounded-md text-sm py-2 px-3 focus:ring-1 focus:ring-[var(--color-accent-500)]"
                        >
                            <option value="newest">Mới nhất</option>
                            <option value="oldest">Cũ nhất</option>
                            <option value="popular">Phổ biến nhất</option>
                        </select>
                    </div>
                </div>

                {/* Categories Tabs - Scrollable */}
                <div className="overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
                    <div className="flex gap-2 min-w-max">
                        {categories.map(cat => (
                            <button
                                key={cat}
                                onClick={() => setActiveTab(cat)}
                                className={`px-4 py-2 rounded-full text-sm font-bold transition-all whitespace-nowrap
                                    ${activeTab === cat
                                        ? 'bg-[var(--color-accent-600)] text-white shadow-md transform scale-105'
                                        : 'bg-app-card text-app-secondary hover:bg-app-hover border border-app'}`}
                            >
                                {cat}
                                <span className={`ml-2 text-xs opacity-80 py-0.5 px-1.5 rounded-full ${activeTab === cat ? 'bg-white/20' : 'bg-gray-200 dark:bg-gray-700'}`}>
                                    {albumsByCategory[cat]?.length || 0}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Gallery Grid - Professional Masonry-like Look */}
            {displayedAlbums.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {displayedAlbums.map(album => {
                        const { hasIssue, missingItems } = checkAlbumInventoryStatus(album);
                        return (
                            <div key={album.id} className={`group rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col h-full relative ${album.hidden ? 'bg-gray-200 dark:bg-gray-800 border-2 border-dashed border-orange-400 opacity-70' : 'bg-app-card border border-app'}`}>
                                {/* Card Image */}
                                <div
                                    className="relative aspect-[4/3] overflow-hidden cursor-pointer bg-gray-100 dark:bg-gray-800"
                                    onClick={() => onSlideshowStart(album)}
                                >
                                    <img
                                        src={album.coverImage || album.images[0]}
                                        alt={album.name}
                                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                        loading="lazy"
                                    />
                                    {/* Overlay Gradient */}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                                    {/* Top Badge: Code or Hidden Status */}
                                    {album.hidden ? (
                                        <div className="absolute top-3 left-3 bg-orange-500 text-white text-xs font-bold px-2 py-1 rounded shadow-lg backdrop-blur-sm z-20 flex items-center gap-1">
                                            <EyeSlashIcon className="h-3 w-3" />
                                            Đã ẩn
                                        </div>
                                    ) : album.conceptCode && (
                                        <div className="absolute top-3 left-3 bg-[var(--color-accent-600)] text-white text-xs font-bold px-2 py-1 rounded shadow-lg backdrop-blur-sm bg-opacity-90 z-20">
                                            {album.conceptCode}
                                        </div>
                                    )}

                                    {/* Inventory Warning */}
                                    {hasIssue && (
                                        <div
                                            className="absolute top-3 right-3 z-20 cursor-pointer animate-pulse"
                                            onClick={(e) => { e.stopPropagation(); setMissingModalData({ isOpen: true, items: missingItems }); }}
                                        >
                                            <div className="bg-yellow-100 p-1.5 rounded-full shadow-md text-yellow-600 border border-white">
                                                <ExclamationTriangleIcon className="h-5 w-5" />
                                            </div>
                                        </div>
                                    )}

                                    {/* Top Rights Actions (Hover) */}
                                    <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-[-10px] group-hover:translate-y-0 z-20">
                                        {canEdit && (
                                            <button
                                                onClick={(e) => { e.stopPropagation(); setEditingAlbum(album); }}
                                                className="p-2 bg-white/90 dark:bg-gray-800/90 text-blue-600 rounded-full shadow hover:bg-white hover:scale-110 active:scale-95 transition-all"
                                                title="Chỉnh sửa"
                                            >
                                                <PencilIcon className="h-4 w-4" />
                                            </button>
                                        )}
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleDownloadAlbum(album); }}
                                            className="p-2 bg-white/90 dark:bg-gray-800/90 text-green-600 rounded-full shadow hover:bg-white hover:scale-110 active:scale-95 transition-all"
                                            title="Tải Album"
                                            disabled={isDownloading}
                                        >
                                            <ArrowDownTrayIcon className={`h-4 w-4 ${isDownloading ? 'animate-bounce' : ''}`} />
                                        </button>
                                        {canEdit && (
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleUpdateAlbum({ ...album, hidden: !album.hidden }); }}
                                                className={`p-2 rounded-full shadow hover:scale-110 active:scale-95 transition-all ${album.hidden ? 'bg-orange-100 dark:bg-orange-900/50 text-orange-600' : 'bg-white/90 dark:bg-gray-800/90 text-gray-500'}`}
                                                title={album.hidden ? 'Hiện album' : 'Ẩn album khỏi trang khách'}
                                            >
                                                {album.hidden ? <EyeIcon className="h-4 w-4" /> : <EyeSlashIcon className="h-4 w-4" />}
                                            </button>
                                        )}
                                        {canEdit && (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (window.confirm(`Xóa album "${album.name}"? Hành động này không thể hoàn tác.`)) {
                                                        deleteGalleryAlbum(album.id);
                                                    }
                                                }}
                                                className="p-2 bg-white/90 dark:bg-gray-800/90 text-red-500 rounded-full shadow hover:bg-red-50 hover:scale-110 active:scale-95 transition-all"
                                                title="Xóa album"
                                            >
                                                <TrashIcon className="h-4 w-4" />
                                            </button>
                                        )}
                                    </div>

                                    {/* Hover Info */}
                                    <div className="absolute bottom-3 left-3 right-3 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-20">
                                        <div className="flex items-center gap-2 text-xs mb-1">
                                            <PhotoIcon className="h-3 w-3" />
                                            <span>{album.images.length} ảnh</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Card Content */}
                                <div className="p-4 flex flex-col flex-1">
                                    <h4 className="font-bold text-app-primary text-lg truncate mb-1" title={album.name}>{album.name}</h4>
                                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                                            {album.style}
                                        </span>
                                        {album.customStyle && album.customStyle !== 'Layout Makeup' && (
                                            <span className="text-xs px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 truncate max-w-[150px]">
                                                {album.customStyle}
                                            </span>
                                        )}
                                        {/* Source Badge */}
                                        <span className={`text-[10px] px-1.5 py-0.5 rounded border ${album.source === 'shoot' ? 'bg-purple-50 border-purple-200 text-purple-600' : 'bg-green-50 border-green-200 text-green-600'}`}>
                                            {album.source === 'shoot' ? 'Shooting' : 'Gallery'}
                                        </span>
                                    </div>
                                    <p className="text-sm text-app-secondary line-clamp-2 mb-3 flex-1">{album.description || 'Chưa có mô tả...'}</p>

                                    {/* Footer Info */}
                                    <div className="pt-3 border-t border-app flex items-center justify-between text-xs text-app-secondary">
                                        <span>Danh mục: <span className="font-medium text-app-primary">{album.category}</span></span>
                                        <div className="flex items-center gap-2">
                                            {/* Creation Date */}
                                            {getCreationDateFromId(album.id) && (
                                                <span title="Ngày tạo">
                                                    <CalendarSolidIcon className="h-3 w-3 inline mr-1 -mt-0.5 text-gray-400" />
                                                    {getCreationDateFromId(album.id)}
                                                </span>
                                            )}

                                            {/* Usage Count (Managers Only) */}
                                            {canEdit && (
                                                <span title="Số lượt khách chọn concept này" className="flex items-center gap-1 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 px-1.5 py-0.5 rounded font-bold">
                                                    <UserGroupSolidIcon className="h-3 w-3" />
                                                    {getAlbumUsageCount[album.id] || 0}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-20 bg-app-card rounded-xl border border-dashed border-app">
                    <ArchiveBoxSolidIcon className="h-16 w-16 text-gray-300 mb-4" />
                    <p className="text-lg font-medium text-app-secondary">Không tìm thấy album nào.</p>
                    <p className="text-sm text-gray-400">Thử thay đổi bộ lọc hoặc tạo album mới.</p>
                </div>
            )}
        </div>
    );
};


// ===================================================================================
// TAB 4: MUSIC LIBRARY VIEW
// ===================================================================================
const MusicLibraryView: React.FC<{
    initialMusicLibrary: MusicLibrary;
    onSaveLibrary: (newLibrary: MusicLibrary) => void;
}> = ({ initialMusicLibrary, onSaveLibrary }) => {
    const [localLibrary, setLocalLibrary] = useState<MusicLibrary>(initialMusicLibrary);
    const [hasChanges, setHasChanges] = useState(false);
    const { checkPermission } = useAuth();
    const { serviceCategories } = useSettings();
    const categories = (serviceCategories && serviceCategories.length > 0) ? serviceCategories : COMBO_CATEGORIES;

    // Only Managers/Leaders can edit music
    const canEditMusic = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);

    useEffect(() => {
        setLocalLibrary(initialMusicLibrary);
        setHasChanges(false);
    }, [initialMusicLibrary]);

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>, category: ComboCategory) => {
        if (!canEditMusic) return;
        const files = event.target.files;
        if (!files) return;

        const newTracks: MusicTrack[] = [];

        for (const file of Array.from(files)) {
            if ((file as File).type.startsWith('audio/')) {
                try {
                    const url = await uploadImage(file as File, 'music');
                    newTracks.push({
                        id: `music-${Date.now()}-${(file as File).name}-${Math.random()}`,
                        name: (file as File).name,
                        url: url
                    });
                } catch (error) {
                    console.error("Error uploading audio file:", error);
                }
            }
        }

        if (newTracks.length > 0) {
            setLocalLibrary(prev => {
                const existingTracks = prev[category] || [];
                return {
                    ...prev,
                    [category]: [...existingTracks, ...newTracks]
                };
            });
            setHasChanges(true);
        }
    };

    const handleDeleteTrack = async (category: ComboCategory, trackId: string) => {
        if (!canEditMusic) return;
        let trackUrl: string | undefined;
        setLocalLibrary(prev => {
            const tracks = prev[category] || [];
            const track = tracks.find(t => t.id === trackId);
            trackUrl = track?.url;
            return {
                ...prev,
                [category]: tracks.filter(t => t.id !== trackId)
            };
        });
        setHasChanges(true);
        // Clean up audio file from Storage
        if (trackUrl) {
            const { deleteStorageUrls } = await import('../../services/uploadService');
            await deleteStorageUrls([trackUrl]);
        }
    };

    const handleSave = () => {
        onSaveLibrary(localLibrary);
        setHasChanges(false);
    };

    const handleDiscard = () => {
        setLocalLibrary(initialMusicLibrary);
        setHasChanges(false);
    };

    return (
        <div className="space-y-6 pb-20">
            <h3 className="text-2xl font-bold text-app-primary">Thư viện Âm nhạc</h3>
            <p className="text-app-secondary">Tải lên và quản lý nhạc nền cho các slideshow album concept.</p>
            {!canEditMusic && <p className="text-sm text-orange-500 italic">Bạn không có quyền chỉnh sửa thư viện nhạc.</p>}

            <div className="space-y-8">
                {categories.map(category => (
                    <div key={category} className="p-4 bg-app-card rounded-lg border border-app">
                        <h4 className="font-semibold text-app-primary mb-3">{category}</h4>
                        <div className="space-y-2">
                            {(localLibrary[category] || []).map(track => (
                                <div key={track.id} className="flex items-center justify-between p-2 bg-app-bg rounded-md">
                                    <div className="flex items-center gap-3">
                                        <MusicalNoteIcon className="h-5 w-5 text-[var(--color-accent-500)]" />
                                        <span className="text-sm">{track.name}</span>
                                    </div>
                                    {canEditMusic && (
                                        <button onClick={() => handleDeleteTrack(category, track.id)} className="p-1 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-full">
                                            <XMarkIcon className="h-4 w-4" />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                        {canEditMusic && (
                            <div className="mt-4">
                                <label className="text-sm font-semibold text-white bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] px-4 py-2 rounded-md cursor-pointer transition-colors">
                                    + Tải nhạc lên cho nhóm {category}
                                    <input type="file" multiple accept="audio/*" className="hidden" onChange={e => handleFileChange(e, category)} />
                                </label>
                            </div>
                        )}
                    </div>
                ))}
            </div>
            {hasChanges && canEditMusic && (
                <div className="fixed bottom-0 left-64 right-0 bg-app-card border-t border-app p-4 shadow-lg z-20 flex justify-end items-center gap-4 animate-fade-in">
                    <p className="text-sm font-semibold text-yellow-600">Bạn có thay đổi chưa lưu.</p>
                    <button
                        onClick={handleDiscard}
                        className="px-4 py-2 text-sm font-semibold rounded-md bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500"
                    >
                        Hủy bỏ
                    </button>
                    <button
                        onClick={handleSave}
                        className="px-6 py-2 text-sm font-semibold rounded-md bg-green-600 text-white hover:bg-green-700 shadow"
                    >
                        Lưu thay đổi
                    </button>
                </div>
            )}
        </div>
    );
}

// ===================================================================================
// TAB 6: CATALOG PDF VIEW (NEW)
// ===================================================================================
const NewCatalogModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: Omit<CatalogItem, 'id' | 'uploadDate'>) => void;
}> = ({ isOpen, onClose, onSave }) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [pdfUrl, setPdfUrl] = useState('');
    const [isUploading, setIsUploading] = useState(false);

    if (!isOpen) return null;

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setIsUploading(true);
            const file = e.target.files[0];
            if (file.type !== 'application/pdf') {
                alert('Chỉ chấp nhận file PDF.');
                setIsUploading(false);
                return;
            }
            try {
                const url = await uploadImage(file, 'catalogs');
                setPdfUrl(url);
                if (!name) setName(file.name.replace('.pdf', ''));
            } catch (error) {
                console.error("Error uploading file:", error);
                alert("Lỗi tải file.");
            } finally {
                setIsUploading(false);
            }
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !pdfUrl) {
            alert('Vui lòng nhập tên và tải lên file PDF.');
            return;
        }
        onSave({ name, description, pdfUrl });
        onClose();
    };

    const inputClass = "block w-full rounded-md border-app bg-app-bg shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-lg" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit}>
                    <div className="p-6 border-b border-app"><h3 className="text-xl font-bold text-app-primary">Thêm Catalog PDF Mới</h3></div>
                    <div className="p-6 space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-app-secondary mb-1">Tải File PDF *</label>
                            <input type="file" accept=".pdf" onChange={handleFileUpload} className="block w-full text-sm text-app-secondary file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[var(--color-accent-50)] file:text-[var(--color-accent-700)] hover:file:bg-[var(--color-accent-100)]" />
                            {isUploading && <p className="text-xs text-blue-500 mt-1">Đang xử lý file...</p>}
                            {pdfUrl && <p className="text-xs text-green-600 mt-1 font-bold">✓ Đã tải lên</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-app-secondary mb-1">Tên Catalog *</label>
                            <input type="text" value={name} onChange={e => setName(e.target.value)} className={inputClass} required placeholder="VD: Bảng giá 2025..." />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-app-secondary mb-1">Mô tả ngắn</label>
                            <textarea value={description} onChange={e => setDescription(e.target.value)} className={inputClass} rows={2} placeholder="Mô tả nội dung..." />
                        </div>
                    </div>
                    <div className="flex justify-end p-4 bg-app-bg/50 border-t border-app gap-3">
                        <button type="button" onClick={onClose} className="px-4 py-2 rounded-md bg-gray-200 hover:bg-gray-300 text-sm">Hủy</button>
                        <button type="submit" disabled={!pdfUrl} className="px-6 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700 text-sm disabled:opacity-50">Lưu</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const CatalogView: React.FC<{ catalogs: CatalogItem[], onAdd: (c: Omit<CatalogItem, 'id' | 'uploadDate'>) => void, onDelete: (id: string) => void }> = ({ catalogs, onAdd, onDelete }) => {
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const { checkPermission } = useAuth();
    const canEdit = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);

    return (
        <div className="space-y-6">
            <NewCatalogModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} onSave={onAdd} />
            <div className="flex justify-between items-center">
                <div>
                    <h3 className="text-2xl font-bold text-app-primary">Catalog & Báo giá (PDF)</h3>
                    <p className="text-app-secondary">Quản lý các file PDF giới thiệu sản phẩm, bảng giá để hiển thị cho khách hàng.</p>
                </div>
                {canEdit && (
                    <button onClick={() => setIsAddModalOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-[var(--color-accent-600)] text-white font-semibold rounded-md text-sm shadow-md hover:bg-[var(--color-accent-700)] transition-colors">
                        <PlusIcon className="h-5 w-5" /> Thêm Catalog
                    </button>
                )}
            </div>

            {catalogs.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {catalogs.map(item => (
                        <div key={item.id} className="bg-app-card rounded-lg border border-app shadow-sm overflow-hidden hover:shadow-md transition-shadow flex flex-col h-full">
                            <div className="p-6 bg-red-50 dark:bg-red-900/20 flex justify-center items-center h-40 border-b border-app">
                                <DocumentTextIcon className="h-20 w-20 text-red-500" />
                            </div>
                            <div className="p-4 flex-grow flex flex-col">
                                <h4 className="font-bold text-app-primary truncate" title={item.name}>{item.name}</h4>
                                <p className="text-xs text-app-secondary mt-1 mb-4 line-clamp-2 flex-grow">{item.description || 'Không có mô tả'}</p>
                                <div className="flex gap-2 mt-auto">
                                    <button
                                        type="button"
                                        onClick={() => handleViewPdf(item.pdfUrl)}
                                        className="flex-1 text-center py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-md text-sm font-semibold transition-colors"
                                    >
                                        Xem/Tải
                                    </button>
                                    {canEdit && (
                                        <button onClick={() => { if (window.confirm('Bạn có chắc muốn xóa?')) onDelete(item.id) }} className="px-3 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-md transition-colors">
                                            <XMarkIcon className="h-5 w-5" />
                                        </button>
                                    )}
                                </div>
                            </div>
                            <div className="bg-app-bg px-4 py-2 text-[10px] text-app-secondary border-t border-app">
                                Upload: {new Date(item.uploadDate).toLocaleDateString('vi-VN')}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 border-2 border-dashed border-app rounded-lg">
                    <p className="text-app-secondary">Chưa có catalog nào.</p>
                    {canEdit && <button onClick={() => setIsAddModalOpen(true)} className="text-sm text-blue-600 hover:underline mt-2 font-medium">Tải lên ngay</button>}
                </div>
            )}
        </div>
    );
};


// ===================================================================================
// MAIN GALLERY COMPONENT
// ===================================================================================
type GalleryTab = 'products' | 'costumes' | 'concepts' | 'music' | 'makeup_layouts' | 'catalogs'; // Added 'catalogs'

interface GalleryProps {
    activePage: Page;
    setActivePage: (page: Page) => void;
}

const pageToTabMap: Record<string, GalleryTab> = {
    'phong-trung-bay-san-pham-anh': 'products',
    'phong-trung-bay-trang-phuc': 'costumes',
    'phong-trung-bay-concept': 'concepts',
    'phong-trung-bay-am-nhac': 'music',
};

const tabToPageMap: Record<GalleryTab, Page> = {
    products: 'phong-trung-bay-san-pham-anh',
    costumes: 'phong-trung-bay-trang-phuc',
    concepts: 'phong-trung-bay-concept',
    music: 'phong-trung-bay-am-nhac',
    makeup_layouts: 'phong-trung-bay-concept',
    catalogs: 'phong-trung-bay-concept', // Or add a dedicated page route
};

const Gallery: React.FC<GalleryProps> = ({ activePage, setActivePage }) => {
    const { musicLibrary, setMusicLibrary, catalogs, addCatalog, deleteCatalog } = useContracts();
    const { checkPermission, user } = useAuth();
    const [slideshowData, setSlideshowData] = useState<{ album: GalleryAlbum, musicUrl: string } | null>(null);

    // Determine permissions
    const isFreelancer = user?.title === 'Freelancer';
    const isManager = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);
    const isMakeup = user?.team === 'Makeup';
    // Sale also has permission to view all but not edit (handled inside components by 'canEdit' or 'isManager')
    const isSale = user?.team === 'Sale';
    const canViewAll = isManager || isSale;

    // Define available tabs based on permissions
    const TABS = useMemo(() => {
        const allTabs: { id: GalleryTab; label: string; icon: React.ReactElement }[] = [
            { id: 'products', label: 'Sản Phẩm Ảnh', icon: <TagIcon className="h-5 w-5" /> },
            { id: 'costumes', label: 'Trang Phục & Phụ Kiện', icon: <TshirtIcon className="h-5 w-5" /> },
            { id: 'concepts', label: 'Concept Chụp', icon: <LightBulbIcon className="h-5 w-5" /> },
            { id: 'makeup_layouts', label: 'Layout Makeup & Làm tóc', icon: <SparklesIcon className="h-5 w-5" /> },
            { id: 'catalogs', label: 'Catalog PDF', icon: <DocumentTextIcon className="h-5 w-5" /> }, // Added Catalog Tab
            { id: 'music', label: 'Âm nhạc', icon: <MusicalNoteIcon className="h-5 w-5" /> },
        ];

        if (canViewAll && !isFreelancer) return allTabs;

        // Freelancer Logic: Restrict Views
        if (isFreelancer) {
            if (isMakeup) {
                return allTabs.filter(t => t.id === 'makeup_layouts');
            }
            if (user?.team === 'Photo' || user?.team === 'Hậu kỳ') {
                return allTabs.filter(t => t.id === 'concepts');
            }
            if (user?.team === 'Lễ Tân') {
                // Freelancer Reception might need costumes? But request implies strict separation
                // Assuming they only need to see what they are assigned, or just concepts for reference.
                // For now, let's allow Costumes for Reception Freelancer as it's their job.
                return allTabs.filter(t => t.id === 'costumes');
            }
            return []; // Other freelancers see nothing?
        }

        // If Makeup staff (Non-freelancer but standard employee)
        if (isMakeup) {
            return allTabs.filter(t => t.id === 'concepts' || t.id === 'music' || t.id === 'makeup_layouts');
        }

        // Other staff (e.g. Photo, Reception if not manager)
        return allTabs.filter(t => t.id === 'concepts' || t.id === 'music' || t.id === 'catalogs');
    }, [canViewAll, isMakeup, isFreelancer, user?.team]);

    // Determine the default/current active tab
    const [activeTab, setActiveTab] = useState<GalleryTab>(() => {
        if (pageToTabMap[activePage] && TABS.find(t => t.id === pageToTabMap[activePage])) {
            return pageToTabMap[activePage];
        }
        return TABS[0]?.id as GalleryTab || 'concepts';
    });

    useEffect(() => {
        const requestedTab = pageToTabMap[activePage];
        if (requestedTab && TABS.find(t => t.id === requestedTab)) {
            setActiveTab(requestedTab);
        } else if (activePage === 'phong-trung-bay') {
            if (TABS.length > 0) {
                const defaultTab = TABS[0].id;
                setActiveTab(defaultTab as GalleryTab);
            }
        }
    }, [activePage, TABS]);

    const handleTabClick = (tabId: GalleryTab) => {
        setActiveTab(tabId);
        if (tabId !== 'makeup_layouts' && tabId !== 'catalogs') {
            setActivePage(tabToPageMap[tabId]);
        }
    };

    const handleSlideshowStart = (album: GalleryAlbum) => {
        const musicForCategory = musicLibrary[album.category] || [];
        const randomTrack = musicForCategory.length > 0
            ? musicForCategory[Math.floor(Math.random() * musicForCategory.length)]
            : null;

        setSlideshowData({ album, musicUrl: randomTrack?.url || '' });
    };

    const renderContent = () => {
        switch (activeTab) {
            case 'products': return canViewAll && !isFreelancer ? <PhotoProductsView /> : null;
            case 'costumes': return (canViewAll || user?.team === 'Lễ Tân') ? <CostumesView /> : null;
            case 'concepts': return <ConceptsView musicLibrary={musicLibrary} onSlideshowStart={handleSlideshowStart} filterType="concepts" />;
            case 'makeup_layouts': return <ConceptsView musicLibrary={musicLibrary} onSlideshowStart={handleSlideshowStart} filterType="makeup_layouts" />;
            case 'catalogs': return !isFreelancer ? <CatalogView catalogs={catalogs} onAdd={addCatalog} onDelete={deleteCatalog} /> : null; // Render Catalog View
            case 'music': return !isFreelancer ? <MusicLibraryView initialMusicLibrary={musicLibrary} onSaveLibrary={setMusicLibrary} /> : null;
            default: return null;
        }
    };

    if (TABS.length === 0) {
        return <div className="text-center py-20 text-gray-500 italic">Bạn không có quyền truy cập vào phòng trưng bày.</div>;
    }

    return (
        <div className="space-y-8">
            {slideshowData && (
                <ConceptSlideshow
                    album={slideshowData.album}
                    musicUrl={slideshowData.musicUrl}
                    onClose={() => setSlideshowData(null)}
                />
            )}
            <h2 className="text-3xl font-bold text-app-primary">Phòng Trưng Bày</h2>

            <div className="bg-app-card rounded-lg shadow-md">
                <div className="border-b border-app">
                    <nav className="-mb-px flex space-x-6 px-6 overflow-x-auto" aria-label="Tabs">
                        {TABS.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => handleTabClick(tab.id as GalleryTab)}
                                className={`flex items-center gap-2 whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors
                                    ${activeTab === tab.id
                                        ? 'border-[var(--color-accent-500)] text-[var(--color-accent-600)] dark:text-[var(--color-accent-400)]'
                                        : 'border-transparent text-app-secondary hover:text-app-primary hover:border-gray-300 dark:hover:border-gray-500'
                                    }
                                `}
                            >
                                {tab.icon}
                                {tab.label}
                            </button>
                        ))}
                    </nav>
                </div>
                <div className="p-6 md:p-8">
                    {renderContent()}
                </div>
            </div>
        </div>
    );
};

export default Gallery;
