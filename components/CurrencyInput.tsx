
import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { numberToVietnameseText } from '../utils/textUtils';

interface CurrencyInputProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    disabled?: boolean;
    minimal?: boolean; // New prop to hide hint if needed or styling
    required?: boolean; // Added prop
}

const formatNumber = (value: string): string => {
    if (!value) return '';
    if (value === '-') return '-'; // Allow typing negative sign
    // Remove existing commas to parse
    const cleanValue = value.replace(/,/g, '');
    const numberValue = parseInt(cleanValue, 10);

    if (isNaN(numberValue)) return '';

    // Format with commas
    return numberValue.toLocaleString('en-US');
};

const CurrencyInput: React.FC<CurrencyInputProps> = ({ value, onChange, placeholder, className, disabled, minimal = false, required }) => {
    const [displayValue, setDisplayValue] = useState('');

    // Refs to manage cursor position
    const inputRef = useRef<HTMLInputElement>(null);
    const cursorRef = useRef<number | null>(null);

    // Sync display value when prop changes
    useEffect(() => {
        setDisplayValue(formatNumber(value));
    }, [value]);

    // Restore cursor position after render
    useLayoutEffect(() => {
        const input = inputRef.current;
        if (input && cursorRef.current !== null && document.activeElement === input) {
            const currentVal = input.value;
            let newCursorPos = 0;
            let nonFormatCharCount = 0;

            // Iterate through the new formatted string to find the position
            // matching the number of "meaningful" characters (digits/sign) we had before the cursor
            for (let i = 0; i < currentVal.length; i++) {
                if (currentVal[i] !== ',') {
                    nonFormatCharCount++;
                }
                newCursorPos++;
                if (nonFormatCharCount === cursorRef.current) {
                    break;
                }
            }

            // Set the cursor position
            input.setSelectionRange(newCursorPos, newCursorPos);
            cursorRef.current = null; // Reset
        }
    }, [displayValue]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const input = e.target;
        const inputValue = input.value;
        const selectionStart = input.selectionStart || 0;

        // 1. Calculate how many "meaningful" characters (digits or minus sign) are before the cursor
        // This count persists regardless of how many commas are added/removed
        const valueBeforeCursor = inputValue.substring(0, selectionStart);
        const nonFormatCharCountBefore = valueBeforeCursor.replace(/,/g, '').length;

        // 2. Get raw value for parent
        const rawValue = inputValue.replace(/,/g, '');

        // 3. Validate and Update
        if (/^-?\d*$/.test(rawValue)) {
            // Save the "meaningful" cursor position
            cursorRef.current = nonFormatCharCountBefore;

            // Trigger parent update
            onChange(rawValue);

            // Update local display value immediately for responsiveness
            setDisplayValue(formatNumber(rawValue));
        }
    };

    const numberValue = parseInt(value.replace(/,/g, ''), 10);

    // Hint logic
    let textHint = '';
    if (!isNaN(numberValue) && numberValue !== 0) {
        const absValue = Math.abs(numberValue);
        const fullText = numberToVietnameseText(absValue);
        const cleanText = fullText.replace(/ đồng( chẵn)?$/g, '');

        textHint = cleanText;
        if (numberValue < 0) {
            textHint = `(Âm) ${cleanText}`;
        }
    }

    const defaultClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary disabled:bg-gray-100 dark:disabled:bg-gray-700 disabled:text-gray-500";

    return (
        <div className="relative w-full group">
            <input
                ref={inputRef}
                type="text"
                value={displayValue}
                onChange={handleChange}
                placeholder={placeholder}
                className={className || defaultClass}
                inputMode="numeric"
                disabled={disabled}
                required={required}
                autoComplete="off"
            />
            {/* Fixed height container for hint to prevent layout jump, unless minimal mode */}
            {!minimal && (
                <div className="h-4 mt-0.5 w-full overflow-hidden">
                    {textHint && (
                        <p className={`text-[10px] text-right truncate italic leading-tight pr-1 ${numberValue < 0 ? 'text-red-500' : 'text-gray-400 dark:text-gray-500'}`}>
                            {textHint}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
};

export default CurrencyInput;
