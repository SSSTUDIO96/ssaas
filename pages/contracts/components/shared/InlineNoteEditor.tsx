
import React, { useState, useEffect, useRef } from 'react';

interface InlineNoteEditorProps {
    note?: string;
    onSave: (newNote: string) => void;
}

export const InlineNoteEditor: React.FC<InlineNoteEditorProps> = ({ note = '', onSave }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editText, setEditText] = useState(note);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        setEditText(note);
    }, [note]);
    
    useEffect(() => {
        if (isEditing) {
            textareaRef.current?.focus();
            textareaRef.current?.select();
        }
    }, [isEditing]);

    const handleSave = () => {
        onSave(editText);
        setIsEditing(false);
    };

    const handleCancel = () => {
        setEditText(note); // Revert changes
        setIsEditing(false);
    };

    if (isEditing) {
        return (
            <div className="text-xs">
                <textarea
                    ref={textareaRef}
                    value={editText}
                    onChange={e => setEditText(e.target.value)}
                    rows={3}
                    className="block w-full text-sm p-2 border rounded-md bg-app-card border-app mt-1"
                    placeholder="Nhập ghi chú..."
                />
                <div className="flex items-center justify-end gap-2 mt-2">
                    <button 
                        type="button" 
                        onClick={handleCancel}
                        className="px-3 py-1 text-xs font-semibold rounded-md bg-gray-200 dark:bg-gray-600 hover:bg-gray-300 dark:hover:bg-gray-500"
                    >
                        Hủy
                    </button>
                    <button 
                        type="button"
                        onClick={handleSave}
                        className="px-3 py-1 text-xs font-semibold rounded-md bg-[var(--color-accent-600)] text-white hover:bg-[var(--color-accent-700)]"
                    >
                        Lưu
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div 
            className="p-1 rounded-md hover:bg-app-hover cursor-pointer min-h-[24px]"
            onClick={() => setIsEditing(true)}
        >
            {note ? (
                <p className="text-xs italic whitespace-pre-wrap">
                    <strong className="font-semibold not-italic text-red-500 mr-1">Lưu ý:</strong>
                    {note}
                </p>
            ) : (
                <span className="text-xs text-blue-500 italic hover:underline">+ Thêm ghi chú</span>
            )}
        </div>
    );
};
