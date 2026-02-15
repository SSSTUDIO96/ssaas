import React, { useState } from 'react';
import { StaffRankConfig } from '../../../types';
import { XMarkIcon, PlusIcon, TrashIcon, ArrowsUpDownIcon } from '@heroicons/react/24/outline';

interface RankManagerModalProps {
    ranks: StaffRankConfig[];
    onChange: (newRanks: StaffRankConfig[]) => void;
    onClose: () => void;
}

const RankManagerModal: React.FC<RankManagerModalProps> = ({ ranks, onChange, onClose }) => {
    const [localRanks, setLocalRanks] = useState<StaffRankConfig[]>([...ranks]);
    const [newRankName, setNewRankName] = useState('');

    const handleAddRank = () => {
        if (!newRankName.trim()) return;
        const newRank: StaffRankConfig = {
            id: `rank-${Date.now()}`,
            name: newRankName.trim(),
            order: localRanks.length + 1,
            color: '#3B82F6' // Default blue
        };
        const updated = [...localRanks, newRank];
        setLocalRanks(updated);
        setNewRankName('');
    };

    const handleDeleteRank = (id: string) => {
        if (!confirm('Bạn có chắc chắn muốn xóa cấp bậc này? Dữ liệu lương liên quan có thể bị ảnh hưởng.')) return;
        const updated = localRanks.filter(r => r.id !== id);
        // Reorder
        const reordered = updated.map((r, idx) => ({ ...r, order: idx + 1 }));
        setLocalRanks(reordered);
    };

    const handleMove = (index: number, direction: 'up' | 'down') => {
        if (direction === 'up' && index === 0) return;
        if (direction === 'down' && index === localRanks.length - 1) return;

        const updated = [...localRanks];
        const swapIndex = direction === 'up' ? index - 1 : index + 1;
        [updated[index], updated[swapIndex]] = [updated[swapIndex], updated[index]];

        // Update order field
        const reordered = updated.map((r, idx) => ({ ...r, order: idx + 1 }));
        setLocalRanks(reordered);
    };

    const handleSave = () => {
        onChange(localRanks);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-lg overflow-hidden animate-fadeIn">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-700">
                    <h3 className="font-bold text-gray-800 dark:text-white">Quản lý Cấp bậc (Rank)</h3>
                    <button onClick={onClose} className="p-1 hover:bg-gray-200 rounded-full">
                        <XMarkIcon className="w-5 h-5 text-gray-500" />
                    </button>
                </div>

                <div className="p-4 max-h-[60vh] overflow-y-auto">
                    <div className="space-y-2">
                        {localRanks.map((rank, index) => (
                            <div key={rank.id} className="flex items-center gap-3 p-3 border rounded-lg bg-white dark:bg-gray-800 hover:shadow-sm transition-all">
                                <div className="flex flex-col gap-1">
                                    <button
                                        disabled={index === 0}
                                        onClick={() => handleMove(index, 'up')}
                                        className="text-gray-400 hover:text-indigo-600 disabled:opacity-30"
                                    >
                                        <ArrowsUpDownIcon className="w-4 h-4" />
                                    </button>
                                </div>
                                <div className="w-8 h-8 rounded-full shadow-sm border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                                    <input
                                        type="color"
                                        value={rank.color || '#3B82F6'}
                                        onChange={(e) => {
                                            const updated = [...localRanks];
                                            updated[index] = { ...updated[index], color: e.target.value };
                                            setLocalRanks(updated);
                                        }}
                                        className="w-10 h-10 p-0 border-0 cursor-pointer opacity-0 absolute"
                                    />
                                    <div className="w-full h-full" style={{ backgroundColor: rank.color || '#3B82F6' }} />
                                </div>

                                <input
                                    type="text"
                                    value={rank.name}
                                    onChange={(e) => {
                                        const updated = [...localRanks];
                                        updated[index] = { ...updated[index], name: e.target.value };
                                        setLocalRanks(updated);
                                    }}
                                    className="flex-1 font-bold text-sm px-2 py-1 border rounded focus:ring-2 focus:ring-indigo-500 outline-none"
                                />

                                <button
                                    onClick={() => handleDeleteRank(rank.id)}
                                    className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                >
                                    <TrashIcon className="w-4 h-4" />
                                </button>
                            </div>
                        ))}

                        {localRanks.length === 0 && (
                            <p className="text-center text-gray-400 italic py-4">Chưa có cấp bậc nào. Hãy tạo cấp bậc mới.</p>
                        )}
                    </div>
                </div>

                <div className="p-4 border-t border-gray-200 bg-gray-50 flex items-center gap-2">
                    <input
                        type="text"
                        value={newRankName}
                        onChange={e => setNewRankName(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleAddRank()}
                        placeholder="Tên cấp bậc mới (VD: Senior)..."
                        className="flex-1 px-3 py-2 border rounded-lg text-sm shadow-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                    <button
                        onClick={handleAddRank}
                        disabled={!newRankName.trim()}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-bold text-sm hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                    >
                        <PlusIcon className="w-4 h-4" /> Thêm
                    </button>
                </div>

                <div className="p-4 border-t border-gray-200 flex justify-end gap-3">
                    <button onClick={onClose} className="px-4 py-2 text-gray-600 font-bold text-sm hover:bg-gray-100 rounded-lg">Hủy</button>
                    <button onClick={handleSave} className="px-6 py-2 bg-green-600 text-white font-bold text-sm hover:bg-green-700 rounded-lg shadow-lg">Lưu cấu hình</button>
                </div>
            </div>
        </div>
    );
};

export default RankManagerModal;
