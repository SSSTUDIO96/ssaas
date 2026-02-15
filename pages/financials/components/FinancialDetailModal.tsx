import React from 'react';

interface FinancialDetailModalProps {
    title: string;
    onClose: () => void;
    children: React.ReactNode;
    widthClass?: string;
}

const FinancialDetailModal: React.FC<FinancialDetailModalProps> = ({ title, onClose, children, widthClass = 'max-w-2xl' }) => {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div 
                className={`bg-app-card rounded-lg shadow-xl w-full ${widthClass} max-h-[80vh] flex flex-col`}
                onClick={e => e.stopPropagation()}
            >
                <div className="flex-shrink-0 flex justify-between items-center p-4 border-b border-app">
                    <h3 className="text-xl font-bold text-app-primary">{title}</h3>
                    <button onClick={onClose} className="text-app-secondary hover:text-app-primary text-2xl">&times;</button>
                </div>
                <div className="flex-grow p-6 overflow-y-auto">
                    {children}
                </div>
                 <div className="flex-shrink-0 flex justify-end p-4 bg-app-bg/50 border-t border-app">
                    <button onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 dark:bg-gray-600 hover:bg-gray-300 dark:hover:bg-gray-500">
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FinancialDetailModal;