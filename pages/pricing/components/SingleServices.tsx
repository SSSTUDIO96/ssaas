
import React, { useState, useEffect } from 'react';
import { SingleService, ServiceCategory } from '../../../types';
import { initialSingleServices } from '../../../data/pricing/singleServices';
import CurrencyInput from '../../../components/CurrencyInput';
import { useAuth } from '../../../contexts/AuthContext';
import { usePersonnel, useSettings } from '../../../contexts/AppContext'; // Import usePersonnel for rules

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

const SERVICE_CATEGORIES: ServiceCategory[] = ['Makeup', 'Chụp ảnh', 'Sửa ảnh', 'Thuê đồ'];
const SINGLE_SERVICES_STORAGE_KEY = 'ss-pro-app-singleServices';


// --- Add/Edit Modal for Single Services ---
const ServiceModal: React.FC<{
    service: SingleService | Omit<SingleService, 'id'> | null;
    category: ServiceCategory;
    isOpen: boolean;
    onClose: () => void;
    onSave: (service: SingleService | Omit<SingleService, 'id'>) => void;
}> = ({ service, category, isOpen, onClose, onSave }) => {
    const [formData, setFormData] = useState<any>({});

    useEffect(() => {
        if (service) {
            setFormData(service);
        } else {
            const defaultData: any = { category, name: '', price: 0 };
            if (category === 'Makeup') {
                defaultData.employeeSalary = 0;
                defaultData.location = 'Tại studio';
                defaultData.duration = 60;
                defaultData.travelSurcharge = false;
            }
            if (category === 'Chụp ảnh' || category === 'Sửa ảnh') {
                defaultData.employeeSalary = 0;
            }
            setFormData(defaultData);
        }
    }, [service, category]);

    if (!isOpen) return null;

    const handleChange = (field: string, value: string | number | boolean) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData as SingleService);
    };

    const isEditing = service && 'id' in service;
    const inputClass = "block w-full rounded-md border-app bg-app-bg shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-lg m-4" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit}>
                    <div className="p-6 border-b border-app">
                        <h3 className="text-xl font-bold text-app-primary">{isEditing ? 'Chỉnh Sửa' : 'Thêm'} Dịch Vụ {category}</h3>
                    </div>
                    <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                        <div>
                            <label htmlFor="name" className={labelClass}>Tên dịch vụ</label>
                            <input id="name" type="text" value={formData.name || ''} onChange={e => handleChange('name', e.target.value)} className={inputClass} required />
                        </div>

                        {category === 'Makeup' && (
                            <>
                                <div>
                                    <label htmlFor="price" className={labelClass}>Giá thu khách (VND)</label>
                                    <CurrencyInput value={String(formData.price || 0)} onChange={val => handleChange('price', Number(val))} />
                                </div>
                                <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-100 dark:border-blue-800">
                                    <label htmlFor="employeeSalary" className="block text-xs font-bold text-blue-800 dark:text-blue-300 mb-1">
                                        Lương trả Nhân viên (Chính thức / Freelancer)
                                    </label>
                                    <CurrencyInput value={String(formData.employeeSalary || 0)} onChange={val => handleChange('employeeSalary', Number(val))} className={inputClass} />
                                    <p className="text-[10px] text-gray-500 mt-1">* Lương Học viên sẽ tự động tính theo % cài đặt trong Nhân sự.</p>
                                </div>
                                <div>
                                    <label htmlFor="location" className={labelClass}>Địa điểm</label>
                                    <input id="location" type="text" value={formData.location || ''} onChange={e => handleChange('location', e.target.value)} className={inputClass} placeholder="VD: Tại studio, Tại nhà..." />
                                </div>
                                <div>
                                    <label htmlFor="duration" className={labelClass}>Thời gian (phút)</label>
                                    <input id="duration" type="number" value={formData.duration || 60} onChange={e => handleChange('duration', Number(e.target.value))} className={inputClass} />
                                </div>
                                <div className="pt-2">
                                    <div className="flex items-center space-x-2">
                                        <input
                                            type="checkbox"
                                            id="travelSurcharge"
                                            checked={!!formData.travelSurcharge}
                                            onChange={e => handleChange('travelSurcharge', e.target.checked)}
                                            className="h-4 w-4 rounded border-gray-300 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]"
                                        />
                                        <label htmlFor="travelSurcharge" className="text-sm font-medium text-app-secondary">Áp dụng phụ phí di chuyển</label>
                                    </div>
                                    <p className="text-xs text-app-secondary mt-1 pl-6">
                                        (Phụ phí: 20.000đ/km cho khách, Lương NV: 10.000đ/km)
                                    </p>
                                </div>
                            </>
                        )}
                        {(category === 'Chụp ảnh' || category === 'Sửa ảnh') && (
                            <>
                                <div>
                                    <label htmlFor="price" className={labelClass}>Giá dịch vụ (VND)</label>
                                    <CurrencyInput value={String(formData.price || 0)} onChange={val => handleChange('price', Number(val))} />
                                </div>
                                <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-100 dark:border-blue-800">
                                    <label htmlFor="employeeSalary" className="block text-xs font-bold text-blue-800 dark:text-blue-300 mb-1">Lương trả Nhân viên (VND)</label>
                                    <CurrencyInput value={String(formData.employeeSalary || 0)} onChange={val => handleChange('employeeSalary', Number(val))} className={inputClass} />
                                </div>
                            </>
                        )}
                        {category === 'Thuê đồ' && (
                            <div>
                                <label htmlFor="price" className={labelClass}>Giá thuê (VND)</label>
                                <CurrencyInput value={String(formData.price || 0)} onChange={val => handleChange('price', Number(val))} />
                            </div>
                        )}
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
const SingleServices: React.FC = () => {
    const { checkPermission } = useAuth();
    const { salaryRules } = usePersonnel(); // GET SALARY RULES
    const { singleServices: services, setSingleServices: setServices } = useSettings(); // Use Global State
    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);

    // Calculate Apprentice Rate from rules or default 70%
    const apprenticeRate = salaryRules.apprentice?.productSalaryRate || 70;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingService, setEditingService] = useState<SingleService | null>(null);
    const [modalCategory, setModalCategory] = useState<ServiceCategory>('Makeup');

    const handleSaveService = (serviceData: SingleService | Omit<SingleService, 'id'>) => {
        if ('id' in serviceData) {
            setServices(prev => prev.map(s => s.id === serviceData.id ? serviceData : s));
        } else {
            const newService: SingleService = { ...serviceData, id: `SS${Date.now()}` } as SingleService;
            setServices(prev => [...prev, newService]);
        }
        closeModal();
    };

    const handleDeleteService = (serviceId: string) => {
        if (window.confirm('Bạn có chắc chắn muốn xóa dịch vụ này?')) {
            setServices(prev => prev.filter(s => s.id !== serviceId));
        }
    };

    const openModalForAdd = (category: ServiceCategory) => {
        setModalCategory(category);
        setEditingService(null);
        setIsModalOpen(true);
    };

    const openModalForEdit = (service: SingleService) => {
        setModalCategory(service.category);
        setEditingService(service);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingService(null);
    };

    const renderTable = (category: ServiceCategory) => {
        const filteredServices = services.filter(s => s.category === category);
        const isRental = category === 'Thuê đồ';

        return (
            <div key={category}>
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-semibold text-app-primary">Dịch vụ {category}</h3>
                    {!isRental && isDirector && (
                        <button onClick={() => openModalForAdd(category)} className="bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white font-bold py-2 px-4 rounded-lg shadow-md text-sm transition-colors">
                            Thêm Dịch Vụ
                        </button>
                    )}
                </div>
                {isRental && <p className="text-sm text-app-secondary mb-4 italic">Chức năng quản lý dịch vụ thuê đồ sẽ được liên kết với Kho Trang Phục trong các bản cập nhật sau.</p>}

                <div className="bg-app-card border border-app rounded-lg overflow-x-auto shadow-md">
                    <table className="w-full text-left">
                        <thead className="bg-app-bg/50">
                            <tr>
                                <th className="p-3 text-sm font-semibold text-app-secondary">Tên dịch vụ</th>
                                <th className="p-3 text-sm font-semibold text-app-secondary text-right">Giá thu khách</th>
                                {category === 'Makeup' && <>
                                    {isDirector && (
                                        <>
                                            <th className="p-3 text-sm font-semibold text-blue-600 dark:text-blue-400 text-right">Lương (CT / Free)</th>
                                            <th className="p-3 text-sm font-semibold text-teal-600 dark:text-teal-400 text-right">Lương Học viên ({apprenticeRate}%)</th>
                                        </>
                                    )}
                                    <th className="p-3 text-sm font-semibold text-app-secondary">Địa điểm</th>
                                    <th className="p-3 text-sm font-semibold text-app-secondary text-right">Thời gian</th>
                                </>}
                                {(category === 'Chụp ảnh' || category === 'Sửa ảnh') && isDirector && (
                                    <>
                                        <th className="p-3 text-sm font-semibold text-blue-600 dark:text-blue-400 text-right">Lương (CT / Free)</th>
                                        <th className="p-3 text-sm font-semibold text-teal-600 dark:text-teal-400 text-right">Lương Học viên ({apprenticeRate}%)</th>
                                    </>
                                )}
                                {!isRental && isDirector && <th className="p-3 text-sm font-semibold text-app-secondary text-center">Thao tác</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-app">
                            {filteredServices.map(service => {
                                const baseSalary = service.employeeSalary || 0;
                                // Calculate Apprentice Salary (rounded to 10k)
                                const apprenticeSalary = Math.round((baseSalary * apprenticeRate / 100) / 10000) * 10000;

                                return (
                                    <tr key={service.id} className="hover:bg-app-hover">
                                        <td className="p-3 font-medium text-app-primary">{service.name}</td>
                                        <td className="p-3 text-right font-mono font-bold text-gray-700 dark:text-gray-200">{service.price.toLocaleString('vi-VN')} đ</td>

                                        {service.category === 'Makeup' && <>
                                            {isDirector && (
                                                <>
                                                    <td className="p-3 text-right font-mono font-bold text-blue-600">{baseSalary.toLocaleString('vi-VN')} đ</td>
                                                    <td className="p-3 text-right font-mono font-bold text-teal-600">{apprenticeSalary.toLocaleString('vi-VN')} đ</td>
                                                </>
                                            )}
                                            <td className="p-3 text-app-secondary text-xs">{service.location}</td>
                                            <td className="p-3 text-right text-app-secondary text-xs">{service.duration}p</td>
                                        </>}

                                        {(service.category === 'Chụp ảnh' || service.category === 'Sửa ảnh') && isDirector && (
                                            <>
                                                <td className="p-3 text-right font-mono font-bold text-blue-600">{baseSalary.toLocaleString('vi-VN')} đ</td>
                                                <td className="p-3 text-right font-mono font-bold text-teal-600">{apprenticeSalary.toLocaleString('vi-VN')} đ</td>
                                            </>
                                        )}

                                        {!isRental && isDirector && (
                                            <td className="p-3 text-center">
                                                <div className="flex items-center justify-center space-x-3">
                                                    <button onClick={() => openModalForEdit(service)} className="text-app-secondary hover:text-[var(--color-accent-500)] transition-colors"><PencilIcon className="h-4 w-4" /></button>
                                                    <button onClick={() => handleDeleteService(service.id)} className="text-app-secondary hover:text-red-500 transition-colors"><TrashIcon className="h-4 w-4" /></button>
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                    {filteredServices.length === 0 && <p className="text-center text-app-secondary p-4">Chưa có dịch vụ nào trong nhóm này.</p>}
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-10">
            {isDirector && (
                <ServiceModal
                    isOpen={isModalOpen}
                    onClose={closeModal}
                    onSave={handleSaveService}
                    service={editingService}
                    category={modalCategory}
                />
            )}
            {SERVICE_CATEGORIES.map(category => renderTable(category))}
        </div>
    );
};

export default SingleServices;
