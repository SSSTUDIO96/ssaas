
import React, { useMemo } from 'react';
import { SelectedContractItem, SurchargeRates } from '../../../types';
import PaymentSummarySection from './formSections/PaymentSummarySection';
import { calculateContractTotals } from '../../../utils/financialUtils';
import { useSettings } from '../../../contexts/AppContext';

// This component acts as a wrapper for PaymentSummarySection used in the Detail View
interface PaymentBreakdownProps {
    items: SelectedContractItem[];
    // Add cachedConfig to props to match the fix
    cachedConfig?: SurchargeRates;
}

// Reuse the logic from PaymentSummarySection for consistency
const PaymentBreakdown: React.FC<PaymentBreakdownProps> = ({ items, cachedConfig }) => {
    // We delegate calculation and rendering to PaymentSummarySection which now contains the unified logic
    // We need to re-calculate totalAmount/discount here just to pass props.

    const { surchargeRates } = useSettings();

    const rates = cachedConfig || surchargeRates;
    const { totalAmount, totalDiscount, finalAmount } = useMemo(() => calculateContractTotals(items, rates), [items, rates]);

    return (
        <PaymentSummarySection
            totalAmount={totalAmount}
            totalDiscount={totalDiscount}
            finalAmount={finalAmount}
            items={items}
            fieldsetClassName="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4"
            legendClassName="text-lg font-bold text-gray-800 dark:text-white mb-4 block border-b pb-2 w-full"
            cachedConfig={cachedConfig}
        />
    );
};

export default PaymentBreakdown;
