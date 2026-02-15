
import React, { useState, useRef, useLayoutEffect, useMemo } from 'react';
import { ProductProgressStatus } from '../../../types';
import { PencilIcon, ArrowPathIcon, ClockIcon, UserGroupIcon, ExclamationTriangleIcon, PhotoIcon } from './shared/Icons';

interface ProductProgressTrackerProps {
    currentStatus: ProductProgressStatus;
    onStatusChange: (newStatus: ProductProgressStatus) => void;
    progressHistory?: { status: ProductProgressStatus; date: string; user: string; resultSummary?: any }[];
    canEditProcess?: boolean;
    canFinalizeHandover?: boolean;
    hasPhysicalProducts?: boolean;
    // New props for Warning Logic
    editedPhotoReturnDate?: string;
    printedProductReturnDate?: string;
    onSelectOnBehalf?: () => void;
    onSelectPrintPhotos?: () => void;
}

const fullPathWithPrint: ProductProgressStatus[] = [
    'Chưa chụp',
    'Đã chụp (Chờ gửi ảnh gốc)',
    'Đã gửi ảnh gốc (Chờ chọn ảnh sửa)',
    'Đã chọn ảnh sửa (Chờ sửa)',
    'Đã sửa (Chờ kiểm tra)',
    'Sửa OK (Chờ chọn, gửi in)',
    'Đã chọn ảnh in (Chờ in)',
    'Đã gửi in (Chờ kiểm tra)',
    'Đã nhận ảnh in (Chờ bàn giao)',
    'Bàn giao hoàn tất'
];

const shortPathDigital: ProductProgressStatus[] = [
    'Chưa chụp',
    'Đã chụp (Chờ gửi ảnh gốc)',
    'Đã gửi ảnh gốc (Chờ chọn ảnh sửa)',
    'Đã chọn ảnh sửa (Chờ sửa)',
    'Đã sửa (Chờ kiểm tra)',
    'Sửa OK (Hoàn tất)'
];

const errorStatusMap: Partial<Record<ProductProgressStatus, ProductProgressStatus>> = {
    //'Đã sửa chờ kiểm tra': 'Sửa Fix lỗi', // Logic Removed or needs Update
    //'Đã gửi in (Chờ kiểm tra)': 'Đã nhận lỗi gửi in lại'
};

interface StepProps {
    status: ProductProgressStatus;
    isActive: boolean;
    isCompleted: boolean;
    isClickable: boolean;
    historyDetail?: { date: string; user: string };
    onClick: (event: React.MouseEvent<HTMLDivElement>) => void;
    isWarning?: boolean;
    warningType?: 'red' | 'yellow'; // New prop to distinguish warning level
    warningMessage?: string;
}

const StepNode: React.FC<StepProps> = ({ status, isActive, isCompleted, isClickable, historyDetail, onClick, isWarning, warningType, warningMessage }) => {
    const [isHovered, setIsHovered] = useState(false);

    // Reduced size classes for compact UI
    let circleClass = 'w-4 h-4 rounded-full transition-all flex items-center justify-center relative shadow-sm';
    let textClass = 'text-[9px] leading-tight mt-1.5 font-medium transition-colors relative text-center px-1 break-words w-full';

    // Visual State Logic
    if (isActive) {
        if (isWarning) {
            // Updated to ensure cursor-pointer if clickable
            if (warningType === 'red') {
                circleClass += ` bg-red-600 ring-2 ring-red-200 dark:ring-red-900 ${isClickable ? 'cursor-pointer hover:bg-red-700' : 'cursor-default'} animate-pulse`;
                textClass += ' text-red-600 font-bold';
            } else {
                circleClass += ` bg-yellow-500 ring-2 ring-yellow-200 dark:ring-yellow-900 ${isClickable ? 'cursor-pointer hover:bg-yellow-600' : 'cursor-default'} animate-pulse`;
                textClass += ' text-yellow-600 font-bold';
            }
        } else {
            circleClass += ' bg-blue-600 ring-2 ring-blue-200 dark:ring-blue-900 cursor-default scale-110';
            textClass += ' text-blue-600 dark:text-blue-400 font-bold';
        }
    } else if (isCompleted) {
        circleClass += ` bg-blue-600 ${isClickable ? 'hover:bg-blue-700 cursor-pointer hover:scale-110' : 'cursor-default'}`;
        textClass += ' text-gray-700 dark:text-gray-300';
    } else {
        // Inactive / Future steps
        if (isWarning) {
            // Show warning even on future/inactive steps if deadline is close/passed
            // Ensure clickable
            const cursorClass = isClickable ? 'cursor-pointer' : 'cursor-default';
            if (warningType === 'red') {
                circleClass += ` bg-white border-2 border-red-500 ring-1 ring-red-100 ${cursorClass}`;
                textClass += ' text-red-500 font-bold';
            } else {
                circleClass += ` bg-white border-2 border-yellow-500 ring-1 ring-yellow-100 ${cursorClass}`;
                textClass += ' text-yellow-600 font-bold';
            }
        } else {
            circleClass += ` bg-gray-300 dark:bg-gray-600 ${isClickable ? 'hover:bg-blue-400 cursor-pointer hover:scale-110' : ''}`;
            textClass += ' text-gray-400 dark:text-gray-500';
        }
    }

    if (isClickable && !isActive) {
        circleClass += ' ring-2 ring-yellow-300 ring-offset-1 dark:ring-offset-gray-900';
    }

    return (
        <div
            className="flex flex-col items-center group relative flex-1 min-w-[60px]"
            onClick={isClickable ? onClick : undefined}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {/* Warning Icon Badge - Positioned clearly above */}
            {isWarning && (
                <div className={`absolute -top-4 left-1/2 -translate-x-1/2 z-20 ${warningType === 'red' ? 'animate-bounce text-red-500' : 'animate-pulse text-yellow-500'}`}>
                    <ExclamationTriangleIcon className="h-4 w-4 bg-white rounded-full" />
                </div>
            )}

            {/* Tooltip - Adjusted for smaller font and position */}
            {isHovered && (historyDetail || isWarning) && (
                <div className="absolute top-6 left-1/2 -translate-x-1/2 w-40 bg-gray-800 text-white text-[9px] rounded-lg p-1.5 shadow-2xl z-[100] pointer-events-none animate-fade-in border border-gray-600">
                    {/* Arrow pointing up */}
                    <div className="absolute top-[-5px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-b-[5px] border-b-gray-800"></div>

                    {isWarning && (
                        <div className={`mb-1 pb-1 border-b border-gray-600 font-bold flex items-center gap-1 ${warningType === 'red' ? 'text-red-300' : 'text-yellow-300'}`}>
                            <ExclamationTriangleIcon className="h-3 w-3" />
                            {warningMessage}
                        </div>
                    )}

                    {historyDetail && (
                        <div>
                            <p className="font-bold text-gray-400 mb-0.5 uppercase tracking-wide">Cập nhật bởi:</p>
                            <div className="flex items-center gap-1.5 mb-0.5">
                                <UserGroupIcon className="h-2.5 w-2.5 text-blue-300" />
                                <span className="font-semibold truncate">{historyDetail.user}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <ClockIcon className="h-2.5 w-2.5 text-green-300" />
                                <span>{new Date(historyDetail.date).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</span>
                            </div>
                        </div>
                    )}
                </div>
            )}

            <div className="relative z-10 p-1">
                <div className={circleClass}>
                    {isCompleted && !isActive && (
                        <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
                    )}
                    {isActive && !isWarning && (
                        <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></div>
                    )}
                    {/* Exclamation mark inside circle if warning but inactive */}
                    {!isCompleted && !isActive && isWarning && (
                        <span className={`text-[9px] font-bold ${warningType === 'red' ? 'text-red-500' : 'text-yellow-600'}`}>!</span>
                    )}
                    {isActive && isWarning && (
                        <span className="text-[9px] font-bold text-white">!</span>
                    )}
                </div>
            </div>

            <div className={textClass}>
                {status}
                {historyDetail && (
                    <span className="block text-[8px] text-gray-400 mt-0.5 font-mono">
                        {new Date(historyDetail.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}
                    </span>
                )}
            </div>
        </div>
    );
};

const ProductProgressTracker: React.FC<ProductProgressTrackerProps> = ({
    currentStatus,
    onStatusChange,
    progressHistory,
    canEditProcess,
    canFinalizeHandover,
    hasPhysicalProducts = true,
    editedPhotoReturnDate,
    printedProductReturnDate,
    onSelectOnBehalf,
    onSelectPrintPhotos
}) => {
    const [isEditingMode, setIsEditingMode] = useState(false);
    const [showFullHistory, setShowFullHistory] = useState(false);

    const activePath = hasPhysicalProducts ? fullPathWithPrint : shortPathDigital;
    const activeIndex = activePath.indexOf(currentStatus);

    const getLastHistory = (status: ProductProgressStatus) => {
        // 1. Try to find real history
        if (progressHistory) {
            const entry = [...progressHistory].reverse().find(h => h.status === status);
            if (entry) return { date: entry.date, user: entry.user };
        }

        // 2. Fallback for Completed/Active steps without history (Legacy/Demo)
        // Check if this status is "behind" or "equal" to current status
        const statusIdx = activePath.indexOf(status);
        const currentIdx = activePath.indexOf(currentStatus);

        if (statusIdx !== -1 && currentIdx !== -1 && statusIdx <= currentIdx) {
            // Special Case: "Chưa chụp" usually doesn't have a history entry unless explicitly set, 
            // but if it's the very first step, maybe we don't show tooltip? 
            // User requested "hiển thị lịch sử rõ ràng".
            // Let's fallback to specific messages.

            // If it's effectively "Done" or "Current", show a fallback if missing.
            return {
                date: new Date().toISOString(), // Use current date or a placeholder 
                user: 'System (Demo/Legacy)'
            };
        }

        return undefined;
    }

    // --- WARNING CHECK LOGIC ---
    // Updated: Check warning if NOT completed (Active or Future/Pending)
    const checkWarning = (status: ProductProgressStatus, isCompleted: boolean): { isWarning: boolean, warningType?: 'red' | 'yellow', message: string } => {
        // If completed, no need to warn about deadlines anymore
        if (isCompleted) return { isWarning: false, message: '' };

        const now = new Date();
        now.setHours(0, 0, 0, 0);

        // Logic Helper
        const analyzeDeadline = (deadlineDateStr: string, label: string) => {
            const deadline = new Date(deadlineDateStr);
            deadline.setHours(0, 0, 0, 0);

            const diffTime = deadline.getTime() - now.getTime();
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            if (diffDays < 0) return { isWarning: true, warningType: 'red' as const, message: `Quá hạn trả ${label}!` };
            // 1 day or less (Need immediate action because printing takes time)
            if (diffDays <= 1) return { isWarning: true, warningType: 'red' as const, message: `Gấp: Còn ${diffDays === 0 ? 'trong ngày' : diffDays + ' ngày'}` };
            // 3 days (Warning zone)
            if (diffDays <= 3) return { isWarning: true, warningType: 'yellow' as const, message: `Sắp đến hạn (${diffDays} ngày)` };

            return { isWarning: false, message: '' };
        };

        // 1. File sửa
        if (status === 'Đã sửa (Chờ kiểm tra)' && editedPhotoReturnDate) {
            return analyzeDeadline(editedPhotoReturnDate, 'file sửa');
        }

        // 2. Ảnh in (Gửi in)
        if (status === 'Sửa OK (Chờ chọn, gửi in)' && hasPhysicalProducts && printedProductReturnDate) {
            const result = analyzeDeadline(printedProductReturnDate, 'ảnh in');
            if (result.isWarning) {
                result.message = result.warningType === 'red' ? 'Gấp: Gửi in ngay!' : result.message;
            }
            return result;
        }

        // 3. Ảnh in (Trả khách)
        if (status === 'Đã nhận ảnh in (Chờ bàn giao)' && hasPhysicalProducts && printedProductReturnDate) {
            return analyzeDeadline(printedProductReturnDate, 'ảnh in');
        }

        return { isWarning: false, message: '' };
    };


    const getStepState = (status: ProductProgressStatus) => {
        const index = activePath.indexOf(status);
        const isCompleted = index < activeIndex && index !== -1;
        const isActive = index === activeIndex;

        let isClickable = false;

        // --- STRICT PROGRESSION LOGIC ---
        // 1. Always allow clicking the immediate NEXT step (n+1)
        if (canEditProcess && index === activeIndex + 1) {
            isClickable = true;
        }

        // 2. Editing Mode: Allow clicking previous steps (History correction)
        if (isEditingMode && index < activeIndex) {
            isClickable = true;
        }

        // 3. Allow re-confirming current step if it's active (especially if warning/late to mark done?)
        // Actually, you click next step to mark current done.
        // But if current step is "Done" state (like Bàn giao ok), allow clicking to re-confirm? No.

        // 4. Final Handover special permission
        if (canFinalizeHandover) {
            if (status === 'Bàn giao hoàn tất' && currentStatus === 'Đã nhận ảnh in (Chờ bàn giao)') isClickable = true;
            if (!hasPhysicalProducts && status === 'Bàn giao hoàn tất' && currentStatus === 'Sửa OK (Hoàn tất)') isClickable = true;
        }

        const historyDetail = getLastHistory(status);
        const warningState = checkWarning(status, isCompleted);

        return {
            isActive,
            isCompleted,
            isClickable,
            historyDetail,
            isWarning: warningState.isWarning,
            warningType: warningState.warningType,
            warningMessage: warningState.message
        };
    };

    const handleStepClick = (status: ProductProgressStatus, event: React.MouseEvent<HTMLDivElement>) => {
        const clickedIndex = activePath.indexOf(status);

        // --- STRICT PROGRESSION CHECK ---
        // 1. Cannot skip steps forward (jumping more than 1 step ahead)
        if (clickedIndex > activeIndex + 1) {
            alert(`Không thể bỏ qua quy trình! Vui lòng cập nhật bước "${activePath[activeIndex + 1]}" trước.`);
            return;
        }

        // 2. Special Check: Cannot proceed if 'Chưa chụp'
        if (currentStatus === 'Chưa chụp' && status !== 'Đã chụp (Chờ gửi ảnh gốc)' && clickedIndex > activeIndex) {
            alert('Hợp đồng chưa chụp! Vui lòng xác nhận "Đã chụp" trước khi thực hiện các bước hậu kỳ.');
            return;
        }

        // 3. Backward navigation (Editing Mode)
        if (isEditingMode && clickedIndex < activeIndex) {
            if (window.confirm(`Bạn có chắc chắn muốn quay lại bước cũ: "${status}"?`)) {
                onStatusChange(status);
                setIsEditingMode(false);
            }
            return;
        }

        // 4. Normal Progression (Next Step)
        if (clickedIndex === activeIndex + 1) {
            onStatusChange(status);
        }
    };

    return (
        <div className="w-full">
            <div className="flex justify-between items-center mb-2">
                <h6 className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                    Tiến độ {hasPhysicalProducts ? '(In ấn)' : '(File)'}
                    {progressHistory && progressHistory.length > 0 && (
                        <button
                            onClick={() => setShowFullHistory(!showFullHistory)}
                            className="text-[10px] font-normal text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100 hover:bg-blue-100 transition-colors"
                        >
                            {showFullHistory ? 'Ẩn lịch sử' : 'Xem lịch sử'}
                        </button>
                    )}
                </h6>
                {canEditProcess && (
                    <button
                        onClick={() => setIsEditingMode(!isEditingMode)}
                        className={`flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded border transition-colors ${isEditingMode ? 'bg-yellow-100 text-yellow-800 border-yellow-300 animate-pulse' : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'}`}
                    >
                        {isEditingMode ? <><ArrowPathIcon className="h-3 w-3" /> Đang sửa (Chọn bước cũ)</> : <><PencilIcon className="h-3 w-3" /> Sửa tiến trình</>}
                    </button>
                )}
            </div>

            {showFullHistory && progressHistory && (
                <div className="mb-4 p-2 bg-gray-50 dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 max-h-32 overflow-y-auto custom-scrollbar">
                    <table className="w-full text-left text-[10px]">
                        <thead className="sticky top-0 bg-gray-50 dark:bg-gray-800">
                            <tr className="text-gray-500 border-b border-gray-200 dark:border-gray-700">
                                <th className="pb-1 font-medium w-24 pl-1">Thời gian</th>
                                <th className="pb-1 font-medium">Người sửa</th>
                                <th className="pb-1 font-medium text-right pr-1">Trạng thái</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                            {[...progressHistory].reverse().map((h, idx) => (
                                <tr key={idx}>
                                    <td className="py-1 pl-1 text-gray-600 dark:text-gray-400 font-mono">{new Date(h.date).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</td>
                                    <td className="py-1 font-semibold text-app-primary">{h.user}</td>
                                    <td className="py-1 text-blue-600 text-right">{h.status}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Container with overflow-x-auto for horizontal scroll */}
            <div className="relative pt-12 pb-36 overflow-x-auto custom-scrollbar -mx-2 px-2">
                <div className="flex items-start min-w-max w-full">
                    {activePath.map((status, index) => {
                        const errorStatus = errorStatusMap[status];
                        const stepState = getStepState(status);
                        const isNextStepActiveOrCompleted = getStepState(activePath[index + 1])?.isActive || getStepState(activePath[index + 1])?.isCompleted;
                        const isErrorStepActiveOrCompleted = errorStatus ? (getStepState(errorStatus)?.isActive || getStepState(errorStatus)?.isCompleted) : false;
                        const showLine = index < activePath.length - 1;
                        const isLineActive = stepState.isCompleted && isNextStepActiveOrCompleted;

                        // Check if we should render 'Select on Behalf' button on this line
                        // It should be between "Đã gửi ảnh gốc (Chờ chọn ảnh sửa)" (index) and "Đã chọn ảnh sửa (Chờ sửa)" (index + 1)
                        const isSelectPhotosStep = status === 'Đã gửi ảnh gốc (Chờ chọn ảnh sửa)' && onSelectOnBehalf;

                        // Check if we should render 'Select Print Photos' button on this line
                        // It should be between "Sửa OK (Chờ chọn, gửi in)" (index) and "Đã gửi in (Chờ kiểm tra)" (index + 1)
                        // Note: The status string might need exact match check
                        const isSelectPrintStep = status === 'Sửa OK (Chờ chọn, gửi in)' && onSelectPrintPhotos;

                        return (
                            <React.Fragment key={status}>
                                <div className="relative flex flex-col items-center flex-1 min-w-[60px]">
                                    <StepNode {...stepState} status={status} onClick={(e) => handleStepClick(status, e)} />

                                    {/* Error Branch Node - Pushed further down to h-28 (112px) and top-32 (128px) */}
                                    {errorStatus && (
                                        <>
                                            <div className={`absolute top-[10px] left-1/2 w-0.5 h-28 -translate-x-1/2 ${isErrorStepActiveOrCompleted || stepState.isActive ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'}`} />
                                            <div className="absolute top-32 left-1/2 -translate-x-1/2 w-full flex justify-center">
                                                <StepNode {...getStepState(errorStatus)} status={errorStatus} onClick={(e) => handleStepClick(errorStatus, e)} />
                                            </div>
                                        </>
                                    )}
                                </div>
                                {/* Connector Line */}
                                {showLine && (
                                    <div className={`relative flex-1 h-0.5 mt-[7px] min-w-[10px] ${isLineActive ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'}`}>
                                        {isSelectPhotosStep && (
                                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onSelectOnBehalf && onSelectOnBehalf();
                                                    }}
                                                    className="w-6 h-6 rounded-full bg-white border-2 border-indigo-500 text-indigo-600 flex items-center justify-center hover:bg-indigo-50 hover:scale-110 transition-all shadow-sm group"
                                                    title="Chọn ảnh sửa hộ khách"
                                                >
                                                    <PencilIcon className="w-3 h-3" />
                                                    {/* Tooltip on Hover */}
                                                    <span className="absolute -top-7 left-1/2 -translate-x-1/2 w-max bg-gray-800 text-white text-[9px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                                        Chọn hộ khách
                                                    </span>
                                                </button>
                                            </div>
                                        )}
                                        {isSelectPrintStep && (
                                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onSelectPrintPhotos && onSelectPrintPhotos();
                                                    }}
                                                    className="w-6 h-6 rounded-full bg-white border-2 border-purple-500 text-purple-600 flex items-center justify-center hover:bg-purple-50 hover:scale-110 transition-all shadow-sm group"
                                                    title="Chọn ảnh in"
                                                >
                                                    <PhotoIcon className="w-3 h-3" />
                                                    {/* Tooltip on Hover */}
                                                    <span className="absolute -top-7 left-1/2 -translate-x-1/2 w-max bg-gray-800 text-white text-[9px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                                        Chọn ảnh in
                                                    </span>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </React.Fragment>
                        );
                    })}
                </div>
            </div>

            {/* Special Handover Confirmation Button for Sale/Lễ Tân only */}
            {canFinalizeHandover && hasPhysicalProducts && currentStatus === 'Đã nhận ảnh in (Chờ bàn giao)' && (
                <div className="mt-4 p-3 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-lg border border-green-200 dark:border-green-800">
                    <div className="flex items-center justify-between gap-4">
                        <div>
                            <p className="text-sm font-semibold text-green-800 dark:text-green-300">Sẵn sàng bàn giao sản phẩm</p>
                            <p className="text-xs text-green-600 dark:text-green-400">Xác nhận khi đã giao đầy đủ sản phẩm cho khách hàng</p>
                        </div>
                        <button
                            onClick={() => onStatusChange('Bàn giao hoàn tất')}
                            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-bold rounded-lg shadow-md transition-all hover:scale-105 flex items-center gap-2"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                            Xác nhận Bàn giao hoàn tất
                        </button>
                    </div>
                </div>
            )}

            {/* Confirmation for digital-only products */}
            {canFinalizeHandover && !hasPhysicalProducts && currentStatus === 'Sửa OK (Hoàn tất)' && (
                <div className="mt-4 p-3 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-lg border border-green-200 dark:border-green-800">
                    <div className="flex items-center justify-between gap-4">
                        <div>
                            <p className="text-sm font-semibold text-green-800 dark:text-green-300">Sẵn sàng bàn giao file</p>
                            <p className="text-xs text-green-600 dark:text-green-400">Xác nhận khi đã gửi đầy đủ file cho khách hàng</p>
                        </div>
                        <button
                            onClick={() => onStatusChange('Bàn giao hoàn tất')}
                            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-bold rounded-lg shadow-md transition-all hover:scale-105 flex items-center gap-2"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                            Xác nhận Bàn giao hoàn tất
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProductProgressTracker;
