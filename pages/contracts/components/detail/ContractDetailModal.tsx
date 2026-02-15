import React, { useState, useEffect, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { Contract, CustomerInfo, SelectedContractItem, ComboPackage, CostumeReturnPayload, EditHistoryRecord, Team, DayCompletionStatus, ProductHandoverInfo, StudioEventDayDetails, MakeupServiceSelection, PhotographyServiceSelection, CostumeServiceSelection, ReturnStatus, CostumeRoleKey, ExtraMakeupServiceAssignment, Staff, SelectedItemCostume, StudioWeddingDetails, ContractServiceItemType, SingleService, PrintProduct, SelectedItemWithDates } from '../../../../types';
import { calculateContractTotals, generatePaymentSchedule } from '../../../../utils/financialUtils'; 
import { getVietnamToday } from '../../../../utils/dateUtils';
import { loadPackages } from '../../../../data/pricing/comboPackages'; 
import { initialPrintProducts } from '../../../../data/pricing/printProducts'; 
import { formatContractDisplayId, getContractSuffix } from '../../../../utils/textUtils';
import { useSettings, useContracts, usePersonnel, useInventory } from '../../../../contexts/AppContext';
import { useAuth } from '../../../../contexts/AuthContext';
import { generateContractEditHistory } from '../../../../utils/contractHistoryUtils';
import { initialSingleServices } from '../../../../data/pricing/singleServices';

// Import Refactored Components
import ContractHeader from './detail/ContractHeader';
import ContractSidebar from './detail/ContractSidebar';
import ContractBody from './detail/ContractBody';

// Modals & Shared
import PaymentManagementModal from './PaymentManagementModal';
import PrintPreviewModal from './print/PrintPreviewModal';
import HandoverPreviewModal from './print/HandoverPreviewModal';
import FeedbackModal from './FeedbackModal';
import CostumeReturnModal from './return/CostumeReturnModal';
import SelectItemModal from './SelectItemModal'; 
import CostumeSelectionModal from './selectedItems/CostumeSelectionModal';
import CurrencyInput from '../../../../components/CurrencyInput';

interface ContractDetailModalProps {
    contract: Contract;
    onClose: () => void;
    onUpdateContract: (contract: Contract) => void;
    initialFocusField?: string | null;
}

const CancelContractModal: React.FC<{ isOpen: boolean; onClose: () => void; onConfirm: (reason: string, refundAmount: number, compensationAmount: number, isFullRefund: boolean) => void; totalPaid: number }> = ({ isOpen, onClose, onConfirm, totalPaid }) => {
    const [reason, setReason] = useState(''); const [refundAmount, setRefundAmount] = useState<string>(''); const [compensationAmount, setCompensationAmount] = useState<string>(''); const [isFullRefund, setIsFullRefund] = useState(false);
    if (!isOpen) return null;
    const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (!reason.trim()) { alert('Vui lòng nhập lý do hủy.'); return; } onConfirm(reason, Number(refundAmount), Number(compensationAmount), isFullRefund); };
    return (<div className="fixed inset-0 bg-black bg-opacity-70 z-[100] flex justify-center items-center p-4"><div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-lg p-6" onClick={e => e.stopPropagation()}><h3 className="text-xl font-bold text-red-600 mb-4">Hủy Hợp đồng</h3><div className="mb-4 text-sm text-gray-600 dark:text-gray-400 p-3 bg-red-50 dark:bg-red-900/20 rounded border border-red-100 dark:border-red-900"><strong>Lưu ý quan trọng:</strong><ul className="list-disc list-inside mt-1 space-y-1"><li>Hành động này sẽ chuyển trạng thái HĐ sang "Đã hủy".</li><li>Tất cả trang phục đang được giữ/thuê cho HĐ này sẽ được <strong>tự động trả về kho (Sẵn sàng)</strong>.</li><li>Doanh thu sẽ được tính lại dựa trên số tiền thực tế (đã trừ hoàn tiền).</li><li>Toàn bộ thông tin sẽ chuyển sang chế độ <strong>Chỉ xem</strong>.</li></ul></div><form onSubmit={handleSubmit} className="space-y-4"><div><label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Lý do hủy *</label><textarea value={reason} onChange={e => setReason(e.target.value)} className="w-full p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600" rows={3} required placeholder="Khách đổi ý, v.v..." /></div><div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-700 space-y-4"><div className="flex items-center justify-between"><span className="text-sm font-semibold text-gray-600 dark:text-gray-400">Đã thanh toán:</span><span className="font-mono font-bold text-blue-600">{totalPaid.toLocaleString('vi-VN')} đ</span></div><div><label className="flex items-center space-x-2 cursor-pointer mb-2"><input type="checkbox" checked={isFullRefund} onChange={e => { setIsFullRefund(e.target.checked); if (e.target.checked) setRefundAmount(String(totalPaid)); }} className="h-4 w-4 rounded text-red-600 focus:ring-red-500" /><span className="text-sm font-bold text-gray-800 dark:text-white">Hoàn tiền 100% (Sale không nhận hoa hồng)</span></label><label className="block text-xs font-medium text-gray-500 mb-1">Số tiền hoàn trả khách</label><CurrencyInput value={refundAmount} onChange={setRefundAmount} className="w-full p-2 border rounded-md bg-white dark:bg-gray-800 text-sm" placeholder="0" /></div><div><label className="block text-xs font-medium text-gray-500 mb-1">Số tiền bồi thường (Khách/Studio đền)</label><CurrencyInput value={compensationAmount} onChange={setCompensationAmount} className="w-full p-2 border rounded-md bg-white dark:bg-gray-800 text-sm" placeholder="0" /></div></div><div className="flex justify-end gap-3 pt-4"><button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded text-sm font-medium text-gray-800">Hủy bỏ</button><button type="submit" className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded text-sm font-medium text-white">Xác nhận Hủy</button></div></form></div></div>);
};

const ContractDetailModal: React.FC<ContractDetailModalProps> = ({ contract, onClose, onUpdateContract, initialFocusField }) => {
    // --- State and Hooks ---
    const [localContract, setLocalContract] = useState<Contract>(contract);
    const [editingSection, setEditingSection] = useState<string | null>(null);
    const [manualFocusField, setManualFocusField] = useState<string | null>(null);
    const activeFocusField = manualFocusField || initialFocusField;

    const { checkPermission, user } = useAuth();
    const { studioInfo } = useSettings();
    const { handleCostumeReturn, cancelContract, deleteContract, restoreContract, migrateContractPackage } = useContracts(); 
    const { staffList } = usePersonnel();
    const { removeContractUsage, inventoryItems } = useInventory(); 
    
    // Modal States
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
    const [isHandoverPreviewOpen, setIsHandoverPreviewOpen] = useState(false);
    const [handoverDate, setHandoverDate] = useState<string | null>(null);
    const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
    const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
    const [returnModalData, setReturnModalData] = useState<{dayKey: 'engagementDay' | 'weddingDay', mode: 'primary' | 'deferred'}>({ dayKey: 'engagementDay', mode: 'primary' });
    const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
    const [isSelectItemModalOpen, setIsSelectItemModalOpen] = useState(false);
    const [isCostumeSelectionModalOpen, setIsCostumeSelectionModalOpen] = useState(false);

    const allComboPackages = useMemo(() => loadPackages(), []);

    // --- Sync & Reset ---
    useEffect(() => {
        if (!editingSection) {
            setLocalContract(contract);
        }
    }, [contract, editingSection]);
    
    useEffect(() => {
        setManualFocusField(null);
    }, [initialFocusField, contract.id]);

    // --- Permissions ---
    const isCancelled = localContract.status === 'Đã hủy';
    const isDirector = user?.title === 'Giám Đốc' || user?.title === 'Phó giám đốc';
    const isSale = user?.team === 'Sale';
    const isLeader = user?.title === 'Leader';
    const isReception = user?.team === 'Lễ Tân';
    
    const showFinancials = isDirector || isSale || isReception;
    const showTracker = !isCancelled && (isDirector || isSale || user?.team === 'Photo' || user?.team === 'Hậu kỳ' || user?.team === 'Makeup');
    const showProductHandover = user?.team !== 'Makeup'; // Makeup doesn't need to see handover in main view usually

    const canEditGeneral = !isCancelled && (isDirector || isSale);
    const canEditCostumes = !isCancelled && (canEditGeneral || isReception);
    const canEditMakeup = !isCancelled && (canEditGeneral || user?.team === 'Makeup');
    const canEditPhoto = !isCancelled && (canEditGeneral || user?.team === 'Photo');
    