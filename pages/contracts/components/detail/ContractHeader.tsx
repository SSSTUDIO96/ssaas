
import React from 'react';
import { Contract } from '../../../../types';
import { XMarkIcon, CameraIcon, SparklesIcon, HeartIcon } from '../shared/Icons';
import { formatContractDisplayId, getContractSuffix } from '../../../../utils/textUtils';

interface ContractHeaderProps {
    contract: Contract;
    isCancelled: boolean;
    canManageContract: boolean;
    onPrintContract: () => void;
    onPrintHandover: () => void;
    onClose: () => void;
}

const DateBadge: React.FC<{ label: string; date: string; icon: React.ReactNode; colorClass: string }> = ({ label, date, icon, colorClass }) => (
    <div className={`flex items-center gap-1.5 px-2 py-1 rounded-md border text-xs ${colorClass}`}>
        {icon}
        <span className="opacity-70 font-medium">{label}:</span>
        <span className="font-bold">{new Date(date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}</span>
    </div>
);

const ContractHeader: React.FC<ContractHeaderProps> = ({
    contract,
    isCancelled,
    canManageContract,
    onPrintContract,
    onPrintHandover,
    onOpenProductView,
    onClose
}) => {
    // Extract Product Progress Status
    const mainPackageItem = contract.items.find(i => i.type === 'Gói Combo');
    const productStatus = mainPackageItem?.productHandoverInfo?.productHandoverStatus;

    // Check Category for Print Buttons
    const category = (mainPackageItem?.item as any)?.category;
    const isWeddingContract = category === 'Cưới Studio';

    // Extract Dates
    const shootDate = mainPackageItem?.shootDayInfo?.date;
    const engagementDate = mainPackageItem?.studioWeddingDetails?.engagementDay?.date;
    const weddingDate = mainPackageItem?.studioWeddingDetails?.weddingDay?.date;

    // Check if we should display dates (Cưới Studio or any package with these dates set)
    const hasDates = shootDate || engagementDate || weddingDate;

    return (
        <div className={`p-4 border-b border-app flex justify-between items-start shadow-sm ${isCancelled ? 'bg-red-50 dark:bg-red-900/30' : 'bg-white dark:bg-gray-800'}`}>
            <div className="flex items-start gap-4">
                <div className={`p-2 rounded-lg mt-1 ${isCancelled ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                    <span className="font-bold text-xl">{contract.id.split('.').pop()}</span>
                </div>
                <div>
                    <h2 className="text-lg font-bold text-app-primary flex items-center gap-3">
                        {formatContractDisplayId(contract, contract.id)}
                        {isCancelled && <span className="text-xs text-red-600 bg-white border border-red-200 px-2 py-0.5 rounded-full">ĐÃ HỦY</span>}
                    </h2>
                    <div className="text-xs text-gray-500 font-mono italic">
                        {getContractSuffix(contract.id)}
                    </div>

                    <div className="flex flex-wrap gap-2 mt-1.5 items-center">
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold border ${contract.status === 'Hoàn thành' ? 'bg-green-100 text-green-700 border-green-200' : contract.status === 'Đã hủy' ? 'bg-red-100 text-red-700 border-red-200' : 'bg-blue-100 text-blue-700 border-blue-200'}`}>
                            {contract.status}
                        </span>

                        {productStatus && !isCancelled && (
                            <span className="px-2 py-0.5 rounded text-xs font-semibold bg-purple-100 text-purple-700 border border-purple-200 flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse"></span>
                                {productStatus}
                            </span>
                        )}
                    </div>

                    {/* KEY DATES DISPLAY */}
                    {hasDates && !isCancelled && (
                        <div className="flex flex-wrap gap-2 mt-2 pt-2 border-t border-dashed border-gray-200 dark:border-gray-700">
                            {shootDate && <DateBadge label="Chụp" date={shootDate} icon={<CameraIcon className="h-3 w-3" />} colorClass="bg-blue-50 border-blue-100 text-blue-700 dark:bg-blue-900/30 dark:border-blue-800 dark:text-blue-300" />}
                            {engagementDate && <DateBadge label="Ăn hỏi" date={engagementDate} icon={<SparklesIcon className="h-3 w-3" />} colorClass="bg-pink-50 border-pink-100 text-pink-700 dark:bg-pink-900/30 dark:border-pink-800 dark:text-pink-300" />}
                            {weddingDate && <DateBadge label="Cưới" date={weddingDate} icon={<HeartIcon className="h-3 w-3" />} colorClass="bg-red-50 border-red-100 text-red-700 dark:bg-red-900/30 dark:border-red-800 dark:text-red-300" />}
                        </div>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-3">
                {canManageContract && isWeddingContract && (
                    <>
                        <button onClick={onPrintContract} className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors" title="In Hợp đồng">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
                        </button>
                        <button onClick={onPrintHandover} className="p-2 text-gray-500 hover:text-purple-600 hover:bg-purple-50 rounded-md transition-colors" title="In Biên bản bàn giao">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                        </button>
                    </>
                )}
                <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
                    <XMarkIcon className="h-6 w-6" />
                </button>
            </div>
        </div>
    );
};

export default ContractHeader;
