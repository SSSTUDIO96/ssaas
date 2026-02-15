
import React from 'react';
import { ContractServiceItemType, ComboPackage, SingleService, PrintProduct } from '../../../types';
import ServiceSelectionSection from './formSections/ServiceSelectionSection';
import { XMarkIcon } from './shared/Icons';

interface SelectItemModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAddService: (item: ComboPackage | SingleService | PrintProduct, type: ContractServiceItemType) => void;
    onOpenCostumeModal: () => void;
}

const SelectItemModal: React.FC<SelectItemModalProps> = ({ isOpen, onClose, onAddService, onOpenCostumeModal }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[60] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-4xl p-6" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4 border-b border-app pb-2">
                    <h3 className="text-xl font-bold text-app-primary">Thêm Dịch vụ / Sản phẩm Phát sinh</h3>
                    <button onClick={onClose} className="text-app-secondary hover:text-app-primary">
                        <XMarkIcon className="h-6 w-6" />
                    </button>
                </div>

                <ServiceSelectionSection
                    onAddService={(item, type) => {
                        onAddService(item, type);
                        // Optional: Close modal after adding, or keep open for multiple adds
                        // onClose(); 
                    }}
                    onOpenCostumeModal={onOpenCostumeModal}
                    fieldsetClassName="border-0 p-0"
                    legendClassName="sr-only"
                />

                <div className="mt-6 flex justify-end pt-4 border-t border-app">
                    <button onClick={onClose} className="px-6 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-sm font-bold text-gray-700 dark:text-gray-200">
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SelectItemModal;
