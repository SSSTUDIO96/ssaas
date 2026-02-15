
import React from 'react';
import { useSettings } from '../../../../contexts/AppContext';
import { ComboCategory } from '../../../../types';
import SalarySettings from '../../../../pages/settings/components/SalarySettings';

interface SalaryConfigurationModalProps {
    isOpen: boolean;
    onClose: () => void;
    category: ComboCategory;
}

const SalaryConfigurationModal: React.FC<SalaryConfigurationModalProps> = ({ isOpen, onClose, category }) => {
    const { salaryRules, setSalaryRules } = useSettings();

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">

                {/* Overlay */}
                <div className="fixed inset-0 transition-opacity" aria-hidden="true">
                    <div className="absolute inset-0 bg-gray-500 opacity-75" onClick={onClose}></div>
                </div>

                <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

                <div
                    className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-headline"
                >
                    {/* Header */}
                    <div className="bg-white dark:bg-gray-800 px-4 pt-5 pb-4 sm:p-6 sm:pb-4 border-b border-gray-200 dark:border-gray-700">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-gray-100" id="modal-headline">
                                Cấu hình Lương & Hoa hồng: {category}
                            </h3>
                            <button
                                onClick={onClose}
                                className="bg-white dark:bg-gray-700 rounded-md text-gray-400 hover:text-gray-500 focus:outline-none"
                            >
                                <span className="sr-only">Close</span>
                                <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="p-6">
                        {/* Reuse SalarySettings with fixedCategory */}
                        <SalarySettings
                            rules={salaryRules}
                            setRules={setSalaryRules}
                            fixedCategory={category}
                            onClose={onClose}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SalaryConfigurationModal;
