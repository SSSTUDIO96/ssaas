import React from 'react';
import { ExclamationTriangleIcon } from './shared/Icons';

interface WarningAlertProps {
    message: string;
    type: 'warning' | 'danger';
}

const WarningAlert: React.FC<WarningAlertProps> = ({ message, type }) => {
    const baseClasses = 'flex items-center p-3 text-sm rounded-lg border';
    const typeClasses = {
        warning: 'bg-yellow-50 text-yellow-800 border-yellow-300 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-700',
        danger: 'bg-red-50 text-red-800 border-red-300 dark:bg-red-900/20 dark:text-red-300 dark:border-red-700',
    };
    const iconClasses = {
        warning: 'text-yellow-500',
        danger: 'text-red-500',
    };

    return (
        <div className={`${baseClasses} ${typeClasses[type]}`}>
            <ExclamationTriangleIcon className={`h-5 w-5 mr-3 flex-shrink-0 ${iconClasses[type]}`} />
            <div>{message}</div>
        </div>
    );
};

export default WarningAlert;
