
import React, { useMemo, useState, useEffect } from 'react';
import { Contract, StudioInfo } from '../../../../types';
import { usePersonnel } from '../../../../contexts/AppContext';
import { getVietnamToday } from '../../../../utils/dateUtils';
import { getContractTimelineEvents } from './timelineUtils';
import { TimelineItem } from './TimelineItem';
import { SparklesIcon, CheckBadgeIcon, ClockIcon, DocumentTextIcon, XMarkIcon, CurrencyDollarIcon, MapPinIcon, PhoneIcon } from '../../../contracts/components/shared/Icons';
import PrintableContract from '../../../contracts/components/print/PrintableContract';
import { generatePaymentSchedule } from '../../../../utils/financialUtils';

const formatShortDate = (date: Date) => {
    return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const formatMoney = (amount: number) => amount.toLocaleString('vi-VN') + ' đ';

// --- Re-declare Modal here or import it if shared (Keeping it local to avoid circular dep issues for now) ---
const ContractViewModal: React.FC<{ isOpen: boolean; onClose: () => void; contract: Contract; studioInfo: StudioInfo }> = ({ isOpen, onClose, contract, studioInfo }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-[110] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white w-full max-w-4xl h-[90vh] rounded-lg shadow-xl flex flex-col overflow-hidden animate-fade-in-up" onClick={e => e.stopPropagation()}>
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

const WelcomeBoard: React.FC<{ contract: Contract; studioInfo: StudioInfo }> = ({ contract, studioInfo }) => {
    const { staffList } = usePersonnel();
    const today = getVietnamToday();
    today.setHours(0, 0, 0, 0);

    // Allow multiple expanded items using a Map/Record
    const [expandedEvents, setExpandedEvents] = useState<Record<string, boolean>>({});
    const [isContractModalOpen, setIsContractModalOpen] = useState(false);

    // 1. Extract Events using Utility, passing the contract view handler
    const events = useMemo(() => {
        return getContractTimelineEvents(contract, staffList, () => setIsContractModalOpen(true));
    }, [contract, staffList]);

    // 2. Identify Next Event
    const nextEvent = useMemo(() => {
        return events.find(e => e.status !== 'completed' && e.date.getTime() >= today.getTime());
    }, [events, today]);

    // 3. Identify Next Payment
    const nextPayment = useMemo(() => {
        const totalPaid = contract.paymentHistory.reduce((sum, p) => sum + p.amount, 0);
        let schedule = contract.paymentSchedule;

        if (!schedule || schedule.length === 0) {
            schedule = generatePaymentSchedule(
                contract.finalAmount,
                totalPaid,
                contract.items,
                contract.cachedConfig,
                contract.creationDate
            );
        }

        let runningTotal = 0;
        for (const item of schedule) {
            runningTotal += item.amount;
            // Check if this installment is NOT fully paid
            // We use a small epsilon for float comparison safety, though usually integers here
            if (totalPaid < runningTotal - 1000) {
                // Determine how much is left for THIS specific installment
                const prevRunningTotal = runningTotal - item.amount;
                const paidForThisStep = Math.max(0, totalPaid - prevRunningTotal);
                const remainingForStep = item.amount - paidForThisStep;

                return {
                    ...item,
                    actualRemaining: remainingForStep
                };
            }
        }
        return null;
    }, [contract]);

    // Auto-expand logic: Run ONCE on mount or contract change
    useEffect(() => {
        const newExpanded: Record<string, boolean> = {};

        // Always expand the first event (Creation)
        if (events.length > 0) newExpanded[events[0].id] = true;

        if (nextEvent) {
            newExpanded[nextEvent.id] = true;
        } else if (events.length > 0) {
            // If all done, expand the last one
            newExpanded[events[events.length - 1].id] = true;
        }
        setExpandedEvents(newExpanded);
    }, [contract.id, events.length]); // Depend on contract ID to reset for new contract

    const handleToggle = (id: string) => {
        setExpandedEvents(prev => ({
            ...prev,
            [id]: !prev[id]
        }));
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden mb-8">
            <ContractViewModal isOpen={isContractModalOpen} onClose={() => setIsContractModalOpen(false)} contract={contract} studioInfo={studioInfo} />

            {/* Header Gradient */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-6 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                    <SparklesIcon className="h-32 w-32" />
                </div>
                <div className="relative z-10">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-blue-100 text-xs font-bold uppercase tracking-wider mb-1">Xin chào,</p>
                            <h2 className="text-3xl font-bold mb-1 text-white">{contract.customerInfo.name}</h2>
                            <p className="text-sm text-blue-200 font-medium mb-4">Chào mừng bạn đến với {studioInfo.name}</p>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-3 mt-2">
                        {/* Next Event Badge */}
                        {nextEvent ? (
                            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3 py-2 rounded-lg text-sm font-medium border border-white/10">
                                <ClockIcon className="h-5 w-5 text-orange-300" />
                                <div>
                                    <p className="text-[10px] text-blue-100 uppercase font-bold">Sự kiện tiếp theo</p>
                                    <p className="leading-tight font-bold text-white">{nextEvent.title} <span className="font-normal text-xs">({formatShortDate(nextEvent.date)})</span></p>
                                </div>
                            </div>
                        ) : (
                            <div className="inline-flex items-center gap-2 bg-green-500/20 backdrop-blur-md px-3 py-2 rounded-lg text-sm font-medium">
                                <CheckBadgeIcon className="h-5 w-5 text-white" />
                                <span className="text-white">Đã hoàn thành tất cả lịch trình</span>
                            </div>
                        )}

                        {/* Next Payment Badge */}
                        {nextPayment && (
                            <div className="inline-flex items-center gap-2 bg-rose-500/30 backdrop-blur-md px-3 py-2 rounded-lg text-sm font-medium border border-rose-400/30 animate-pulse">
                                <CurrencyDollarIcon className="h-5 w-5 text-white" />
                                <div>
                                    <p className="text-[10px] text-rose-100 uppercase font-bold">Thanh toán tiếp theo</p>
                                    <div className="flex flex-col">
                                        <span className="font-bold text-white">{formatMoney(nextPayment.actualRemaining)}</span>
                                        <span className="text-[10px] text-rose-50">
                                            {nextPayment.date ? `${formatShortDate(new Date(nextPayment.date))} - ` : ''}
                                            {nextPayment.description.split('(')[0]}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* NEW FOOTER SECTION: STUDIO CONTACT INFO */}
                    <div className="mt-8 pt-6 border-t border-white/20 flex flex-col md:flex-row gap-6 md:gap-12">
                        {/* Address */}
                        <a
                            href={studioInfo.googleMapLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-start gap-3 group hover:opacity-100 opacity-90 transition-opacity"
                        >
                            <div className="p-2 bg-white/20 rounded-full group-hover:bg-white/30 transition-colors shrink-0">
                                <MapPinIcon className="h-6 w-6 text-white" />
                            </div>
                            <div>
                                <p className="text-[10px] uppercase font-bold text-blue-200 mb-0.5">Địa chỉ Studio (Google Map)</p>
                                <p className="text-base font-bold leading-tight text-white">{studioInfo.address}</p>
                            </div>
                        </a>

                        {/* Hotline */}
                        <a
                            href={`tel:${studioInfo.phone}`}
                            className="flex items-center gap-3 group hover:opacity-100 opacity-90 transition-opacity"
                        >
                            <div className="p-2 bg-white/20 rounded-full group-hover:bg-white/30 transition-colors shrink-0">
                                <PhoneIcon className="h-6 w-6 text-white" />
                            </div>
                            <div>
                                <p className="text-[10px] uppercase font-bold text-blue-200 mb-0.5">Hotline Hỗ trợ</p>
                                <p className="text-2xl font-black tracking-wide text-white">{studioInfo.phone}</p>
                            </div>
                        </a>
                    </div>
                </div>
            </div>

            {/* Vertical Timeline Body */}
            <div className="p-6 bg-gray-50 dark:bg-gray-900">
                <div className="relative">
                    {/* The Vertical Line */}
                    <div className="absolute left-6 top-4 bottom-4 w-0.5 bg-gray-200 dark:bg-gray-700"></div>

                    <div className="space-y-4">
                        {events.map((event) => (
                            <TimelineItem
                                key={event.id}
                                event={event}
                                isNext={nextEvent?.id === event.id}
                                isExpanded={!!expandedEvents[event.id]}
                                onToggle={() => handleToggle(event.id)}
                            />
                        ))}

                        {events.length === 0 && (
                            <div className="text-center text-gray-400 italic py-8">
                                Chưa có lịch trình chi tiết.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default WelcomeBoard;
