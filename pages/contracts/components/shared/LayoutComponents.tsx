
import React, { useState } from 'react';
import { ChevronDownIcon } from './Icons';

export const EditableSection: React.FC<{
    children: React.ReactNode;
}> = ({ children }) => {
    return (
        <div className="bg-app-card p-4 rounded-lg border border-app">
            {children}
        </div>
    );
};

export const CollapsibleSection: React.FC<{
    title: string;
    children: React.ReactNode;
    defaultOpen?: boolean;
    isOpen?: boolean;
    onToggle?: () => void;
    className?: string;
}> = ({ title, children, defaultOpen = true, isOpen: controlledIsOpen, onToggle, className }) => {
    const [internalIsOpen, setInternalIsOpen] = useState(defaultOpen);
    const isControlled = controlledIsOpen !== undefined;
    const isOpen = isControlled ? controlledIsOpen : internalIsOpen;

    // Sync with defaultOpen changes (e.g. from deep link focus)
    React.useEffect(() => {
        if (defaultOpen !== undefined) {
            setInternalIsOpen(defaultOpen);
        }
    }, [defaultOpen]);

    const handleToggle = () => {
        if (isControlled && onToggle) {
            onToggle();
        } else {
            setInternalIsOpen(prev => !prev);
        }
    };

    // Removed 'overflow-hidden' to prevent cutting off content/dropdowns and fix scrolling issues
    return (
        <div className={`${className || 'bg-app-card'} rounded-lg border border-app`}>
            <button type="button" onClick={handleToggle} className="w-full flex justify-between items-center p-3 bg-black/5 dark:bg-black/10 text-left font-semibold text-app-primary hover:bg-black/10 dark:hover:bg-black/20 rounded-t-lg">
                <span>{title}</span>
                <ChevronDownIcon className={`h-5 w-5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && <div className="p-4 border-t border-app">{children}</div>}
        </div>
    );
};
