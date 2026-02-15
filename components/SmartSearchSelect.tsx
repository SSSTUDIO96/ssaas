
import React, { useState, useEffect, useMemo, useRef } from 'react';

interface Option {
    value: string;
    label: string;
}

interface SmartSearchSelectProps {
    options: Option[];
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
    className?: string;
    minSearchLength?: number; // Configurable threshold, default 5
    allowClear?: boolean; // Allow clearing the selection with an X button
}

const removeDiacritics = (str: string): string => {
    return str
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd').replace(/Đ/g, 'D')
        .toLowerCase();
};

const SmartSearchSelect: React.FC<SmartSearchSelectProps> = ({
    options,
    value,
    onChange,
    placeholder,
    disabled = false,
    className,
    minSearchLength = 5,
    allowClear = false
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const wrapperRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const selectedOption = useMemo(() => options.find(opt => opt.value === value), [options, value]);

    // Sync input text with selected value when not editing
    useEffect(() => {
        if (!isOpen) {
            setSearchTerm(selectedOption ? selectedOption.label : '');
        }
    }, [value, selectedOption, isOpen]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
                // Revert text to selected option label on close without selection
                setSearchTerm(selectedOption ? selectedOption.label : '');
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [wrapperRef, selectedOption]);

    const filteredOptions = useMemo(() => {
        if (!searchTerm) return options;
        const normalizedSearch = removeDiacritics(searchTerm);
        return options.filter(option =>
            removeDiacritics(option.label).includes(normalizedSearch)
        );
    }, [options, searchTerm]);

    const handleSelectOption = (optionValue: string) => {
        onChange(optionValue);
        setIsOpen(false);
        // Search term update handled by useEffect
    };

    const commonSelectClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary disabled:bg-gray-200 dark:disabled:bg-gray-800 disabled:cursor-not-allowed";

    // Use standard select ONLY for small lists (<= threshold) AND if not explicitly forced
    if (options.length <= minSearchLength) {
        return (
            <div className="relative">
                <select value={value} onChange={(e) => onChange(e.target.value)} className={`${className || commonSelectClass} ${allowClear && value ? 'pr-8' : ''}`} disabled={disabled}>
                    <option value="">{placeholder || '-- Chọn --'}</option>
                    {options.map(option => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                </select>
                {allowClear && value && !disabled && (
                    <button
                        type="button"
                        onClick={() => onChange('')}
                        className="absolute inset-y-0 right-6 flex items-center px-1 text-gray-400 hover:text-red-500 transition-colors"
                        title="Xóa lựa chọn"
                    >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                )}
            </div>
        );
    }

    // Use searchable input for long lists (> threshold)
    return (
        <div className="relative" ref={wrapperRef}>
            <div className="relative">
                <input
                    ref={inputRef}
                    type="text"
                    value={searchTerm}
                    onChange={(e) => {
                        setSearchTerm(e.target.value);
                        if (!isOpen) setIsOpen(true);
                    }}
                    onFocus={() => setIsOpen(true)}
                    placeholder={placeholder || '-- Nhập để tìm --'}
                    className={`${className || commonSelectClass} ${allowClear && value ? 'pr-14' : 'pr-8'}`}
                    autoComplete="off"
                    disabled={disabled}
                />
                <div className="absolute inset-y-0 right-0 flex items-center gap-1 pr-2">
                    {allowClear && value && !disabled && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onChange('');
                                setSearchTerm('');
                            }}
                            className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                            title="Xóa lựa chọn"
                        >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    )}
                    <div className="pointer-events-none">
                        <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                    </div>
                </div>
            </div>

            {isOpen && !disabled && (
                <div className="absolute z-50 w-full bg-app-card border border-app rounded-md shadow-lg mt-1 max-h-60 overflow-y-auto animate-fade-in">
                    <ul className="py-1">
                        {filteredOptions.length > 0 ? (
                            filteredOptions.map(option => (
                                <li
                                    key={option.value}
                                    className={`px-3 py-2 text-sm cursor-pointer transition-colors ${option.value === value
                                        ? 'bg-[var(--color-accent-100)] text-[var(--color-accent-700)] font-medium'
                                        : 'text-app-secondary hover:bg-app-hover'
                                        }`}
                                    onMouseDown={(e) => { // Use onMouseDown to prevent blur from firing first
                                        e.preventDefault();
                                        handleSelectOption(option.value);
                                    }}
                                >
                                    {option.label}
                                </li>
                            ))
                        ) : (
                            <li className="px-3 py-2 text-sm text-app-secondary italic text-center">
                                Không tìm thấy kết quả "{searchTerm}"
                            </li>
                        )}
                    </ul>
                </div>
            )}
        </div>
    );
};

export default SmartSearchSelect;
