
import React from 'react';
import { EditPencilYellowIcon } from './Icons';

export const DisplayField: React.FC<{label: string; value?: string | number | null; children?: React.ReactNode; onEdit?: () => void;}> = ({ label, value, children, onEdit }) => (
    <div className="grid grid-cols-3 gap-2 text-sm py-1.5">
        <strong className="text-app-secondary col-span-1">{label}:</strong>
        <div className="col-span-2 text-app-primary font-medium flex">
            {children ? (
                children
            ) : (value ? (
                <span>{value}</span>
            ) : (
                <div className="flex items-center gap-2">
                    {onEdit ? (
                        <>
                            <span className="text-red-500 italic text-xs">Chưa có thông tin</span>
                            <button onClick={onEdit} className="text-yellow-500 hover:text-yellow-600 transition-colors" title="Chỉnh sửa">
                                <EditPencilYellowIcon className="h-4 w-4" />
                            </button>
                        </>
                    ) : (
                        <span className="text-gray-400 italic text-xs">Chưa cập nhật</span>
                    )}
                </div>
            ))}
        </div>
    </div>
);
