
import React from 'react';
import { CustomerInfo } from '../../../../types';
import { DisplayField } from '../shared/DisplayField';

interface CustomerInfoDisplayProps {
    customerInfo: CustomerInfo;
    onEditRequest: (fieldId: string) => void;
}

const CustomerInfoDisplay: React.FC<CustomerInfoDisplayProps> = ({ customerInfo, onEditRequest }) => {
    return (
        <div className="text-sm text-app-secondary">
            <DisplayField label="Danh xưng" value={customerInfo.salutation} onEdit={() => onEditRequest('customerInfo.salutation')} />
            <DisplayField label="Tên" value={customerInfo.name} onEdit={() => onEditRequest('customerInfo.name')} />
            <DisplayField label="SĐT" value={customerInfo.phone} onEdit={() => onEditRequest('customerInfo.phone')} />
            <DisplayField label="Địa chỉ" value={customerInfo.address} onEdit={() => onEditRequest('customerInfo.address')} />
            <DisplayField label="Nguồn" value={customerInfo.source} onEdit={() => onEditRequest('customerInfo.source')} />
            {customerInfo.sourceDetail && <DisplayField label="Chi tiết" value={customerInfo.sourceDetail} onEdit={() => onEditRequest('customerInfo.sourceDetail')} />}
        </div>
    );
};

export default CustomerInfoDisplay;
