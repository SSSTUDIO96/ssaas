
import React, { useMemo } from 'react';
import { Staff, ComboCategory } from '../../../../types';
import SmartSearchSelect from '../../../../components/SmartSearchSelect';
import { useContracts , usePersonnel } from '../../../../contexts/AppContext';
import StaffConflictAlert from '../../../../components/StaffConflictAlert';

interface Member {
    id: string;
    name: string;
}

interface MakeupAssignments {
    [memberId: string]: {
        enabled: boolean;
        staffId?: number;
        layoutId?: string;
    }
}

interface MakeupAssignmentSectionProps {
    pkgCategory: ComboCategory;
    members: Member[];
    memberInfo: Record<string, any>;
    assignments: MakeupAssignments;
    onAssignmentsChange: (newAssignments: MakeupAssignments) => void;
    date?: string; // New prop for conflict check
}

const isFemaleMember = (member: Member, pkgCategory: ComboCategory, memberInfo: Record<string, any>): boolean => {
    switch (pkgCategory) {
        case 'Cưới Studio':
        case 'Couple':
            return member.id === 'bride';
        case 'Gia đình':
            const memberIndex = parseInt(member.id.split('_')[1], 10);
            const role = memberInfo.members?.[memberIndex]?.role;
            return ['Bà', 'Mẹ', 'Con gái'].includes(role);
        case 'Baby':
            const babyIndex = parseInt(member.id.split('_')[1], 10);
            const gender = memberInfo.babies?.[babyIndex]?.gender;
            return gender === 'Bé gái';
        case 'Bầu':
            return true; // Assume main character is female
        default:
            return false; // For other categories, this component isn't shown or doesn't auto-filter
    }
}


const MakeupAssignmentSection: React.FC<MakeupAssignmentSectionProps> = ({ pkgCategory, members, memberInfo, assignments, onAssignmentsChange, date }) => {
    const { galleryAlbums } = useContracts();
    const { staffList } = usePersonnel();
    const makeupArtists = staffList.filter(s => s.team === 'Makeup' || (s.secondaryTeams || []).includes('Makeup'));

    // Filter Gallery Albums for Makeup Layouts
    // Logic: Get albums marked as 'Layout Makeup' or filter by category if needed
    const layoutOptions = useMemo(() => {
        const layouts = galleryAlbums.filter(a => a.customStyle === 'Layout Makeup');

        const dynamicOptions = layouts.map(l => ({
            value: l.id,
            label: l.conceptCode ? `${l.name} - ${l.conceptCode}` : l.name
        }));

        return [
            { value: 'customer_choice', label: 'Theo ý khách hàng' },
            ...dynamicOptions
        ];
    }, [galleryAlbums]);

    const femaleMembers = useMemo(() => {
        return members.filter(m => isFemaleMember(m, pkgCategory, memberInfo))
    }, [members, pkgCategory, memberInfo]);


    const handleToggle = (memberId: string) => {
        const current = assignments[memberId];
        const newAssignments = {
            ...assignments,
            [memberId]: {
                ...current,
                enabled: !current.enabled,
                // Clear staffId and layoutId when disabling
                staffId: !current.enabled ? current.staffId : undefined,
                layoutId: !current.enabled ? current.layoutId : undefined,
            }
        };
        onAssignmentsChange(newAssignments);
    };

    const handleStaffChange = (memberId: string, staffId: string) => {
        const newAssignments = {
            ...assignments,
            [memberId]: {
                ...assignments[memberId],
                staffId: staffId ? Number(staffId) : undefined,
            }
        };
        onAssignmentsChange(newAssignments);
    };

    const handleLayoutChange = (memberId: string, layoutId: string) => {
        const newAssignments = {
            ...assignments,
            [memberId]: {
                ...assignments[memberId],
                layoutId: layoutId || undefined,
            }
        };
        onAssignmentsChange(newAssignments);
    };

    if (femaleMembers.length === 0) {
        return null;
    }

    return (
        <div className="pt-4 mt-4 border-t border-app">
            <h6 className="text-sm font-semibold text-gray-600 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700 pb-2 mb-4">Thông tin Makeup (cho thành viên nữ)</h6>
            <div className="space-y-3">
                {femaleMembers.map(member => (
                    <div key={member.id} className="grid grid-cols-12 gap-x-4 items-start">
                        <div className="col-span-12 md:col-span-3 flex items-center h-full">
                            <label className="flex items-center space-x-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={assignments[member.id]?.enabled || false}
                                    onChange={() => handleToggle(member.id)}
                                    className="h-4 w-4 rounded border-gray-300 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]"
                                />
                                <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{member.name}</span>
                            </label>
                        </div>
                        {assignments[member.id]?.enabled && (
                            <div className="col-span-12 md:col-span-9 grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div >
                                    <label className="text-xs font-medium text-gray-500">Nhân viên Makeup</label>
                                    <SmartSearchSelect
                                        value={String(assignments[member.id]?.staffId || '')}
                                        onChange={(staffId) => handleStaffChange(member.id, staffId)}
                                        options={makeupArtists.map(staff => ({
                                            value: String(staff.id),
                                            label: staff.name
                                        }))}
                                        placeholder="-- Chọn NV Makeup --"
                                    />
                                    {assignments[member.id]?.staffId && (
                                        <StaffConflictAlert
                                            staffId={assignments[member.id].staffId}
                                            date={date}
                                        />
                                    )}
                                </div>
                                <div >
                                    <label className="text-xs font-medium text-gray-500">Layout Makeup</label>
                                    <SmartSearchSelect
                                        value={String(assignments[member.id]?.layoutId || '')}
                                        onChange={(layoutId) => handleLayoutChange(member.id, layoutId)}
                                        options={layoutOptions}
                                        placeholder="Nhập tên hoặc mã..."
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default MakeupAssignmentSection;
