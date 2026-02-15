
import React from 'react';
import { SelectedContractItem, CustomerInfo } from '../../../../types';
import SelectedItemCard from './SelectedItemCard';

interface SelectedServicesListProps {
    items: SelectedContractItem[];
    onUpdateItem: (index: number, updatedItem: SelectedContractItem) => void;
    onRemoveItem: (index: number) => void;
    customerInfo: CustomerInfo;
    contractId: string;
    isCreating?: boolean;
    onSave?: () => void; // Optional save trigger
}

const SelectedServicesList: React.FC<SelectedServicesListProps> = ({ items, onUpdateItem, onRemoveItem, customerInfo, contractId, isCreating = false, onSave }) => {
    if (items.length === 0) {
        return null; // Don't render anything if there are no items
    }

    return (
        <div className="mt-6 border-t border-app pt-4">
            <h4 className="text-md font-semibold text-app-primary mb-2">Các dịch vụ đã chọn</h4>
            <div className="space-y-4">
                {items.map((serviceItem, index) => (
                    <SelectedItemCard
                        key={serviceItem.id}
                        serviceItem={serviceItem}
                        onUpdate={(updatedItem) => onUpdateItem(index, updatedItem)}
                        onRemove={() => onRemoveItem(index)}
                        customerInfo={customerInfo}
                        contractId={contractId}
                        isCreating={isCreating}
                        onSave={onSave}
                    />
                ))}
            </div>
        </div>
    );
};

export default SelectedServicesList;
