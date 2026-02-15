
import React, { useState, useEffect } from 'react';
import { PrintProduct, PrintProductGroup, DigitalProduct } from '../../../types';
import { initialDigitalProducts } from '../../../data/pricing/digitalProducts';
import { initialPrintProducts } from '../../../data/pricing/printProducts';
import CurrencyInput from '../../../components/CurrencyInput';
import { useSettings } from '../../../contexts/AppContext';
import { useAuth } from '../../../contexts/AuthContext';
import { uploadImage } from '../../../services/uploadService';
import { normalizeGroupName } from '../../../utils/textUtils';

const PRINT_PRODUCT_GROUPS: PrintProductGroup[] = ['Ảnh phóng', 'Ảnh để bàn', 'Ảnh treo tường', 'Ảnh in thường'];
const PRINT_PRODUCTS_STORAGE_KEY = 'ss-pro-app-printProducts';


// --- Icons ---
const PencilIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
    </svg>
);
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.036-2.134H8.716C7.58 2.25 6.67 3.204 6.67 4.384v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
);
const ChevronDownIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
);


// --- Digital Products Section ---
const DigitalProductCard: React.FC<{ product: DigitalProduct }> = ({ product }) => (
    <div className="bg-app-card border border-app rounded-lg p-4">
        <h4 className="font-bold text-app-primary">{product.name}</h4>
        <p className="text-sm text-app-secondary mt-1">{product.description}</p>
        <p className="text-right font-semibold text-[var(--color-accent-600)] mt-2">{product.price.toLocaleString('vi-VN')} VND</p>
    </div>
);

// --- Add/Edit Modal for Print Products ---
const PrintProductModal: React.FC<{
    product: Omit<PrintProduct, 'id'> | PrintProduct | null;
    isOpen: boolean;
    onClose: () => void;
    onSave: (product: Omit<PrintProduct, 'id'> | PrintProduct) => void;
    defaultGroup: string; // Changed from fixed type to string to support new groups
    existingGroups: string[]; // To suggest existing groups
}> = ({ product, isOpen, onClose, onSave, defaultGroup, existingGroups }) => {
    const [formData, setFormData] = useState<Omit<PrintProduct, 'id'>>({
        group: 'Ảnh phóng', name: '', size: '', material: '', frame: '', costPrice: 0, salePrice: 0, imageUrl: ''
    });

    useEffect(() => {
        if (isOpen) {
            if (product) {
                setFormData(product as Omit<PrintProduct, 'id'>);
            } else {
                setFormData({ group: defaultGroup, name: '', size: '', material: '', frame: '', costPrice: 0, salePrice: 0, imageUrl: '' });
            }
        }
    }, [product, defaultGroup, isOpen]);

    if (!isOpen) return null;

    const handleChange = (field: keyof Omit<PrintProduct, 'id'>, value: string | number) => {
        setFormData(prev => {
            const newData = { ...prev, [field]: value };
            if (['size', 'material', 'frame'].includes(field as string)) {
                const { size, material, frame } = newData;
                newData.name = [size, material, frame].filter(Boolean).join(' ');
            }
            return newData;
        });
    };

    const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            try {
                const url = await uploadImage(e.target.files[0], 'products');
                handleChange('imageUrl', url);
            } catch (error) {
                console.error('Image upload failed:', error);
                alert('Lỗi khi tải ảnh. Vui lòng thử lại.');
            }
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.size || !formData.material || !formData.frame) {
            alert("Vui lòng nhập Kích thước, Chất liệu và Loại khung.");
            return;
        }
        if (!formData.group) {
            alert("Vui lòng nhập tên nhóm sản phẩm.");
            return;
        }
        onSave(formData);
    };

    const isEditing = product && 'id' in product;
    const inputClass = "block w-full rounded-md border-app bg-app-bg shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-lg m-4" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit}>
                    <div className="p-6 border-b border-app">
                        <h3 className="text-xl font-bold text-app-primary">{isEditing ? 'Chỉnh Sửa' : 'Thêm'} Sản Phẩm</h3>
                    </div>
                    <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                        <div>
                            <label htmlFor="group" className={labelClass}>Nhóm sản phẩm</label>
                            <input
                                id="group"
                                list="group-suggestions"
                                type="text"
                                value={formData.group}
                                onChange={e => handleChange('group', e.target.value)}
                                className={inputClass}
                                required
                            />
                            <datalist id="group-suggestions">
                                {existingGroups.map(g => <option key={g} value={g} />)}
                            </datalist>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label htmlFor="size" className={labelClass}>Kích thước *</label>
                                <input id="size" type="text" value={formData.size} onChange={e => handleChange('size', e.target.value)} className={inputClass} placeholder="VD: 60x90" required />
                            </div>
                            <div>
                                <label htmlFor="material" className={labelClass}>Chất liệu *</label>
                                <input id="material" type="text" value={formData.material} onChange={e => handleChange('material', e.target.value)} className={inputClass} placeholder="VD: 8K mờ" required />
                            </div>
                            <div>
                                <label htmlFor="frame" className={labelClass}>Loại khung *</label>
                                <input id="frame" type="text" value={formData.frame} onChange={e => handleChange('frame', e.target.value)} className={inputClass} placeholder="VD: Bọc cạnh bạc" required />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="name" className={labelClass}>Tên Sản Phẩm (tự động)</label>
                            <input id="name" type="text" value={formData.name} readOnly className={`${inputClass} bg-gray-100 dark:bg-gray-700`} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div><label className={labelClass}>Giá vốn (VND)</label><CurrencyInput value={String(formData.costPrice)} onChange={val => handleChange('costPrice', Number(val))} /></div>
                            <div><label className={labelClass}>Giá bán (VND)</label><CurrencyInput value={String(formData.salePrice)} onChange={val => handleChange('salePrice', Number(val))} /></div>
                        </div>
                        <div>
                            <label className={labelClass}>Hình ảnh sản phẩm</label>
                            <div className="flex items-center gap-4">
                                <img src={formData.imageUrl || 'https://via.placeholder.com/150'} alt="Preview" className="w-24 h-24 object-cover rounded-md border border-app" />
                                <input type="file" onChange={handleImageChange} accept="image/*" className="block w-full text-sm text-app-secondary file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[var(--color-accent-50)] file:text-[var(--color-accent-700)] hover:file:bg-[var(--color-accent-100)] dark:file:bg-gray-600 dark:file:text-gray-200 dark:hover:file:bg-gray-500" />
                            </div>
                        </div>
                    </div>
                    <div className="flex justify-end items-center p-4 bg-app-bg/50 border-t border-app space-x-3">
                        <button type="button" onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 text-gray-800 dark:text-gray-100 transition-colors">Hủy</button>
                        <button type="submit" className="px-6 py-2 rounded-lg text-sm font-medium text-white bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] transition-colors shadow-sm">Lưu</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// --- Main Component ---
const PhotoProducts: React.FC = () => {
    const { checkPermission } = useAuth();
    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);
    const { printProducts, setPrintProducts } = useSettings();

    const [digitalProducts, setDigitalProducts] = useState<DigitalProduct[]>(initialDigitalProducts);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<PrintProduct | null>(null);
    const [modalGroup, setModalGroup] = useState<string>('Ảnh phóng');

    // Default filtered groups calculation
    const dynamicGroups = React.useMemo(() => {
        const groups = new Set(printProducts.map(p => normalizeGroupName(p.group || '')).filter(Boolean));
        // Ensure priority groups are sorted first if they exist, but don't force them if not present
        const priority = ['Ảnh phóng', 'Ảnh để bàn', 'Ảnh treo tường', 'Ảnh in thường'];

        return Array.from(groups).sort((a, b) => {
            const idxA = priority.indexOf(a as string);
            const idxB = priority.indexOf(b as string);
            if (idxA !== -1 && idxB !== -1) return idxA - idxB;
            if (idxA !== -1) return -1;
            if (idxB !== -1) return 1;
            return (a as string).localeCompare(b as string);
        }) as string[];
    }, [printProducts]);

    const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({}); // All Collapsed by default

    const handleSaveProduct = (productData: PrintProduct | Omit<PrintProduct, 'id'>) => {
        if ('id' in productData) {
            setPrintProducts(prev => prev.map(p => p.id === productData.id ? productData : p));
        } else {
            const newProduct: PrintProduct = { ...productData, id: `PP${Date.now()}` } as PrintProduct;
            setPrintProducts(prev => [...prev, newProduct]);

            // Automatically expand the group of the new product
            if (productData.group) {
                setOpenGroups(prev => ({ ...prev, [productData.group]: true }));
            }
        }
        closeModal();
    };

    const handleDeleteProduct = async (productId: string) => {
        if (window.confirm('Bạn có chắc chắn muốn xóa sản phẩm này?')) {
            const product = printProducts.find(p => p.id === productId);
            setPrintProducts(prev => prev.filter(p => p.id !== productId));
            // Clean up product image from Storage
            if (product?.imageUrl) {
                const { deleteStorageUrls } = await import('../../../services/uploadService');
                await deleteStorageUrls([product.imageUrl]);
            }
        }
    };

    const openModalForAdd = (group: string) => {
        setModalGroup(group);
        setEditingProduct(null);
        setIsModalOpen(true);
    };

    // New: Handle adding a completely new group
    const handleAddNewGroup = () => {
        const newGroupName = prompt("Nhập tên nhóm mới:");
        if (newGroupName && newGroupName.trim()) {
            openModalForAdd(newGroupName.trim());
        }
    };

    // New: Handle renaming a group
    const handleRenameGroup = (currentGroup: string, e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent accordion toggle
        const newName = prompt("Nhập tên mới cho nhóm:", currentGroup);
        if (newName && newName.trim() && newName.trim() !== currentGroup) {
            const normalizedNewName = normalizeGroupName(newName.trim());
            // Check if new group name already exists (as a different group)
            if (dynamicGroups.includes(normalizedNewName) && normalizedNewName !== currentGroup) {
                if (!confirm(`Nhóm "${normalizedNewName}" đã tồn tại. Bạn có muốn gộp các sản phẩm vào nhóm này không?`)) {
                    return;
                }
            }

            setPrintProducts(prev => prev.map(p => {
                if (normalizeGroupName(p.group || '') === currentGroup) {
                    return { ...p, group: normalizedNewName }; // Update group name
                }
                return p;
            }));

            // Update openGroups state to keep the new group open
            setOpenGroups(prev => {
                const newState = { ...prev };
                if (newState[currentGroup]) {
                    delete newState[currentGroup];
                    newState[normalizedNewName] = true;
                }
                return newState;
            });
        }
    };

    const openModalForEdit = (product: PrintProduct) => {
        setModalGroup(product.group);
        setEditingProduct(product);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingProduct(null);
    };

    const toggleGroup = (group: string) => {
        setOpenGroups(prev => ({ ...prev, [group]: !prev[group] }));
    };

    return (
        <div className="space-y-10">
            {isDirector && (
                <PrintProductModal
                    isOpen={isModalOpen}
                    onClose={closeModal}
                    onSave={handleSaveProduct}
                    product={editingProduct}
                    defaultGroup={modalGroup}
                    existingGroups={dynamicGroups}
                />
            )}

            <div>
                <h3 className="text-xl font-semibold text-app-primary mb-4">Sản phẩm Kỹ thuật số (chỉnh sửa ảnh lẻ)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {digitalProducts.map(p => <DigitalProductCard key={p.id} product={p} />)}
                </div>
            </div>

            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <h3 className="text-xl font-semibold text-app-primary">Sản phẩm Ảnh in</h3>
                    {isDirector && (
                        <button
                            onClick={handleAddNewGroup}
                            className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg shadow-md text-sm transition-colors flex items-center gap-2"
                        >
                            <span>+ Thêm Nhóm Mới</span>
                        </button>
                    )}
                </div>

                {dynamicGroups.length === 0 && (
                    <div className="text-center py-10 bg-app-card rounded-lg border border-dashed border-app">
                        <p className="text-app-secondary">Chưa có sản phẩm nào. Hãy tạo nhóm mới để bắt đầu.</p>
                    </div>
                )}

                {dynamicGroups.map(group => {
                    const productsInGroup = printProducts.filter(p => normalizeGroupName(p.group || '') === group);
                    const isGroupOpen = !!openGroups[group];
                    return (
                        <div key={group} className="bg-app-card border border-app rounded-lg shadow-md overflow-hidden">
                            <button onClick={() => toggleGroup(group)} className="w-full flex justify-between items-center p-4 bg-app-bg/50 hover:bg-app-hover group">
                                <div className="flex items-center gap-3">
                                    <h4 className="text-lg font-semibold text-app-primary">{group} ({productsInGroup.length})</h4>
                                    {isDirector && (
                                        <div
                                            onClick={(e) => handleRenameGroup(group, e)}
                                            className="p-1 text-gray-400 hover:text-[var(--color-accent-600)] transition-colors opacity-0 group-hover:opacity-100 bg-white dark:bg-gray-700 rounded-full shadow-sm border border-transparent hover:border-gray-200"
                                            title="Đổi tên nhóm"
                                        >
                                            <PencilIcon className="h-4 w-4" />
                                        </div>
                                    )}
                                </div>
                                <ChevronDownIcon className={`h-5 w-5 text-app-secondary transition-transform ${isGroupOpen ? 'rotate-180' : ''}`} />
                            </button>
                            {isGroupOpen && (
                                <div className="p-4">
                                    {isDirector && (
                                        <div className="flex justify-end mb-4">
                                            <button onClick={() => openModalForAdd(group)} className="bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white font-bold py-2 px-4 rounded-lg shadow-md text-sm transition-colors">
                                                + Thêm Sản Phẩm
                                            </button>
                                        </div>
                                    )}
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left">
                                            <thead className="bg-app-bg/50">
                                                <tr>
                                                    <th className="p-3 text-sm font-semibold text-app-secondary w-24">Hình ảnh</th>
                                                    <th className="p-3 text-sm font-semibold text-app-secondary">Tên Sản Phẩm</th>
                                                    {isDirector && <th className="p-3 text-sm font-semibold text-app-secondary text-right">Giá vốn</th>}
                                                    <th className="p-3 text-sm font-semibold text-app-secondary text-right">Giá bán</th>
                                                    {isDirector && <th className="p-3 text-sm font-semibold text-app-secondary text-center">Thao tác</th>}
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-app">
                                                {productsInGroup.map(product => (
                                                    <tr key={product.id} className="hover:bg-app-hover">
                                                        <td className="p-3">
                                                            <img src={product.imageUrl || 'https://via.placeholder.com/150'} alt={product.name} className="w-16 h-16 object-cover rounded-md" />
                                                        </td>
                                                        <td className="p-3 font-medium text-app-primary">{product.name}</td>
                                                        {isDirector && <td className="p-3 text-right font-mono text-red-500">{product.costPrice.toLocaleString('vi-VN')} đ</td>}
                                                        <td className="p-3 text-right font-mono text-green-500">{product.salePrice.toLocaleString('vi-VN')} đ</td>
                                                        {isDirector && (
                                                            <td className="p-3 text-center">
                                                                <div className="flex items-center justify-center space-x-3">
                                                                    <button onClick={() => openModalForEdit(product)} className="text-app-secondary hover:text-[var(--color-accent-500)] transition-colors"><PencilIcon className="h-4 w-4" /></button>
                                                                    <button onClick={() => handleDeleteProduct(product.id)} className="text-app-secondary hover:text-red-500 transition-colors"><TrashIcon className="h-4 w-4" /></button>
                                                                </div>
                                                            </td>
                                                        )}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                        {productsInGroup.length === 0 && <p className="text-center text-app-secondary p-4">Chưa có sản phẩm nào trong nhóm này.</p>}
                                    </div>
                                </div>
                            )}
                        </div>
                    )
                })}
            </div>
        </div>
    );
};

export default PhotoProducts;
