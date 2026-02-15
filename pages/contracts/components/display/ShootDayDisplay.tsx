
import React, { useMemo, useState } from 'react';
import { SelectedContractItem, ComboPackage, Staff, GalleryAlbum } from '../../../../types';
import { DisplayField } from '../shared/DisplayField';
import { initialInventoryItems } from '../../../../data/inventoryData';
import { makeupLayouts } from '../../../../data/makeupLayouts';
import { CheckBadgeIcon, ClockIcon, UserGroupIcon, SparklesIcon, EyeIcon, XMarkIcon, LightBulbIcon, ArrowsPointingOutIcon, PhotoIcon, CameraIcon, TshirtIcon, PencilIcon } from '../shared/Icons';
import { useAuth } from '../../../../contexts/AuthContext';
import { useContracts, usePersonnel } from '../../../../contexts/AppContext';

interface ShootDayDisplayProps {
    item: SelectedContractItem;
    onEditRequest: (fieldId: string) => void;
    onConfirmCompletion?: (team: 'Photo' | 'Makeup' | 'Reception' | 'Sale', staffId?: number) => void;
}

// --- COLOR PALETTE FOR MEMBERS ---
const MEMBER_COLORS = [
    { bg: 'bg-blue-50 dark:bg-blue-900/20', border: 'border-blue-200 dark:border-blue-800', header: 'text-blue-700 dark:text-blue-300', inputBg: 'bg-white' },
    { bg: 'bg-emerald-50 dark:bg-emerald-900/20', border: 'border-emerald-200 dark:border-emerald-800', header: 'text-emerald-700 dark:text-emerald-300', inputBg: 'bg-white' },
    { bg: 'bg-amber-50 dark:bg-amber-900/20', border: 'border-amber-200 dark:border-amber-800', header: 'text-amber-700 dark:text-amber-300', inputBg: 'bg-white' },
    { bg: 'bg-purple-50 dark:bg-purple-900/20', border: 'border-purple-200 dark:border-purple-800', header: 'text-purple-700 dark:text-purple-300', inputBg: 'bg-white' },
    { bg: 'bg-rose-50 dark:bg-rose-900/20', border: 'border-rose-200 dark:border-rose-800', header: 'text-rose-700 dark:text-rose-300', inputBg: 'bg-white' },
    { bg: 'bg-cyan-50 dark:bg-cyan-900/20', border: 'border-cyan-200 dark:border-cyan-800', header: 'text-cyan-700 dark:text-cyan-300', inputBg: 'bg-white' },
];

// Reuse Album Viewer from Edit Section for consistency (Mini Version)
const AlbumQuickViewModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    album: GalleryAlbum;
}> = ({ isOpen, onClose, album }) => {
    const [zoomedImage, setZoomedImage] = useState<string | null>(null);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/90 z-[200] flex justify-center items-center p-4 animate-fade-in" onClick={onClose}>
            {zoomedImage && (
                <div className="fixed inset-0 bg-black z-[210] flex items-center justify-center p-4" onClick={(e) => { e.stopPropagation(); setZoomedImage(null); }}>
                    <button className="absolute top-4 right-4 text-white p-2 rounded-full bg-white/20 hover:bg-white/40"><XMarkIcon className="h-6 w-6" /></button>
                    <img src={zoomedImage} alt="Zoom" className="max-w-full max-h-full object-contain" />
                </div>
            )}

            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden relative" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-start bg-gray-50 dark:bg-gray-800 shrink-0">
                    <div>
                        <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                            <LightBulbIcon className="h-5 w-5 text-yellow-500" />
                            {album.name}
                        </h3>
                        <div className="flex gap-2 mt-1">
                            <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-bold uppercase">{album.category}</span>
                            {album.style && <span className="text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded font-bold uppercase">{album.style === 'Khác' ? album.customStyle : album.style}</span>}
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors">
                        <XMarkIcon className="h-6 w-6 text-gray-500" />
                    </button>
                </div>

                <div className="flex-grow overflow-y-auto p-4 bg-gray-100 dark:bg-black/50">
                    {album.images.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400">
                            <PhotoIcon className="h-12 w-12 mb-2 opacity-20" />
                            <p>Chưa có hình ảnh nào trong album này.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                            {album.images.map((img, idx) => (
                                <div
                                    key={idx}
                                    className="group relative aspect-[2/3] bg-gray-200 rounded-lg overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-all hover:ring-2 hover:ring-blue-500"
                                    onClick={() => setZoomedImage(img)}
                                >
                                    <img src={img} alt={`Concept ${idx}`} className="w-full h-full object-cover" loading="lazy" />
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                                        <ArrowsPointingOutIcon className="h-6 w-6 text-white drop-shadow-lg" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const ShootDayDisplay: React.FC<ShootDayDisplayProps> = ({ item, onEditRequest, onConfirmCompletion }) => {
    // Hooks must be called first (before any derived state that depends on them)
    const { galleryAlbums } = useContracts();
    const { staffList } = usePersonnel();
    const { user, checkPermission } = useAuth();

    const { date, startTime, personnel, concepts, completionStatus, endTime: savedEndTime } = item.shootDayInfo!;
    const staffMap = new Map(staffList.map(s => [s.id, s.name]));
    const inventoryMap = useMemo(() => new Map(initialInventoryItems.map(i => [i.id, i])), []);
    const makeupLayoutMap = useMemo(() => new Map(makeupLayouts.map(m => [m.id, m.name])), []);
    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);

    const [previewAlbum, setPreviewAlbum] = useState<GalleryAlbum | null>(null);

    const calculatedEndTime = useMemo(() => {
        if (savedEndTime) return savedEndTime;

        const pkg = item.item as ComboPackage;
        const { duration } = pkg.shootInfo;

        if (!date || !startTime) return '--:--';

        try {
            const fullDateString = `${date}T${startTime}`;
            const startDateTimeObj = new Date(fullDateString);

            if (isNaN(startDateTimeObj.getTime())) return '--:--';

            const durationInMs = duration * 60 * 60 * 1000;
            const endDateTime = new Date(startDateTimeObj.getTime() + durationInMs);

            const endHours = String(endDateTime.getHours()).padStart(2, '0');
            const endMinutes = String(endDateTime.getMinutes()).padStart(2, '0');

            return `${endHours}:${endMinutes}`;
        } catch (e) {
            console.error("Error calculating shoot end time:", e);
            return '--:--';
        }
    }, [item.item, date, startTime, savedEndTime]);

    const members = useMemo(() => {
        const pkg = item.item as ComboPackage;
        const memberInfo = item.memberInfo || {};
        const singlePersonPackages = ['Sinh Nhật', 'Bầu', 'Concept'];
        if (singlePersonPackages.includes(pkg.category)) {
            return [{ id: 'main_character', name: 'Nhân vật chính' }];
        }
        switch (pkg.category) {
            case 'Cưới Studio':
            case 'Couple':
                return [
                    { id: 'groom', name: memberInfo.groomName || 'Chú rể' },
                    { id: 'bride', name: memberInfo.brideName || 'Cô dâu' },
                ];
            case 'Gia đình':
                if (!memberInfo.members) return [];
                const counts: Record<string, number> = {};
                return memberInfo.members.map((m: any, i: number) => {
                    const role = m.role === 'Khác' ? (m.customRole || 'Thành viên') : (m.role || 'Thành viên');
                    counts[role] = (counts[role] || 0) + 1;
                    const rolesWithSameName = memberInfo.members.filter((mem: any) => mem.role === m.role).length;
                    const name = rolesWithSameName > 1 ? `${role} ${counts[role]}` : role;
                    return { id: `member_${i}`, name };
                });
            case 'Baby':
                if (!memberInfo.babies) return [];
                return memberInfo.babies.map((_: any, i: number) => ({ id: `baby_${i}`, name: `Bé ${i + 1}` }));
            default:
                if (!memberInfo.members) return [];
                return memberInfo.members.map((m: any, i: number) => ({ id: `member_${i}`, name: m.role || `Thành viên ${i + 1}` }));
        }
    }, [item.memberInfo, item.item]);

    // --- TIME VALIDATION HELPER ---
    const checkTimeConstraint = (dateStr: string | undefined, endTimeStr: string | undefined): { allowed: boolean, message?: string } => {
        if (!dateStr) return { allowed: false, message: 'Chưa chốt ngày' };

        const now = new Date();
        const targetDate = new Date(dateStr);

        // Normalize to midnight for date comparison
        const todayZero = new Date(now); todayZero.setHours(0, 0, 0, 0);
        const targetZero = new Date(targetDate); targetZero.setHours(0, 0, 0, 0);

        // 1. Future Date
        if (targetZero > todayZero) {
            return { allowed: false, message: `Chưa đến ngày ${new Date(dateStr).toLocaleDateString('vi-VN')}` };
        }

        // 2. Today Check
        if (targetZero.getTime() === todayZero.getTime()) {
            // If no end time, assume allow or block? Block safer if exact time matters
            if (!endTimeStr) return { allowed: true };

            const [endH, endM] = endTimeStr.split(':').map(Number);
            const targetEndTime = new Date(now);
            targetEndTime.setHours(endH, endM, 0, 0);

            // Allow confirmation 30 mins before end time (buffer for wrap up)
            // e.g. End 11:30, allow from 11:00
            const allowedTime = new Date(targetEndTime.getTime() - 30 * 60000);

            if (now < allowedTime) {
                return {
                    allowed: false,
                    message: `Mở khóa lúc ${allowedTime.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`
                };
            }
        }

        return { allowed: true };
    };

    // --- RENDER COMPLETION BOX WITH MULTI-MAKEUP SUPPORT ---
    const renderPersonnelCompletion = () => {

        // 1. Collect all involved staff with details
        const involvedStaff: { team: 'Photo' | 'Makeup' | 'Lễ Tân', staffId: number, description: string, roles: string[] }[] = [];

        // Photo - Tính số concept
        if (personnel.Photo) {
            const totalConcepts = concepts.length || 0;
            const description = `Chụp chính (${totalConcepts} Concept)`;
            involvedStaff.push({ team: 'Photo', staffId: personnel.Photo, description, roles: [] });
        }

        // Reception
        if (personnel['Lễ Tân']) {
            involvedStaff.push({ team: 'Lễ Tân', staffId: personnel['Lễ Tân'], description: 'Hỗ trợ & Trang phục', roles: [] });
        }

        // Makeup - Logic: Scan all concepts to find unique staff AND roles
        // Key: staffId -> Value: { memberId -> count }
        const makeupWorkload: Record<number, Record<string, number>> = {};

        // Helper to count concepts per member per staff
        const addWorkload = (staffId: number, memberId: string) => {
            if (!makeupWorkload[staffId]) makeupWorkload[staffId] = {};
            makeupWorkload[staffId][memberId] = (makeupWorkload[staffId][memberId] || 0) + 1;
        };

        // Scan concepts
        concepts.forEach((concept) => {
            if (concept.makeupAssignments) {
                Object.entries(concept.makeupAssignments).forEach(([memberId, assign]: [string, any]) => {
                    if (assign.enabled && assign.staffId) {
                        addWorkload(Number(assign.staffId), memberId);
                    }
                });
            }
        });

        // Fallback for old data or direct assignment if no concept details
        if (personnel.Makeup && Object.keys(makeupWorkload).length === 0) {
            // Assume 1 concept for main char if no details
            involvedStaff.push({ team: 'Makeup', staffId: personnel.Makeup, description: 'Makeup chính', roles: [] });
        } else {
            // Process workload map
            Object.keys(makeupWorkload).forEach(staffIdStr => {
                const id = Number(staffIdStr);
                const memberWorkloads = makeupWorkload[id];

                const roleDescriptions: string[] = [];

                Object.entries(memberWorkloads).forEach(([memberId, count]) => {
                    const memberName = members.find(m => m.id === memberId)?.name || 'Khách';
                    roleDescriptions.push(`${memberName} (${count} Concept)`);
                });

                involvedStaff.push({
                    team: 'Makeup',
                    staffId: id,
                    description: roleDescriptions.join(', '),
                    roles: roleDescriptions
                });
            });
        }

        // Check Time Constraint for the whole Shoot
        const { allowed: isTimeAllowed, message: timeMsg } = checkTimeConstraint(date, calculatedEndTime);

        // 2. Render List
        return (
            <div className="mt-4 p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm" data-focus-id="shootDayInfo.completionStatus">
                <h6 className="font-bold text-gray-700 dark:text-gray-300 text-xs uppercase mb-3 flex items-center gap-2">
                    <CheckBadgeIcon className="h-4 w-4 text-green-600" /> XÁC NHẬN HOÀN THÀNH (TÍNH LƯƠNG)
                </h6>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {involvedStaff.map((p, idx) => {
                        const staff = staffList.find(s => s.id === p.staffId);
                        if (!staff) return null;

                        const isAssigned = user?.id === p.staffId;
                        const canConfirm = isDirector || isAssigned;

                        const teamKeyForStatus = p.team === 'Lễ Tân' ? 'Reception' : p.team;
                        const statusKey = `${teamKeyForStatus.toLowerCase()}_${p.staffId}`; // This will now correctly be 'reception_...'
                        // Also check legacy/global status for backward compatibility
                        const isDone = completionStatus?.detailStatus?.[statusKey] || (completionStatus?.[teamKeyForStatus] && !completionStatus.detailStatus && p.team !== 'Makeup');

                        // Get completion info
                        const completedTime = completionStatus?.completedAt?.[teamKeyForStatus];
                        const completedBy = completionStatus?.completedBy?.[teamKeyForStatus];

                        // Apply Restriction
                        // Director can always override
                        const isDisabled = !canConfirm || (!isDone && !isTimeAllowed && !isDirector);

                        return (
                            <div key={`${p.team}-${p.staffId}-${idx}`} className={`p-3 rounded border flex flex-col justify-between ${isDone ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'}`}>
                                <div className="w-full">
                                    <div className="flex items-center gap-2 mb-1">
                                        <p className="text-xs text-gray-500 uppercase font-bold">{p.team}</p>
                                        <p className="text-sm font-bold text-app-primary">{staff.name}</p>
                                    </div>
                                    <div className="text-[11px] bg-gray-100 dark:bg-gray-700 px-2 py-1.5 rounded text-gray-700 dark:text-gray-300 font-medium whitespace-normal text-left leading-relaxed">
                                        {p.description}
                                    </div>
                                </div>
                                <div className="mt-3 flex justify-end w-full">
                                    {isDone ? (
                                        <div className="text-right w-full">
                                            <span className="text-xs font-bold text-green-600 bg-white px-2 py-1 rounded border border-green-200 shadow-sm flex items-center gap-1 justify-end w-fit ml-auto">
                                                <CheckBadgeIcon className="h-3 w-3" /> Xong
                                            </span>
                                            {completedTime && (
                                                <div className="mt-2 flex flex-col items-end">
                                                    <span className="text-[10px] font-bold text-gray-600 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded">
                                                        {new Date(completedTime).toLocaleString('vi-VN', {
                                                            hour: '2-digit',
                                                            minute: '2-digit',
                                                            day: '2-digit',
                                                            month: '2-digit',
                                                            year: 'numeric'
                                                        })}
                                                    </span>
                                                    {completedBy && (
                                                        <span className="text-[10px] text-gray-500 mt-1">
                                                            bởi: <span className="font-bold text-blue-600">{completedBy}</span>
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-end gap-1">
                                            <button
                                                onClick={() => onConfirmCompletion && onConfirmCompletion(p.team === 'Lễ Tân' ? 'Reception' : p.team, p.staffId)}
                                                disabled={isDisabled}
                                                className={`text-xs px-3 py-1.5 rounded shadow-sm font-bold transition-all ml-auto ${isDisabled
                                                        ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                                        : 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95'
                                                    }`}
                                            >
                                                Xác nhận
                                            </button>
                                            {!isTimeAllowed && !isDirector && (
                                                <span className="text-[9px] text-red-500 flex items-center gap-1">
                                                    <ClockIcon className="h-3 w-3" /> {timeMsg}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-4 text-sm text-app-secondary">
            {previewAlbum && (
                <AlbumQuickViewModal isOpen={!!previewAlbum} onClose={() => setPreviewAlbum(null)} album={previewAlbum} />
            )}

            {/* General Info */}
            <div className="p-3 bg-app-bg/50 rounded-md border border-app">
                <h6 className="font-semibold text-app-primary mb-2">Thông tin chung</h6>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-2">
                    <DisplayField label="Ngày" value={date ? new Date(date).toLocaleDateString('vi-VN') : null} onEdit={() => onEditRequest(`shootDayInfo.date`)} />
                    <DisplayField label="Bắt đầu" value={startTime} onEdit={() => onEditRequest(`shootDayInfo.startTime`)} />
                    <DisplayField label="Kết thúc" value={calculatedEndTime} />
                </div>
                <div className="mt-2 pt-2 border-t border-app space-y-2">
                    <strong className="block">Phụ trách chính: </strong>
                    {Object.entries(personnel).map(([team, staffId]) => {
                        // EXCLUDE MAKEUP FROM GENERAL DISPLAY AS REQUESTED
                        if (team === 'Makeup') return null;

                        return (
                            <DisplayField key={team} label={team} value={staffMap.get(staffId as number)} onEdit={() => onEditRequest(`shootDayInfo.personnel.${team}`)} />
                        );
                    })}
                </div>
            </div>

            {/* Concepts Details */}
            <div className="space-y-3">
                {concepts.map((concept, index) => {
                    const foundAlbum = galleryAlbums.find(a => a.id === concept.conceptId);
                    const conceptName = concept.conceptId === 'custom'
                        ? `Theo yêu cầu: ${concept.customConceptDescription || 'Chưa mô tả'}`
                        : (foundAlbum ? foundAlbum.name : (concept.conceptId || 'Chưa chọn'));

                    return (
                        <div key={index} className="p-3 bg-app-bg/50 rounded-md border border-app">
                            <h6 className="font-semibold text-app-primary flex items-center justify-between">
                                <span className="flex items-center gap-2">
                                    Concept {index + 1}: {conceptName}
                                    {concept.conceptId !== 'custom' && foundAlbum && <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 rounded">{foundAlbum.style || 'Studio'}</span>}
                                </span>
                                {foundAlbum && (
                                    <button
                                        type="button"
                                        onClick={() => setPreviewAlbum(foundAlbum)}
                                        className="text-[var(--color-accent-600)] hover:text-[var(--color-accent-800)] flex items-center gap-1 cursor-pointer transition-colors ml-2 bg-white px-2 py-0.5 rounded border border-blue-100"
                                        title="Xem ảnh Album"
                                    >
                                        <EyeIcon className="h-3 w-3" />
                                        <span className="text-[10px] font-bold uppercase">Xem ảnh</span>
                                    </button>
                                )}
                            </h6>
                            <div className="mt-2 pt-2 border-t border-app space-y-3">
                                {members.map((member, memberIdx) => {
                                    const costumeSelection = concept.costumes?.[member.id];
                                    const makeupAssignment = concept.makeupAssignments?.[member.id];

                                    // Resolve Staff Name for Makeup
                                    const makeupStaffName = makeupAssignment?.staffId ? staffMap.get(makeupAssignment.staffId) : 'Chưa chỉ định';

                                    // Apply Color Palette
                                    const color = MEMBER_COLORS[memberIdx % MEMBER_COLORS.length];

                                    return (
                                        <div key={member.id} className={`p-3 rounded-md border shadow-sm ${color.bg} ${color.border}`}>
                                            <p className={`font-bold text-sm mb-2 ${color.header} flex items-center gap-2`}>
                                                <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center text-xs border border-current">{memberIdx + 1}</span>
                                                {member.name}
                                            </p>

                                            <div className="pl-1 text-xs space-y-1">
                                                {costumeSelection?.type === 'studio' && costumeSelection.items.length > 0 ? (
                                                    <div className="flex gap-2 items-start">
                                                        <TshirtIcon className="h-3 w-3 text-purple-500 mt-0.5" />
                                                        <ul className="list-disc list-inside">
                                                            {costumeSelection.items.map(costumeItem => {
                                                                const masterItem = inventoryMap.get(costumeItem.inventoryItemId);
                                                                if (!masterItem) return null;
                                                                return (
                                                                    <li key={costumeItem.variantId}>
                                                                        {costumeItem.quantity} x {masterItem.name} (Mã: {masterItem.id}, Size: {costumeItem.size || 'N/A'})
                                                                    </li>
                                                                );
                                                            })}
                                                        </ul>
                                                    </div>
                                                ) : <DisplayField label="Trang phục" value={costumeSelection?.type === 'self' ? 'Tự chuẩn bị' : null} onEdit={() => onEditRequest(`shootDayInfo.concepts.${index}.costumes.${member.id}.button`)} />}

                                                {makeupAssignment?.enabled ? (
                                                    <div className="flex items-center gap-2">
                                                        <SparklesIcon className="h-3 w-3 text-rose-500" />
                                                        <span>
                                                            Makeup: <strong>{makeupLayoutMap.get(makeupAssignment.layoutId || '') || 'Theo ý khách'}</strong>
                                                            <span className="text-gray-500 mx-1">|</span>
                                                            bởi <span className="font-semibold text-rose-600">{makeupStaffName}</span>
                                                        </span>
                                                        <button onClick={() => onEditRequest(`shootDayInfo.concepts.${index}.makeupAssignments.${member.id}.layoutId`)} className="ml-1 text-gray-400 hover:text-blue-600"><PencilIcon className="h-3 w-3" /></button>
                                                    </div>
                                                ) : <DisplayField label="Makeup" value={null} onEdit={() => onEditRequest(`shootDayInfo.concepts.${index}.makeupAssignments.${member.id}.enabled`)} />}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Completion Buttons */}
            {renderPersonnelCompletion()}
        </div>
    );
};

export default ShootDayDisplay;
