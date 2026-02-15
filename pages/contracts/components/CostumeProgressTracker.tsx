
import React from 'react';
import { CostumeGroupStatus } from '../../../types';

type ReturnStatus = 'Chưa trả' | 'Đã trả' | 'Trả trễ' | 'Chờ trả bù' | undefined;

interface CostumeProgressTrackerProps {
    status: CostumeGroupStatus;
    returnStatus: ReturnStatus;
    onStatusChange: (newStatus: CostumeGroupStatus) => void;
}

interface StepProps {
    label: string;
    isActive: boolean;
    isCompleted: boolean;
    onClick: () => void;
    isClickable: boolean;
    isError?: boolean;
    isPartial?: boolean;
    isFinal?: boolean;
}

// Standard 4-step process
const allSteps: string[] = ['Chưa chuẩn bị', 'Đã chuẩn bị', 'Đã lấy', 'Đã trả'];

const StepNode: React.FC<StepProps> = ({ label, isActive, isCompleted, onClick, isClickable, isError, isPartial, isFinal }) => {
    let circleClass = 'w-5 h-5 rounded-full transition-all flex items-center justify-center';
    let textClass = 'text-[10px] leading-tight mt-1 font-medium transition-colors text-center';

    if (isActive) {
        if (isError) { // For general error states if needed
             circleClass += ' bg-red-500 ring-4 ring-red-200 dark:ring-red-900';
             textClass += ' text-red-600 dark:text-red-400';
        } else if (isPartial) { // For 'Đã lấy một phần'
             circleClass += ' bg-yellow-500 ring-4 ring-yellow-200 dark:ring-yellow-900';
             textClass += ' text-yellow-600 dark:text-yellow-400';
        } else if (isFinal) {
             // Gray/Silver for Final "Done" state
             circleClass += ' bg-gray-500 ring-4 ring-gray-200 dark:ring-gray-700';
             textClass += ' text-gray-600 dark:text-gray-400 font-bold';
        } else {
             circleClass += ' bg-blue-600 ring-4 ring-blue-200 dark:ring-blue-900';
             textClass += ' text-blue-600 dark:text-blue-400';
        }
    } else if (isCompleted) {
        circleClass += ' bg-blue-600';
        textClass += ' text-gray-700 dark:text-gray-300';
    } else {
        circleClass += ' bg-gray-300 dark:bg-gray-600';
        textClass += ' text-gray-500 dark:text-gray-400';
    }

    return (
        <div className={`flex flex-col items-center ${isClickable ? 'cursor-pointer group' : ''}`} onClick={isClickable ? onClick : undefined}>
            <div className={circleClass}>
                {isCompleted && !isActive && (
                    <svg className="w-5 h-5 text-white p-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
                )}
                {isActive && isCompleted && !isFinal && (
                    <svg className="w-5 h-5 text-white p-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
                )}
                 {isActive && !isCompleted && !isError && !isPartial && (
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                )}
                {isActive && isFinal && (
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                )}
            </div>
            <div style={{ maxWidth: '60px' }}>
                <span className={textClass}>{label}</span>
            </div>
        </div>
    );
};

const CostumeProgressTracker: React.FC<CostumeProgressTrackerProps> = ({ status, returnStatus, onStatusChange }) => {
    
    let activeIndex = 0;
    
    // Logic to map current status to the 4 steps
    if (returnStatus === 'Đã trả' || returnStatus === 'Trả trễ') {
        activeIndex = 3; // Index of 'Đã trả'
    } else if (status === 'Đã lấy' || status === 'Đã lấy một phần' || returnStatus === 'Chờ trả bù') {
        activeIndex = 2; // Index of 'Đã lấy'
    } else if (status === 'Đã chuẩn bị') {
        activeIndex = 1; // Index of 'Đã chuẩn bị'
    }

    const progressWidth = (activeIndex / (allSteps.length - 1)) * 100;

    return (
        <div className="relative flex items-start justify-between py-2 mt-6 pt-6 mb-2">
            {/* Background Line */}
            <div className={`absolute top-[33px] left-0 w-full h-0.5 bg-gray-300 dark:bg-gray-600`} />
            <div
                className={`absolute top-[33px] left-0 h-0.5 ${status === 'Đã lấy một phần' ? 'bg-yellow-500' : (activeIndex === 3 ? 'bg-gray-500' : 'bg-blue-600')} transition-all duration-300`}
                style={{ width: `${progressWidth}%` }}
            />
            
            {allSteps.map((stepLabel, index) => {
                const isActive = index === activeIndex;
                const isCompleted = index < activeIndex;

                let finalLabel = stepLabel;
                if (stepLabel === 'Đã lấy' && status === 'Đã lấy một phần') {
                    finalLabel = 'Lấy một phần';
                }
                if (stepLabel === 'Đã trả' && returnStatus === 'Trả trễ') {
                    finalLabel = 'Trả trễ';
                }
                
                const isClickable = false;

                return (
                    <div key={index} className="relative z-10">
                        <StepNode
                            label={finalLabel}
                            isActive={isActive}
                            isCompleted={isCompleted}
                            isError={isActive && returnStatus === 'Trả trễ'}
                            isPartial={isActive && status === 'Đã lấy một phần'}
                            isFinal={isActive && index === 3} // Mark last step as Final
                            isClickable={isClickable}
                            onClick={() => {}}
                        />
                    </div>
                );
            })}
        </div>
    );
};

export default CostumeProgressTracker;
