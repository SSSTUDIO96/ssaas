
import React, { useEffect, useMemo } from 'react';
import { Page } from '../../types';
import { useSettings } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { MENU_ITEMS } from '../../constants';
import PhotoProducts from './components/PhotoProducts';
import SingleServices from './components/SingleServices';
import ComboPackages from './components/ComboPackages';
import SurchargeSettings from './components/SurchargeSettings';

interface PricingProps {
    activePage: Page;
    setActivePage: (page: Page) => void;
}

const Pricing: React.FC<PricingProps> = ({ activePage, setActivePage }) => {
    const { studioInfo, surchargeRates, setSurchargeRates } = useSettings();
    const { checkPermission } = useAuth();
    
    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);

    const pricingMenu = MENU_ITEMS.find(item => item.id === 'bang-gia-dich-vu');
    let allTabs = pricingMenu?.children ?? [];
    
    // Filter out Surcharge Settings if not Director
    const visibleTabs = useMemo(() => {
        if (isDirector) return allTabs;
        return allTabs.filter(tab => tab.id !== 'bang-gia-phu-phi');
    }, [isDirector, allTabs]);

    useEffect(() => {
        const isValidTab = visibleTabs.some(tab => tab.id === activePage);
        if (!isValidTab) {
            const defaultTabId = visibleTabs[0]?.id || 'bang-gia-san-pham-anh';
            setActivePage(defaultTabId as Page);
        }
    }, [activePage, setActivePage, visibleTabs]);

    const renderTabContent = () => {
        switch (activePage) {
            case 'bang-gia-san-pham-anh':
                return <PhotoProducts />;
            case 'bang-gia-dich-vu-le':
                return <SingleServices />;
            case 'bang-gia-goi-combo':
                return <ComboPackages studioInfo={studioInfo} />;
            case 'bang-gia-phu-phi':
                return isDirector ? <SurchargeSettings rates={surchargeRates} setRates={setSurchargeRates} /> : null;
            default:
                return null;
        }
    };

    return (
        <div className="space-y-8">
            <h2 className="text-3xl font-bold text-app-primary">Bảng Giá Dịch Vụ</h2>

            <div className="bg-app-card rounded-lg shadow-md">
                {/* Tabs Navigation */}
                <div className="border-b border-app">
                    <nav className="-mb-px flex space-x-6 px-6 overflow-x-auto" aria-label="Tabs">
                        {visibleTabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActivePage(tab.id as Page)}
                                className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors
                                    ${activePage === tab.id
                                        ? 'border-[var(--color-accent-500)] text-[var(--color-accent-600)] dark:text-[var(--color-accent-400)]'
                                        : 'border-transparent text-app-secondary hover:text-app-primary hover:border-gray-300 dark:hover:border-gray-500'
                                    }
                                `}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </nav>
                </div>

                {/* Tab Content */}
                <div className="p-6 md:p-8">
                    {renderTabContent()}
                </div>
            </div>
        </div>
    );
};

export default Pricing;
