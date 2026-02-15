import React, { useMemo } from 'react';
import { usePersonnelContext } from '../../../contexts/PersonnelContext';
import { useSaas } from '../../../contexts/SaasContext';
import { Staff } from '../../../types';
import { saasUtils } from '../../../utils/saasUtils';

interface QuickLoginPanelProps {
    onLogin: (username: string, password: string) => void;
    isLoading: boolean;
}

const QuickLoginPanel: React.FC<QuickLoginPanelProps> = ({ onLogin, isLoading }) => {
    const { staffList } = usePersonnelContext();
    const { tenants, getTenantBySubdomain } = useSaas();
    const subdomain = saasUtils.getSubdomain();
    const isDemo = subdomain === 'demo';

    // ...

    // Demo Mode Specific Render
    if (isDemo) {
        const demoStaff = staffList.filter(s => [101, 102, 103, 104, 105].includes(s.id));
        return (
            <div className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-md rounded-2xl shadow-2xl p-6 flex-1 w-full md:max-w-md border border-white/20 animate-fade-in-right">
                <div className="mb-4 text-center">
                    <h3 className="text-xl font-bold text-blue-600 dark:text-blue-400">
                        DEMO MODE
                    </h3>
                    <p className="text-xs text-gray-500">Chọn vai trò để trải nghiệm</p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                    {demoStaff.map(staff => (
                        <button
                            key={staff.id}
                            onClick={() => onLogin(staff.account?.username || '', '123')}
                            disabled={isLoading}
                            className={`p-3 rounded-xl border flex items-center gap-4 transition-all hover:scale-[1.02] active:scale-95 text-left group
                                ${staff.id === 101 ? 'bg-purple-50 border-purple-200 hover:bg-purple-100' : ''}
                                ${staff.id === 102 ? 'bg-pink-50 border-pink-200 hover:bg-pink-100' : ''}
                                ${staff.id === 103 ? 'bg-blue-50 border-blue-200 hover:bg-blue-100' : ''}
                                ${staff.id === 104 ? 'bg-orange-50 border-orange-200 hover:bg-orange-100' : ''}
                                ${staff.id === 105 ? 'bg-green-50 border-green-200 hover:bg-green-100' : ''}
                            `}
                        >
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center shadow-sm text-lg font-bold
                                ${staff.id === 101 ? 'bg-purple-100 text-purple-600' : 'bg-white text-gray-600'}
                             `}>
                                <img
                                    src={staff.avatarUrl}
                                    alt={staff.name}
                                    className="w-full h-full rounded-full object-cover"
                                />
                            </div>
                            <div>
                                <p className={`font-bold ${staff.id === 101 ? 'text-purple-700' : 'text-gray-800 dark:text-gray-200'}`}>
                                    {staff.name}
                                </p>
                                <p className="text-xs text-gray-500">{staff.position || staff.title}</p>
                            </div>
                        </button>
                    ))}
                </div>
            </div>
        );
    }

    // Default Render Logic

    // Group staff by Role/Team
    const groupedStaff = useMemo(() => {
        const groups: Record<string, Staff[]> = {};

        // 1. Add Default Admin (if not in list)
        // Check if there is already an admin with id 999
        const hasAdmin = staffList.some(s => s.id === 999);

        if (!hasAdmin) {
            groups['Demo / Quản trị hệ thống'] = [{
                id: 999,
                name: 'Quản Trị Viên (Mặc định)',
                title: 'Giám Đốc',
                team: 'System',
                phone: '',
                email: '',
                avatarUrl: 'https://ui-avatars.com/api/?name=Admin&background=6366f1&color=fff',
                salary: { base: 0, allowance: 0 },
                startDate: new Date().toISOString(),
                account: { username: 'admin', password: '123', isActive: true, role: 'admin' }
            } as Staff];
        }

        staffList.forEach(staff => {
            if (!staff.account) return;

            let groupName = `Team ${staff.team}`;

            if (staff.id === 999) {
                groupName = 'Demo / Quản trị hệ thống';
            } else if (staff.title === 'Giám Đốc' || staff.title === 'Phó giám đốc') {
                groupName = 'Ban Giám Đốc';
            } else if (staff.title === 'Freelancer') {
                groupName = `Freelancer (${staff.team})`;
            }

            if (!groups[groupName]) {
                groups[groupName] = [];
            }
            groups[groupName].push(staff);
        });

        return groups;
    }, [staffList]);

    const groupOrder = [
        'Demo / Quản trị hệ thống',
        'Ban Giám Đốc',
        'Team Sale',
        'Team Lễ Tân',
        'Team Photo',
        'Team Makeup',
        'Freelancer (Photo)',
        'Freelancer (Makeup)'
    ];

    // Master Key Button
    const masterKey = {
        username: 'ADM',
        password: '123', // Or abc13579, but let's keep it simple or user provided
        name: 'Master Super Admin',
        role: 'Super Admin'
    };

    return (
        <div className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-md rounded-2xl shadow-2xl p-6 flex-1 w-full md:max-w-md border border-white/20 overflow-y-auto max-h-[80vh] animate-fade-in-right">
            <div className="mb-4 pb-4 border-b border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-bold text-red-600 dark:text-red-400 flex items-center gap-2">
                    ⚡ DEV MODE: Quick Login
                </h3>
                <p className="text-xs text-gray-500 mt-1">Đăng nhập nhanh để kiểm tra phân quyền</p>
            </div>

            <div className="space-y-6">
                {/* Special Master Key */}
                <div>
                    <h4 className="text-xs font-bold uppercase text-purple-600 mb-2">Super Access</h4>
                    <button
                        onClick={() => onLogin('ADM', 'abc13579')}
                        disabled={isLoading}
                        className="w-full flex items-center gap-3 p-3 rounded-lg border border-purple-200 bg-purple-50 hover:bg-purple-100 transition-all text-left group"
                    >
                        <div className="w-10 h-10 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold">
                            SA
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-purple-900">MASTER ADMIN</p>
                            <p className="text-xs text-purple-600 font-mono">User: ADM / Pass: abc...9</p>
                        </div>
                    </button>
                </div>

                {groupOrder.map(group => {
                    if (!groupedStaff[group] || groupedStaff[group].length === 0) return null;

                    return (
                        <div key={group}>
                            <h4 className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-2 border-b border-dashed border-gray-200 pb-1">
                                {group}
                            </h4>
                            <div className="grid grid-cols-1 gap-2">
                                {groupedStaff[group].map(staff => (
                                    <button
                                        key={staff.id}
                                        onClick={() => onLogin(staff.account?.username || '', '123')} // Default pass 123
                                        disabled={isLoading}
                                        className="flex items-center gap-3 p-2 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:border-blue-300 transition-all text-left group bg-white dark:bg-gray-800"
                                    >
                                        <img
                                            src={staff.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(staff.name)}`}
                                            alt={staff.name}
                                            className="w-8 h-8 rounded-full object-cover border border-gray-100"
                                        />
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 truncate group-hover:text-blue-600 transition-colors">
                                                {staff.name}
                                            </p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 font-mono flex items-center gap-1">
                                                <span>@ {staff.account?.username}</span>
                                                <span className="text-gray-300">|</span>
                                                <span className="text-gray-400">123</span>
                                            </p>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default QuickLoginPanel;
