
import React, {useRef, useEffect} from 'react';
import { CustomerInfo, Salutation, CustomerSource, CustomerProfile } from '../../../../types';
import { SALUTATIONS, CUSTOMER_SOURCES } from '../../../../constants';
import AddressInputWithMap from '../shared/AddressInputWithMap';
import SmartSearchSelect from '../../../../components/SmartSearchSelect';
import { getPhoneValidationError } from '../../../../utils/validationUtils';

interface CustomerInfoSectionProps {
    customerInfo: CustomerInfo;
    onCustomerInfoChange: (field: keyof CustomerInfo, value: string | Salutation | CustomerSource) => void;
    fieldsetClassName: string;
    legendClassName: string;
    focusField?: string | null;
    // Search Props
    availableCustomers?: CustomerProfile[];
    onSelectCustomer?: (phone: string) => void;
    // Address Suggestions
    existingAddresses?: string[];
}

const CustomerInfoSection: React.FC<CustomerInfoSectionProps> = ({
    customerInfo,
    onCustomerInfoChange,
    fieldsetClassName,
    legendClassName,
    focusField,
    availableCustomers,
    onSelectCustomer,
    existingAddresses
}) => {
    const containerRef = useRef<HTMLFieldSetElement>(null);

    useEffect(() => {
        if (focusField && focusField.startsWith('customerInfo') && containerRef.current) {
            const timer = setTimeout(() => {
                const element = containerRef.current?.querySelector<HTMLElement>(`[data-focus-id="${focusField}"]`);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
                    
                    element.classList.add('field-highlight');
                    element.focus({ preventScroll: true });

                    setTimeout(() => {
                        if (element.isConnected) {
                            element.classList.remove('field-highlight');
                        }
                    }, 1500);
                }
            }, 100);
            return () => clearTimeout(timer);
        }
    }, [focusField]);

    const inputClass = "block w-full rounded-md border-app bg-app-bg shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";
    const showSourceDetail = customerInfo.source && customerInfo.source !== 'Trực tiếp';

    const customerOptions = availableCustomers?.map(c => ({
        value: c.phone,
        label: `${c.name} - ${c.phone} (${c.rank})`
    })) || [];
    
    const phoneError = customerInfo.phone ? getPhoneValidationError(customerInfo.phone) : null;

    return (
        <fieldset ref={containerRef} className={fieldsetClassName}>
            <legend className={legendClassName}>Thông tin khách hàng</legend>
            
            {/* Search Bar for Existing Customers */}
            {onSelectCustomer && availableCustomers && (
                <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-md border border-blue-100 dark:border-blue-800 flex flex-col sm:flex-row items-center gap-3">
                    <span className="text-sm font-bold text-blue-600 whitespace-nowrap">🔍 Tìm khách cũ:</span>
                    <div className="flex-grow w-full">
                        <SmartSearchSelect
                            options={customerOptions}
                            value=""
                            onChange={onSelectCustomer}
                            placeholder="Nhập tên hoặc số điện thoại..."
                            className="bg-white dark:bg-gray-800"
                            minSearchLength={0} // Force input mode for typing
                        />
                    </div>
                </div>
            )}

            {/* Adjusted Grid Layout: 12 columns for fine-grained control */}
            <div className="grid grid-cols-12 gap-4 mt-4">
                <div className="col-span-4 md:col-span-2">
                    <label htmlFor="salutation" className={labelClass}>Danh xưng</label>
                    <select
                        id="salutation"
                        data-focus-id="customerInfo.salutation"
                        value={customerInfo.salutation}
                        onChange={(e) => onCustomerInfoChange('salutation', e.target.value as Salutation)}
                        className={inputClass}
                    >
                        {SALUTATIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
                
                {/* Name takes more space */}
                <div className="col-span-8 md:col-span-7">
                     <label htmlFor="name" className={labelClass}>Họ tên khách hàng *</label>
                     <input type="text" id="name" data-focus-id="customerInfo.name" value={customerInfo.name} onChange={e => onCustomerInfoChange('name', e.target.value)} className={inputClass} required />
                </div>

                {/* Phone is smaller */}
                <div className="col-span-12 md:col-span-3">
                     <label htmlFor="phone" className={labelClass}>Số điện thoại *</label>
                     <input 
                        type="tel" 
                        id="phone" 
                        data-focus-id="customerInfo.phone" 
                        value={customerInfo.phone} 
                        onChange={e => onCustomerInfoChange('phone', e.target.value)} 
                        className={`${inputClass} ${phoneError ? 'border-red-500 focus:ring-red-500' : ''}`}
                        required 
                        placeholder="10-12 số"
                     />
                     {phoneError && <p className="text-xs text-red-500 mt-1">{phoneError}</p>}
                </div>
                
                {/* Address takes full width */}
                 <div className="col-span-12">
                     <label htmlFor="address" className={labelClass}>Địa chỉ & Vị trí bản đồ</label>
                     <AddressInputWithMap
                        id="address"
                        data-focus-id="customerInfo.address"
                        value={customerInfo.address}
                        onChange={val => onCustomerInfoChange('address', val)}
                        mapLinkValue={customerInfo.mapLink}
                        onMapLinkChange={link => onCustomerInfoChange('mapLink', link)}
                        suggestions={existingAddresses}
                        className={inputClass}
                        placeholder="Nhập địa chỉ chi tiết..."
                     />
                </div>

                <div className="col-span-12 md:col-span-4">
                    <label htmlFor="source" className={labelClass}>Nguồn khách</label>
                    <select
                        id="source"
                        data-focus-id="customerInfo.source"
                        value={customerInfo.source}
                        onChange={(e) => onCustomerInfoChange('source', e.target.value as CustomerSource)}
                        className={inputClass}
                    >
                        {CUSTOMER_SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
                {showSourceDetail && (
                    <div className="col-span-12 md:col-span-8">
                        <label htmlFor="sourceDetail" className={labelClass}>Chi tiết nguồn</label>
                        <input
                            type="text"
                            id="sourceDetail"
                            data-focus-id="customerInfo.sourceDetail"
                            value={customerInfo.sourceDetail || ''}
                            onChange={e => onCustomerInfoChange('sourceDetail', e.target.value)}
                            className={inputClass}
                            placeholder={customerInfo.source === 'Khách cũ giới thiệu' ? 'Nhập tên người giới thiệu...' : 'Link Facebook/Zalo...'}
                        />
                    </div>
                )}
            </div>
        </fieldset>
    );
};

export default CustomerInfoSection;
