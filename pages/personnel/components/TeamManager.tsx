
import React, { useState, useMemo } from 'react';
import { useSettings, usePersonnel } from '../../../contexts/AppContext';
import { TeamConfig, TeamSalaryMode, TitleSalaryConfig } from '../../../types';
import { PencilIcon, TrashIcon, PlusIcon, ArrowUpIcon, ArrowDownIcon, CheckIcon, XMarkIcon, UserGroupIcon } from '@heroicons/react/24/outline';

interface TeamManagerProps {
    isOpen: boolean;
    onClose: () => void;
}

const TeamManager: React.FC<TeamManagerProps> = ({ isOpen, onClose }) => {
    const { teams, setTeams, renameTeam, deleteTeam, reorderTeams } = useSettings();
    const { staffList } = usePersonnel();

    // Edit states
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editName, setEditName] = useState('');
    const [editTitleConfigs, setEditTitleConfigs] = useState<Record<string, TitleSalaryConfig>>({});

    const SALARY_TITLES = ['Nhân viên', 'Freelancer', 'Học viên', 'Giám Đốc'];
    const ALL_MODES: TeamSalaryMode[] = ['fixed', 'product_ranked', 'product_flat', 'commission', 'allowance'];

    // New team states
    const [showAddForm, setShowAddForm] = useState(false);
    const [newTeamName, setNewTeamName] = useState('');
    const [newTeamModes, setNewTeamModes] = useState<TeamSalaryMode[]>(['product_flat']);

    // Delete confirmation
    const [confirmDelete, setConfirmDelete] = useState<{ team: TeamConfig; reassignTo: string } | null>(null);

    // Count staff per team
    const staffCountMap = useMemo(() => {
        const map: Record<string, number> = {};
        staffList.forEach(s => {
            if (s.team) {
                map[s.team] = (map[s.team] || 0) + 1;
            }
        });
        return map;
    }, [staffList]);

    if (!isOpen) return null;

    const handleStartEdit = (team: TeamConfig) => {
        setEditingId(team.id);
        setEditName(team.name);
        // Load titleConfigs, fallback to generating from team-level salaryModes
        const existing = team.titleConfigs || {};
        const configs: Record<string, TitleSalaryConfig> = {};
        SALARY_TITLES.forEach(title => {
            configs[title] = existing[title] || { salaryModes: [...(team.salaryModes || [])] };
        });
        setEditTitleConfigs(configs);
    };

    const handleConfirmEdit = () => {
        if (!editingId || !editName.trim()) return;
        const team = teams.find(t => t.id === editingId);
        if (!team) return;

        const trimmed = editName.trim();

        // Check for duplicate name (only if name changed)
        if (trimmed !== team.name) {
            if (teams.some(t => t.name === trimmed && t.id !== editingId)) {
                alert('Tên team đã tồn tại!');
                return;
            }
            renameTeam(team.name, trimmed);
        }

        // Compute overall salaryModes from title configs (union of all titles)
        const allModes = new Set<TeamSalaryMode>();
        Object.values(editTitleConfigs).forEach((tc: TitleSalaryConfig) => (tc.salaryModes || []).forEach(m => allModes.add(m)));

        // Always update salaryModes + titleConfigs
        setTeams(prev => prev.map(t => t.id === editingId ? {
            ...t,
            salaryModes: Array.from(allModes),
            titleConfigs: editTitleConfigs,
            hasBaseSalary: allModes.has('fixed'),
            hasRankedProduct: allModes.has('product_ranked'),
        } : t));
        setEditingId(null);
        setEditName('');
        setEditTitleConfigs({});
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        setEditName('');
        setEditTitleConfigs({});
    };

    const handleDeleteRequest = (team: TeamConfig) => {
        const otherTeams = teams.filter(t => t.id !== team.id);
        setConfirmDelete({
            team,
            reassignTo: otherTeams.length > 0 ? otherTeams[0].name : 'Sale'
        });
    };

    const handleConfirmDelete = () => {
        if (!confirmDelete) return;
        deleteTeam(confirmDelete.team.name, confirmDelete.reassignTo);
        setConfirmDelete(null);
    };

    const handleMoveUp = (index: number) => {
        if (index === 0) return;
        const newOrder = [...teams];
        [newOrder[index - 1], newOrder[index]] = [newOrder[index], newOrder[index - 1]];
        reorderTeams(newOrder);
    };

    const handleMoveDown = (index: number) => {
        if (index === teams.length - 1) return;
        const newOrder = [...teams];
        [newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]];
        reorderTeams(newOrder);
    };

    const handleAddTeam = () => {
        if (!newTeamName.trim()) return;
        const trimmed = newTeamName.trim();

        if (teams.some(t => t.name === trimmed)) {
            alert('Tên team đã tồn tại!');
            return;
        }

        const id = trimmed.toLowerCase().replace(/[^a-z0-9\u00C0-\u024F\u1E00-\u1EFF]/g, '-').replace(/-+/g, '-');
        const newTeam: TeamConfig = {
            id,
            name: trimmed,
            salaryModes: newTeamModes,
        };
        setTeams([...teams, newTeam]);
        setNewTeamName('');
        setNewTeamModes(['product_flat']);
        setShowAddForm(false);
    };

    const modeLabels: Record<string, string> = {
        'fixed': 'Lương cứng',
        'product_ranked': 'SP có bậc',
        'product_flat': 'SP k.bậc',
        'commission': 'Hoa hồng',
        'allowance': 'Phụ cấp',
        'product': 'Theo SP',
        'percent': 'Theo %',
        'time': 'Thời gian',
    };

    return (
        <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col border border-gray-200 dark:border-gray-700 overflow-hidden">

                {/* Header */}
                <div className="p-5 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between bg-gradient-to-r from-indigo-500/10 to-purple-500/10 dark:from-indigo-500/20 dark:to-purple-500/20 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-indigo-100 dark:bg-indigo-900/50 rounded-xl">
                            <UserGroupIcon className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-800 dark:text-white">Quản lý Team</h2>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Đổi tên, xóa, sắp xếp thứ tự hiển thị</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors">
                        <XMarkIcon className="h-5 w-5 text-gray-500" />
                    </button>
                </div>

                {/* Team List */}
                <div className="flex-grow overflow-y-auto p-4 space-y-2">
                    {teams.map((team, index) => (
                        <div
                            key={team.id}
                            className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all ${editingId === team.id
                                ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 dark:border-indigo-600 shadow-md'
                                : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800'
                                }`}
                        >
                            {/* Index & Order Arrows */}
                            <div className="flex flex-col items-center gap-0.5 shrink-0">
                                <button
                                    onClick={() => handleMoveUp(index)}
                                    disabled={index === 0}
                                    className="p-0.5 rounded text-gray-400 hover:text-indigo-600 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                    title="Di chuyển lên"
                                >
                                    <ArrowUpIcon className="h-3.5 w-3.5" />
                                </button>
                                <span className="text-[10px] font-bold text-gray-400 tabular-nums">{index + 1}</span>
                                <button
                                    onClick={() => handleMoveDown(index)}
                                    disabled={index === teams.length - 1}
                                    className="p-0.5 rounded text-gray-400 hover:text-indigo-600 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                    title="Di chuyển xuống"
                                >
                                    <ArrowDownIcon className="h-3.5 w-3.5" />
                                </button>
                            </div>

                            {/* Team Name & Edit UI */}
                            <div className="flex-1 min-w-0">
                                {editingId === team.id ? (
                                    <div className="space-y-2">
                                        <input
                                            type="text"
                                            value={editName}
                                            onChange={e => setEditName(e.target.value)}
                                            onKeyDown={e => {
                                                if (e.key === 'Enter') handleConfirmEdit();
                                                if (e.key === 'Escape') handleCancelEdit();
                                            }}
                                            className="w-full px-3 py-1.5 border border-indigo-300 rounded-lg text-sm font-semibold focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-white dark:bg-gray-800 dark:border-indigo-600 dark:text-white"
                                            autoFocus
                                        />
                                        <div className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Cấu hình lương theo chức danh</div>
                                        <div className="space-y-1">
                                            {SALARY_TITLES.map(title => {
                                                const tc = editTitleConfigs[title] || { salaryModes: [] };
                                                return (
                                                    <div key={title} className="flex items-center gap-2">
                                                        <span className="text-[10px] font-semibold text-gray-600 dark:text-gray-300 w-16 shrink-0 truncate" title={title}>{title}</span>
                                                        <div className="flex flex-wrap gap-1">
                                                            {ALL_MODES.map(mode => {
                                                                const isActive = tc.salaryModes.includes(mode);
                                                                return (
                                                                    <button
                                                                        key={mode}
                                                                        onClick={() => {
                                                                            setEditTitleConfigs(prev => {
                                                                                const current = prev[title] || { salaryModes: [] };
                                                                                const newModes = isActive
                                                                                    ? current.salaryModes.filter(m => m !== mode)
                                                                                    : [...current.salaryModes, mode];
                                                                                return {
                                                                                    ...prev,
                                                                                    [title]: {
                                                                                        ...current,
                                                                                        salaryModes: newModes,
                                                                                        hasBaseSalary: newModes.includes('fixed'),
                                                                                        hasRankedProduct: newModes.includes('product_ranked'),
                                                                                        hasAllowance: newModes.includes('allowance'),
                                                                                    }
                                                                                };
                                                                            });
                                                                        }}
                                                                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold border transition-all ${isActive
                                                                            ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border-indigo-400'
                                                                            : 'bg-gray-50 dark:bg-gray-700 text-gray-400 border-gray-200 dark:border-gray-600 opacity-50'
                                                                            }`}
                                                                    >
                                                                        {modeLabels[mode]}
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ) : (
                                    <div>
                                        <span className="text-sm font-bold text-gray-800 dark:text-white">{team.name}</span>
                                        {team.isSystem && (
                                            <span className="ml-2 text-[10px] px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 rounded-full font-semibold">Hệ thống</span>
                                        )}
                                    </div>
                                )}
                                {editingId !== team.id && (() => {
                                    // Always display per-title: use titleConfigs if available, else generate from salaryModes
                                    const configs = team.titleConfigs || SALARY_TITLES.reduce((acc, t) => ({
                                        ...acc, [t]: { salaryModes: team.salaryModes || [] }
                                    }), {} as Record<string, TitleSalaryConfig>);
                                    return (
                                        <div className="mt-0.5 space-y-px">
                                            {Object.entries(configs).map(([title, tc]) => (
                                                <div key={title} className="flex items-center gap-1 text-[9px] text-gray-400">
                                                    <span className="font-semibold text-gray-500 w-16 truncate">{title}</span>
                                                    <span>{((tc as TitleSalaryConfig).salaryModes || []).map(m => modeLabels[m] || m).join(', ') || '\u2014'}</span>
                                                </div>
                                            ))}
                                        </div>
                                    );
                                })()}
                            </div>

                            {/* Staff Count Badge */}
                            <div className="shrink-0 flex items-center gap-1 px-2 py-1 bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                                <span className="text-xs font-bold text-gray-600 dark:text-gray-300">{staffCountMap[team.name] || 0}</span>
                                <span className="text-[10px] text-gray-400">NV</span>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-1 shrink-0">
                                {editingId === team.id ? (
                                    <>
                                        <button
                                            onClick={handleConfirmEdit}
                                            className="p-1.5 rounded-lg bg-green-100 dark:bg-green-900/50 text-green-600 dark:text-green-400 hover:bg-green-200 transition-colors"
                                            title="Xác nhận"
                                        >
                                            <CheckIcon className="h-4 w-4" />
                                        </button>
                                        <button
                                            onClick={handleCancelEdit}
                                            className="p-1.5 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-500 hover:bg-gray-200 transition-colors"
                                            title="Hủy"
                                        >
                                            <XMarkIcon className="h-4 w-4" />
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button
                                            onClick={() => handleStartEdit(team)}
                                            className="p-1.5 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
                                            title="Đổi tên"
                                        >
                                            <PencilIcon className="h-4 w-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDeleteRequest(team)}
                                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors"
                                            title="Xóa team"
                                        >
                                            <TrashIcon className="h-4 w-4" />
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    ))}

                    {/* Add Team Form */}
                    {showAddForm ? (
                        <div className="border-2 border-dashed border-indigo-300 dark:border-indigo-600 rounded-xl p-4 bg-indigo-50/50 dark:bg-indigo-900/10 space-y-3 animate-fade-in">
                            <input
                                type="text"
                                value={newTeamName}
                                onChange={e => setNewTeamName(e.target.value)}
                                onKeyDown={e => { if (e.key === 'Enter') handleAddTeam(); }}
                                className="w-full px-3 py-2 border border-indigo-300 rounded-lg text-sm font-semibold focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-white dark:bg-gray-800 dark:border-indigo-600 dark:text-white"
                                placeholder="Tên team mới..."
                                autoFocus
                            />

                            <div>
                                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1 block">Cấu hình lương</label>
                                <div className="flex flex-wrap gap-2">
                                    {(['fixed', 'product_ranked', 'product_flat', 'commission'] as TeamSalaryMode[]).map(mode => (
                                        <button
                                            key={mode}
                                            onClick={() => {
                                                setNewTeamModes(prev =>
                                                    prev.includes(mode)
                                                        ? prev.filter(m => m !== mode)
                                                        : [...prev, mode]
                                                );
                                            }}
                                            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${newTeamModes.includes(mode)
                                                ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border-indigo-400'
                                                : 'bg-gray-100 dark:bg-gray-700 text-gray-500 border-gray-200 dark:border-gray-600'
                                                }`}
                                        >
                                            {modeLabels[mode]}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="flex gap-2">
                                <button
                                    onClick={handleAddTeam}
                                    disabled={!newTeamName.trim()}
                                    className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <PlusIcon className="h-4 w-4 inline mr-1" />Thêm
                                </button>
                                <button
                                    onClick={() => { setShowAddForm(false); setNewTeamName(''); }}
                                    className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-lg text-sm font-bold hover:bg-gray-300 transition-colors"
                                >
                                    Hủy
                                </button>
                            </div>
                        </div>
                    ) : (
                        <button
                            onClick={() => setShowAddForm(true)}
                            className="w-full py-3 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl text-sm font-bold text-gray-400 hover:text-indigo-600 hover:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all flex items-center justify-center gap-2"
                        >
                            <PlusIcon className="h-4 w-4" />Thêm team mới
                        </button>
                    )}
                </div>

                {/* Footer Info */}
                <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 shrink-0">
                    <p className="text-[11px] text-gray-400 text-center leading-relaxed">
                        ⚡ Đổi tên hoặc xóa team sẽ tự động cập nhật: nhân viên, cấu hình lương, sơ đồ tổ chức
                    </p>
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            {confirmDelete && (
                <div className="fixed inset-0 bg-black/50 z-[110] flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md p-6 border border-gray-200 dark:border-gray-700 space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-red-100 dark:bg-red-900/50 rounded-xl">
                                <TrashIcon className="h-6 w-6 text-red-600 dark:text-red-400" />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-gray-800 dark:text-white">Xóa team "{confirmDelete.team.name}"?</h3>
                                <p className="text-xs text-gray-500">Hành động này không thể hoàn tác</p>
                            </div>
                        </div>

                        {(staffCountMap[confirmDelete.team.name] || 0) > 0 && (
                            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3 space-y-2">
                                <p className="text-sm text-yellow-800 dark:text-yellow-200 font-semibold">
                                    ⚠️ Có {staffCountMap[confirmDelete.team.name]} nhân viên thuộc team này
                                </p>
                                <label className="text-xs text-yellow-700 dark:text-yellow-300 font-semibold block">Chuyển sang team:</label>
                                <select
                                    value={confirmDelete.reassignTo}
                                    onChange={e => setConfirmDelete({ ...confirmDelete, reassignTo: e.target.value })}
                                    className="w-full px-3 py-2 border border-yellow-300 rounded-lg text-sm font-semibold bg-white dark:bg-gray-800 dark:border-yellow-700 dark:text-white"
                                >
                                    {teams.filter(t => t.id !== confirmDelete.team.id).map(t => (
                                        <option key={t.id} value={t.name}>{t.name}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <p className="text-xs text-gray-400">
                            Cấu hình lương liên quan đến team này cũng sẽ bị xóa.
                        </p>

                        <div className="flex gap-3">
                            <button
                                onClick={handleConfirmDelete}
                                className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl text-sm font-bold hover:bg-red-700 transition-colors"
                            >
                                Xóa team
                            </button>
                            <button
                                onClick={() => setConfirmDelete(null)}
                                className="flex-1 px-4 py-2.5 bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-xl text-sm font-bold hover:bg-gray-300 transition-colors"
                            >
                                Hủy
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TeamManager;
