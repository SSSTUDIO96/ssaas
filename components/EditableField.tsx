
import React, { useState, useEffect, useRef } from 'react';

type EditableFieldProps = {
  initialValue: string;
  onSave: (value: string) => void;
  label: string;
  type?: 'text' | 'email' | 'tel' | 'select' | 'password' | 'date';
  options?: readonly string[];
  placeholder?: string;
  containerClassName?: string;
  labelClassName?: string;
  disabled?: boolean; // New prop
};

const PencilIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
    </svg>
);


const EditableField: React.FC<EditableFieldProps> = ({ 
    initialValue, 
    onSave, 
    label, 
    type = 'text', 
    options, 
    placeholder,
    containerClassName = '',
    labelClassName = '',
    disabled = false
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const [value, setValue] = useState(initialValue);
    const inputRef = useRef<HTMLInputElement | HTMLSelectElement>(null);

    useEffect(() => {
        if (isEditing && !disabled) {
            inputRef.current?.focus();
            if (type !== 'select' && type !== 'date') {
               (inputRef.current as HTMLInputElement).select();
            }
        }
    }, [isEditing, type, disabled]);
    
    useEffect(() => {
        setValue(initialValue);
    }, [initialValue]);

    const handleSave = () => {
        if (value !== initialValue) {
            onSave(value);
        }
        setIsEditing(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleSave();
        }
        if (e.key === 'Escape') {
            setValue(initialValue);
            setIsEditing(false);
        }
    };

    const commonInputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";

    if (isEditing && !disabled) {
        if (type === 'select' && options) {
            return (
                <div className={containerClassName}>
                    {label && <label className={`block text-sm font-medium text-app-secondary mb-1 ${labelClassName}`}>{label}</label>}
                    <select
                        ref={inputRef as React.RefObject<HTMLSelectElement>}
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        onBlur={handleSave}
                        onKeyDown={handleKeyDown}
                        className={commonInputClass}
                    >
                        {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                </div>
            );
        }
        return (
             <div className={containerClassName}>
                {label && <label className={`block text-sm font-medium text-app-secondary mb-1 ${labelClassName}`}>{label}</label>}
                <input
                    ref={inputRef as React.RefObject<HTMLInputElement>}
                    type={type}
                    value={value}
                    placeholder={placeholder}
                    onChange={(e) => setValue(e.target.value)}
                    onBlur={handleSave}
                    onKeyDown={handleKeyDown}
                    className={commonInputClass}
                />
            </div>
        );
    }

    return (
        <div className={`group ${containerClassName}`}>
            {label && <label className={`block text-sm font-medium text-app-secondary mb-1 ${labelClassName}`}>{label}</label>}
            <div 
                className={`flex items-center justify-between p-2 rounded-md ${disabled ? 'cursor-default opacity-80' : 'cursor-pointer hover:bg-app-hover'}`}
                onClick={() => !disabled && setIsEditing(true)}
            >
                <p className="text-sm text-app-primary">
                    {type === 'password' && value ? '********' : value || <span className="text-gray-400 italic">{placeholder || 'Chưa có thông tin'}</span>}
                </p>
                {!disabled && <PencilIcon className="h-4 w-4 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />}
            </div>
        </div>
    );
};

export default EditableField;
