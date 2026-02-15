
import React, { useState, useMemo } from 'react';
import { Contract, CustomerFeedback, StudioInfo } from '../../../types';
import { usePersonnel, useSettings } from '../../../contexts/AppContext';
import { DocumentTextIcon, XMarkIcon } from '../../contracts/components/shared/Icons';
import PrintableContract from '../../contracts/components/print/PrintableContract';

// Import newly extracted components
import WelcomeBoard from './timeline/WelcomeBoard';
import ContractFinancialSummary from './ContractFinancialSummary';
import FeedbackSection from './FeedbackSection';
import ProductViewModal from '../../contracts/components/product-view/ProductViewModal';
import CostumeGalleryModal from './CostumeGalleryModal';

interface CustomerContractTimelineProps {
    contract: Contract;
    onUpdateContract: (contract: Contract) => void;
}

// Local Icon for Disclaimer
const ExclamationCircleIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
    </svg>
);

// --- Helper Components ---
const ViewContractModal: React.FC<{ isOpen: boolean; onClose: () => void; contract: Contract; studioInfo: StudioInfo }> = ({ isOpen, onClose, contract, studioInfo }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-[100] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white w-full max-w-4xl h-[90vh] rounded-lg shadow-xl flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b flex justify-between items-center bg-gray-50">
                    <h3 className="font-bold text-lg text-gray-800">Chi tiết Hợp đồng Dịch vụ</h3>
                    <button onClick={onClose}><XMarkIcon className="h-6 w-6 text-gray-500 hover:text-gray-800" /></button>
                </div>
                <div className="flex-grow overflow-y-auto p-4 bg-gray-100">
                    <div className="bg-white shadow-sm p-4 min-h-full">
                        <PrintableContract contract={contract} studioInfo={studioInfo} />
                    </div>
                </div>
                <div className="p-4 border-t bg-gray-50 text-right">
                    <button onClick={onClose} className="px-6 py-2 bg-gray-200 hover:bg-gray-300 rounded-md font-bold text-gray-700">Đóng</button>
                </div>
            </div>
        </div>
    );
};

const CustomerContractTimeline: React.FC<CustomerContractTimelineProps> = ({ contract, onUpdateContract }) => {
    const { staffList } = usePersonnel();
    const { studioInfo } = useSettings();
    const [isViewModalOpen, setIsViewModalOpen] = useState(false);
    const [isProductViewOpen, setIsProductViewOpen] = useState(false);
    const [isCostumeModalOpen, setIsCostumeModalOpen] = useState(false);

    const handleFeedbackSubmit = (feedback: CustomerFeedback) => {
        const updatedContract = {
            ...contract,
            status: 'Hoàn thành' as const,
            feedback: { ...feedback, date: new Date().toISOString() }
        };
        onUpdateContract(updatedContract);
    };

    // Determine if feedback section should be shown at the top
    const isReadyForFeedback = useMemo(() => {
        // 1. Explicitly marked as completed
        if (contract.status === 'Hoàn thành') return true;
        // 2. Already has feedback
        if (contract.feedback) return true;

        // 3. Logic: Payment Complete OR Costume Return Complete (whichever is applicable and done)
        const totalPaid = contract.paymentHistory.reduce((sum, p) => sum + p.amount, 0);
        const isPaid = totalPaid >= (contract.finalAmount - 1000); // Tolerance

        return isPaid;
    }, [contract]);

    return (
        <div className="space-y-6 animate-fade-in pb-10">
            <ViewContractModal
                isOpen={isViewModalOpen}
                onClose={() => setIsViewModalOpen(false)}
                contract={contract}
                studioInfo={studioInfo}
            />

            <ProductViewModal
                isOpen={isProductViewOpen}
                onClose={() => setIsProductViewOpen(false)}
                contract={contract}
                onSave={(updated) => {
                    onUpdateContract(updated);
                }}
            />

            <CostumeGalleryModal
                isOpen={isCostumeModalOpen}
                onClose={() => setIsCostumeModalOpen(false)}
                contract={contract}
                onSave={(updated) => {
                    onUpdateContract(updated);
                }}
            />

            {/* Header Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h3 className="text-xl font-bold text-gray-800">
                        Hợp đồng {contract.items.find(i => i.type === 'Gói Combo')?.item.name || 'Dịch vụ'}
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">
                        Ngày tạo: {new Date(contract.creationDate).toLocaleDateString('vi-VN')}
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-sm font-bold border ${contract.status === 'Hoàn thành' ? 'bg-green-100 text-green-700 border-green-200' : contract.status === 'Đã hủy' ? 'bg-red-100 text-red-700 border-red-200' : 'bg-blue-100 text-blue-700 border-blue-200'}`}>
                        {contract.status}
                    </span>
                    <button
                        onClick={() => setIsViewModalOpen(true)}
                        className="text-sm font-bold text-blue-600 hover:bg-blue-50 px-3 py-1 rounded-full transition-colors flex items-center gap-1 border border-blue-200"
                    >
                        <DocumentTextIcon className="h-4 w-4" /> Xem HĐ
                    </button>
                    {/* Xem San Pham */}
                    <button
                        onClick={() => setIsProductViewOpen(true)}
                        className="text-sm font-bold text-indigo-600 hover:bg-indigo-50 px-3 py-1 rounded-full transition-colors flex items-center gap-1 border border-indigo-200"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        Xem Ảnh/SP
                    </button>
                    {/* Chon Trang Phuc */}
                    <button
                        onClick={() => setIsCostumeModalOpen(true)}
                        className="text-sm font-bold text-pink-600 hover:bg-pink-50 px-3 py-1 rounded-full transition-colors flex items-center gap-1 border border-pink-200"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                        </svg>
                        Chọn Trang phục
                    </button>
                </div>
            </div>

            {/* Feedback Section (Top) - Only if Ready */}
            {isReadyForFeedback && (
                <FeedbackSection contract={contract} staffList={staffList} onSubmit={handleFeedbackSubmit} />
            )}

            {/* Main Timeline (WelcomeBoard) */}
            <WelcomeBoard contract={contract} studioInfo={studioInfo} />

            {/* Financial Summary */}
            <ContractFinancialSummary contract={contract} />

            {/* Disclaimer Alert */}
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 flex items-start gap-3 shadow-sm">
                <ExclamationCircleIcon className="h-6 w-6 text-orange-600 shrink-0 mt-0.5" />
                <div className="text-sm text-orange-800">
                    <p className="font-bold mb-1">LƯU Ý QUAN TRỌNG:</p>
                    <p className="leading-relaxed">
                        Quý khách vui lòng kiểm tra kỹ lại các hạng mục trong hợp đồng (gói chụp, ngày giờ, trang phục...).
                        Nếu có bất kỳ thông tin nào <strong>sai sót hoặc chưa được cập nhật</strong>, xin vui lòng báo lại ngay để EKIP kịp thời hỗ trợ xử lý. Xin cảm ơn!
                    </p>
                </div>
            </div>

        </div>
    );
};

export default CustomerContractTimeline;
