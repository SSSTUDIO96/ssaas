
import React, { useState, useMemo } from 'react';
import { XMarkIcon, FunnelIcon, MagnifyingGlassIcon } from '../../contracts/components/shared/Icons';
import { CostumeCard, AlbumCard } from './LandingComponents';
import { GalleryAlbum } from '../../../types';
import { CONCEPT_STYLES } from '../../../constants';

// --- ICONS (Local for Filter) ---
const CheckBadgeIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 0 1-1.043 3.296 3.745 3.745 0 0 1-3.296 1.043A3.745 3.745 0 0 1 12 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 0 1-3.296-1.043 3.745 3.745 0 0 1-1.043-3.296A3.746 3.746 0 0 1 21 12Z" /></svg>);
const ArrowsPointingOutIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" /></svg>);

export const AddLeadModal: React.FC<{ isOpen: boolean; onClose: () => void; onSave: (lead: any) => void; initialService: string }> = ({ isOpen, onClose, onSave, initialService }) => {
    const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [notes, setNotes] = useState('');
    if (!isOpen) return null;
    const handleSubmit = (e: React.FormEvent) => { 
        e.preventDefault(); 
        if (!name || !phone) return; 
        
        // AUTO-FILL LOGIC based on service
        const isWedding = initialService === 'Cưới Studio';
        
        onSave({ 
            name, 
            phone, 
            leadSourceDetail: initialService, 
            notes: notes ? `[Quan tâm: ${initialService}] ${notes}` : `[Quan tâm: ${initialService}]`, 
            // Standardize source data
            source: 'Website',
            sourceDetail: isWedding ? 'Web Cưới báo giá' : `${initialService} Web báo giá`
        }); 
        onClose(); 
    };
    return (<div className="fixed inset-0 bg-black/80 z-[100] flex justify-center items-center p-4 animate-fade-in"><div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md relative"><button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><XMarkIcon className="h-6 w-6"/></button><h3 className="text-xl font-bold mb-4">Đăng ký tư vấn {initialService}</h3><form onSubmit={handleSubmit} className="space-y-4"><input type="text" placeholder="Họ tên" value={name} onChange={e=>setName(e.target.value)} className="w-full p-3 border rounded-lg" required/><input type="tel" placeholder="Số điện thoại" value={phone} onChange={e=>setPhone(e.target.value)} className="w-full p-3 border rounded-lg" required/><textarea placeholder="Lời nhắn..." value={notes} onChange={e=>setNotes(e.target.value)} className="w-full p-3 border rounded-lg"/><button type="submit" className="w-full py-3 bg-pink-600 text-white rounded-lg font-bold hover:bg-pink-700 transition">Gửi ngay</button></form></div></div>);
};

export const UnlockPricingModal: React.FC<{ 
    isOpen: boolean; 
    onSave: (lead: any) => void; 
    categoryName: string;
}> = ({ isOpen, onSave, categoryName }) => {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    
    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name || !phone) return;
        
        // AUTO-FILL LOGIC based on service
        const isWedding = categoryName === 'Cưới Studio';

        onSave({ 
            name, 
            phone, 
            leadSourceDetail: categoryName, 
            notes: `Khách hàng muốn xem bảng giá chi tiết dịch vụ ${categoryName}`,
            source: 'Website',
            sourceDetail: isWedding ? 'Web Cưới báo giá' : `${categoryName} Web báo giá`
        });
    };

    return (
        <div className="fixed inset-0 bg-black/90 z-[200] flex justify-center items-center p-4 animate-fade-in">
            <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-md relative text-center">
                <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                    <span className="text-3xl">🎁</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-800 mb-2">Nhận Báo Giá Ưu Đãi</h3>
                <p className="text-gray-600 mb-6 text-sm">
                    Để lại thông tin để xem chi tiết bảng giá và nhận ngay Voucher giảm giá đặc biệt cho dịch vụ <strong>{categoryName}</strong>.
                </p>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input 
                        type="text" 
                        placeholder="Họ tên của bạn" 
                        value={name} 
                        onChange={e => setName(e.target.value)} 
                        className="w-full p-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 outline-none" 
                        required
                    />
                    <input 
                        type="tel" 
                        placeholder="Số điện thoại Zalo" 
                        value={phone} 
                        onChange={e => setPhone(e.target.value)} 
                        className="w-full p-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 outline-none" 
                        required
                    />
                    <button 
                        type="submit" 
                        className="w-full py-4 bg-gray-900 text-white rounded-xl font-bold hover:bg-black transition-transform hover:scale-105 shadow-lg"
                    >
                        Xem Bảng Giá Ngay
                    </button>
                </form>
                <p className="text-[10px] text-gray-400 mt-4">Thông tin của bạn được bảo mật tuyệt đối.</p>
            </div>
        </div>
    );
};

export const FullGalleryModal: React.FC<{ 
    isOpen: boolean; 
    onClose: () => void; 
    title: string; 
    items: any[]; 
    type: 'concept' | 'costume';
    onItemClick: (item: any) => void;
    // Props for filtering/sorting
    sortOrder?: string;
    onSortChange?: (order: string) => void;
    filters?: any;
    onFilterChange?: (key: string, value: any) => void;
    availableFilters?: any;
}> = ({ isOpen, onClose, title, items, type, onItemClick, sortOrder, onSortChange, filters, onFilterChange, availableFilters }) => {
    
    // Additional state for Style Filtering if type is concept
    const [selectedStyle, setSelectedStyle] = useState<string>('Tất cả');
    const [searchTerm, setSearchTerm] = useState('');

    const availableStyles = useMemo(() => {
        if (type !== 'concept') return [];
        const styles = new Set<string>();
        // Check items first, if empty check constants
        if (items.length > 0) {
             items.forEach(i => {
                 const s = i.style === 'Khác' ? i.customStyle : i.style;
                 if (s) styles.add(s);
             });
        }
        // Always include predefined styles if available in items list or just constants
        // To be safe, just use unique styles from current items to avoid empty filters
        return Array.from(styles).sort();
    }, [items, type]);

    const filteredItems = useMemo(() => {
        if (type !== 'concept') return items;
        
        let filtered = items;
        
        if (selectedStyle !== 'Tất cả') {
            filtered = filtered.filter(i => {
                 const s = i.style === 'Khác' ? i.customStyle : i.style;
                 return s === selectedStyle;
            });
        }
        
        if (searchTerm) {
             const term = searchTerm.toLowerCase();
             filtered = filtered.filter(i => 
                 i.name.toLowerCase().includes(term) || 
                 (i.conceptCode && i.conceptCode.toLowerCase().includes(term)) ||
                 (i.description && i.description.toLowerCase().includes(term))
             );
        }
        
        return filtered;
    }, [items, selectedStyle, type, searchTerm]);


    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-white z-[150] overflow-y-auto animate-fade-in">
            <div className="sticky top-0 bg-white/95 backdrop-blur-md border-b border-gray-200 p-4 z-50 shadow-sm">
                 <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <div>
                        <h3 className="text-xl font-bold text-gray-800">{title}</h3>
                        <p className="text-xs text-gray-500">{filteredItems.length} kết quả</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><XMarkIcon className="h-8 w-8 text-gray-600" /></button>
                </div>
            </div>
            
            <div className="p-4 md:p-8 max-w-7xl mx-auto flex flex-col lg:flex-row gap-8">
                {/* Sidebar Filter for Costumes */}
                {type === 'costume' && (
                    <div className="w-full lg:w-64 flex-shrink-0 space-y-6">
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                            <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><FunnelIcon className="h-4 w-4"/> Bộ lọc</h4>
                            
                            {/* Sort */}
                            <div className="mb-4">
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Sắp xếp</label>
                                <select 
                                    value={sortOrder} 
                                    onChange={(e) => onSortChange && onSortChange(e.target.value)} 
                                    className="w-full p-2 text-sm border rounded bg-white"
                                >
                                    <option value="newest">Mới nhất</option>
                                    <option value="price_asc">Giá: Thấp - Cao</option>
                                    <option value="price_desc">Giá: Cao - Thấp</option>
                                </select>
                            </div>

                            {/* SubCategory */}
                            <div className="mb-4">
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Nhóm</label>
                                <div className="space-y-1">
                                    {['Tất cả', 'Váy', 'Vest', 'Áo dài', 'Phụ kiện'].map(cat => (
                                        <label key={cat} className="flex items-center space-x-2 text-sm text-gray-700 cursor-pointer">
                                            <input 
                                                type="radio" 
                                                name="subCategory" 
                                                checked={filters?.subCategory === cat} 
                                                onChange={() => onFilterChange && onFilterChange('subCategory', cat)}
                                                className="text-blue-600 focus:ring-blue-500"
                                            />
                                            <span>{cat}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                            
                            {/* Price Range */}
                            <div className="mb-4">
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Khoảng giá</label>
                                <div className="flex items-center gap-2">
                                    <input 
                                        type="number" 
                                        placeholder="Min" 
                                        value={filters?.minPrice || ''}
                                        onChange={(e) => onFilterChange && onFilterChange('minPrice', e.target.value)}
                                        className="w-full p-1 text-xs border rounded"
                                    />
                                    <span>-</span>
                                     <input 
                                        type="number" 
                                        placeholder="Max" 
                                        value={filters?.maxPrice || ''}
                                        onChange={(e) => onFilterChange && onFilterChange('maxPrice', e.target.value)}
                                        className="w-full p-1 text-xs border rounded"
                                    />
                                </div>
                            </div>
                            
                            {/* Other Attributes */}
                            {['color', 'design'].map(attr => (
                                <div key={attr} className="mb-4">
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">{attr === 'color' ? 'Màu sắc' : 'Thiết kế'}</label>
                                    <select 
                                        value={filters?.[attr] || ''} 
                                        onChange={(e) => onFilterChange && onFilterChange(attr, e.target.value)} 
                                        className="w-full p-2 text-sm border rounded bg-white"
                                    >
                                        <option value="">Tất cả</option>
                                        {availableFilters?.[attr]?.map((opt: string) => (
                                            <option key={opt} value={opt}>{opt}</option>
                                        ))}
                                    </select>
                                </div>
                            ))}
                            
                             <button 
                                onClick={() => { 
                                    if(onFilterChange) {
                                        onFilterChange('reset', null); 
                                    }
                                }}
                                className="w-full py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold text-xs rounded transition"
                            >
                                Xóa bộ lọc
                            </button>
                        </div>
                    </div>
                )}
                
                {/* Concept Sorting & Filtering Header */}
                {type === 'concept' && (
                    <div className="w-full mb-4 lg:mb-0 space-y-4">
                         {/* Sort */}
                         <div className="flex gap-4 items-center flex-wrap">
                            <label className="text-sm font-bold text-gray-700">Sắp xếp:</label>
                             <div className="flex gap-2">
                                 <button onClick={() => onSortChange && onSortChange('newest')} className={`px-4 py-2 rounded-full text-sm border ${sortOrder === 'newest' ? 'bg-black text-white border-black' : 'bg-white text-gray-700 border-gray-300'}`}>Mới nhất</button>
                                 <button onClick={() => onSortChange && onSortChange('oldest')} className={`px-4 py-2 rounded-full text-sm border ${sortOrder === 'oldest' ? 'bg-black text-white border-black' : 'bg-white text-gray-700 border-gray-300'}`}>Cũ nhất</button>
                                 <button onClick={() => onSortChange && onSortChange('popular')} className={`px-4 py-2 rounded-full text-sm border ${sortOrder === 'popular' ? 'bg-black text-white border-black' : 'bg-white text-gray-700 border-gray-300'}`}>Chọn nhiều nhất</button>
                             </div>
                         </div>
                         
                         {/* Style Filter */}
                         {availableStyles.length > 0 && (
                            <div className="flex gap-4 items-center flex-wrap">
                                <label className="text-sm font-bold text-gray-700">Phong cách:</label>
                                <div className="flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
                                    <button 
                                        onClick={() => setSelectedStyle('Tất cả')} 
                                        className={`px-3 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap transition-colors ${selectedStyle === 'Tất cả' ? 'bg-pink-600 text-white border-pink-600' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}
                                    >
                                        Tất cả
                                    </button>
                                    {availableStyles.map(style => (
                                        <button 
                                            key={style}
                                            onClick={() => setSelectedStyle(style)}
                                            className={`px-3 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap transition-colors ${selectedStyle === style ? 'bg-pink-600 text-white border-pink-600' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}
                                        >
                                            {style}
                                        </button>
                                    ))}
                                </div>
                            </div>
                         )}
                         
                         {/* Search Bar */}
                         <div className="relative max-w-md">
                            <input 
                                type="text" 
                                placeholder="Tìm kiếm theo Tên concept hoặc Mã số..." 
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:ring-2 focus:ring-[var(--color-accent-500)] outline-none text-sm transition-all"
                            />
                            <MagnifyingGlassIcon className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                         </div>
                    </div>
                )}

                {/* Grid Content */}
                <div className="flex-grow">
                     <div className={`grid grid-cols-2 md:grid-cols-3 ${type === 'costume' ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-6`}>
                        {filteredItems.map((item) => (
                            <div key={item.id} onClick={() => onItemClick(item)} className="cursor-pointer">
                                {type === 'concept' ? (
                                    <AlbumCard album={item} onClick={() => onItemClick(item)} />
                                ) : (
                                    <CostumeCard item={item} usageCount={item.usageCount} />
                                )}
                            </div>
                        ))}
                    </div>
                    {filteredItems.length === 0 && (
                        <div className="text-center py-20">
                            <p className="text-gray-500 text-lg">Không tìm thấy kết quả phù hợp.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// --- NEW COMPONENT: Album Detail Modal (Static Grid) ---
export const AlbumDetailModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    album: GalleryAlbum;
}> = ({ isOpen, onClose, album }) => {
    const [zoomedImageIndex, setZoomedImageIndex] = useState<number | null>(null);

    if (!isOpen) return null;

    const images = album.images || [];

    return (
        <div className="fixed inset-0 bg-white z-[200] overflow-hidden flex flex-col animate-fade-in">
             {/* Zoom Overlay */}
             {zoomedImageIndex !== null && (
                <div className="fixed inset-0 bg-black z-[210] flex items-center justify-center p-4">
                    <button 
                        onClick={() => setZoomedImageIndex(null)}
                        className="absolute top-4 right-4 text-white hover:text-gray-300 z-[220]"
                    >
                        <XMarkIcon className="h-8 w-8" />
                    </button>
                    
                    {/* Navigation Buttons */}
                    <button 
                        onClick={(e) => { e.stopPropagation(); setZoomedImageIndex((prev) => (prev !== null ? (prev - 1 + images.length) % images.length : 0)); }}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-white/50 hover:text-white p-4"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
                    </button>
                    <button 
                        onClick={(e) => { e.stopPropagation(); setZoomedImageIndex((prev) => (prev !== null ? (prev + 1) % images.length : 0)); }}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 hover:text-white p-4"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8"><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" /></svg>
                    </button>

                    <div className="w-full h-full flex items-center justify-center" onClick={() => setZoomedImageIndex(null)}>
                         <img 
                            src={images[zoomedImageIndex]} 
                            alt={`Zoom ${zoomedImageIndex}`}
                            className="max-w-full max-h-full object-contain"
                            onClick={(e) => e.stopPropagation()} // Prevent close on image click
                        />
                    </div>
                </div>
             )}

             {/* Header */}
            <div className="bg-white/95 backdrop-blur-md border-b border-gray-200 p-4 shadow-sm flex justify-between items-center z-10 shrink-0">
                <div>
                    <h3 className="text-xl font-bold text-gray-800">{album.name}</h3>
                    <p className="text-xs text-gray-500 mt-1">{images.length} ảnh • {album.category} • Style: <span className="font-bold text-pink-600">{album.style === 'Khác' ? (album.customStyle || 'Khác') : album.style}</span></p>
                    {album.description && <p className="text-xs text-gray-600 mt-1 italic max-w-2xl line-clamp-2">{album.description}</p>}
                </div>
                <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><XMarkIcon className="h-8 w-8 text-gray-600" /></button>
            </div>

            {/* Grid Content */}
            <div className="flex-grow overflow-y-auto p-4 md:p-8">
                 {images.length === 0 ? (
                     <div className="h-full flex items-center justify-center text-gray-400 italic">Album này chưa có ảnh nào.</div>
                 ) : (
                     <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {images.map((img, idx) => (
                            <div 
                                key={idx} 
                                className="group relative aspect-[3/4] cursor-pointer overflow-hidden rounded-lg bg-gray-100"
                                onClick={() => setZoomedImageIndex(idx)}
                            >
                                <img 
                                    src={img} 
                                    alt={`${album.name} ${idx}`} 
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                    loading="lazy"
                                />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                                    <div className="bg-white/90 rounded-full p-3 opacity-0 group-hover:opacity-100 transition-opacity transform scale-90 group-hover:scale-100">
                                        <ArrowsPointingOutIcon className="h-5 w-5 text-gray-800" />
                                    </div>
                                </div>
                            </div>
                        ))}
                     </div>
                 )}
            </div>
        </div>
    );
}