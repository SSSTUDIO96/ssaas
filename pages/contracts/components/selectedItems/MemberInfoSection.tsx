
import React, { useMemo, useEffect, useState } from 'react';
import { ComboCategory, CustomerInfo } from '../../../../types';
import AddressInputWithMap from '../shared/AddressInputWithMap';

// --- ICONS & SHARED COMPONENTS ---

const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => ( <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.036-2.134H8.716C7.58 2.25 6.67 3.204 6.67 4.384v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>);

const InputField: React.FC<{ label: string; type?: string; value: string | number; onChange: (val: string) => void; placeholder?: string; error?: string; className?: string }> = ({ label, type = 'text', value, onChange, placeholder, error, className }) => (
    <div>
        <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">{label}</label>
        <input 
            type={type}
            value={value || ''} // Ensure controlled component
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={`block w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-gray-900 dark:text-gray-100 ${className || 'bg-white'}`}
        />
        {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
);

const SelectField: React.FC<{ label: string; value: string; onChange: (val: string) => void; children: React.ReactNode; className?: string }> = ({ label, value, onChange, children, className }) => (
     <div>
        <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">{label}</label>
        <select 
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            className={`block w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-gray-900 dark:text-gray-100 ${className || 'bg-white'}`}
        >
            {children}
        </select>
    </div>
);

// --- COLOR PALETTE FOR MEMBERS ---
const MEMBER_COLORS = [
    { bg: 'bg-blue-50 dark:bg-blue-900/20', border: 'border-blue-200 dark:border-blue-800', header: 'text-blue-700 dark:text-blue-300', inputBg: 'bg-white' },
    { bg: 'bg-emerald-50 dark:bg-emerald-900/20', border: 'border-emerald-200 dark:border-emerald-800', header: 'text-emerald-700 dark:text-emerald-300', inputBg: 'bg-white' },
    { bg: 'bg-amber-50 dark:bg-amber-900/20', border: 'border-amber-200 dark:border-amber-800', header: 'text-amber-700 dark:text-amber-300', inputBg: 'bg-white' },
    { bg: 'bg-purple-50 dark:bg-purple-900/20', border: 'border-purple-200 dark:border-purple-800', header: 'text-purple-700 dark:text-purple-300', inputBg: 'bg-white' },
    { bg: 'bg-rose-50 dark:bg-rose-900/20', border: 'border-rose-200 dark:border-rose-800', header: 'text-rose-700 dark:text-rose-300', inputBg: 'bg-white' },
    { bg: 'bg-cyan-50 dark:bg-cyan-900/20', border: 'border-cyan-200 dark:border-cyan-800', header: 'text-cyan-700 dark:text-cyan-300', inputBg: 'bg-white' },
];


// --- SPECIFIC FORMS ---

const WeddingCoupleForm = ({ info, onChange, customerInfo }: { info: any, onChange: (newInfo: any) => void, customerInfo: CustomerInfo }) => {
    const handleChange = (field: string, value: string) => onChange({ ...info, [field]: value });
    const isPhoneValid = (phone: string) => !phone || phone.length === 10 || phone.length === 11;
    const phoneErrorMsg = "SĐT phải đủ 10-11 số.";

    // Logic autofill: Check name to guess gender if possible, otherwise fill based on customer context
    // Here we default fill based on common scenarios or manual triggers
    const handleAutoFillGroom = () => {
        onChange({
            ...info,
            groomName: customerInfo.name,
            groomPhone: customerInfo.phone,
            groomAddress: customerInfo.address,
            // groomMapLink: customerInfo.mapLink // If available in contract customer info
        });
    };

    const handleAutoFillBride = () => {
        onChange({
            ...info,
            brideName: customerInfo.name,
            bridePhone: customerInfo.phone,
            brideAddress: customerInfo.address,
             // brideMapLink: customerInfo.mapLink
        });
    };

    const inputClass = "block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-gray-900 dark:text-gray-100";

    return (
        <div className="space-y-6">
            {/* Groom's Section */}
            <div>
                <div className="flex justify-between items-center mb-2">
                    <h6 className="font-semibold text-blue-700 dark:text-blue-300 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-blue-500"></span> Thông tin Chú rể
                    </h6>
                    <button type="button" onClick={handleAutoFillGroom} className="text-xs font-semibold text-[var(--color-accent-600)] hover:underline">Lấy thông tin từ khách hàng</button>
                </div>
                <div className="grid grid-cols-12 gap-4 p-4 border border-blue-200 dark:border-blue-800 rounded-md bg-blue-50/50 dark:bg-blue-900/10">
                    <div className="col-span-8">
                        <InputField label="Họ tên" value={info.groomName || ''} onChange={(val) => handleChange('groomName', val)} className="bg-white" />
                    </div>
                    <div className="col-span-4">
                        <InputField label="SĐT" type="tel" value={info.groomPhone || ''} onChange={(val) => handleChange('groomPhone', val)} error={!isPhoneValid(info.groomPhone) ? phoneErrorMsg : undefined} className="bg-white" />
                    </div>
                    
                    <div className="col-span-12">
                         <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Địa chỉ</label>
                         <AddressInputWithMap
                            value={info.groomAddress || ''}
                            onChange={(val) => handleChange('groomAddress', val)}
                            mapLinkValue={info.groomMapLink}
                            onMapLinkChange={(link) => handleChange('groomMapLink', link)}
                            placeholder="Nhập địa chỉ chú rể..."
                            className={inputClass}
                         />
                    </div>

                    <div className="col-span-4">
                        <InputField label="Chiều cao (cm)" type="number" value={info.groomHeight || ''} onChange={(val) => handleChange('groomHeight', val)} className="bg-white" />
                    </div>
                    <div className="col-span-4">
                        <InputField label="Cân nặng (kg)" type="number" value={info.groomWeight || ''} onChange={(val) => handleChange('groomWeight', val)} className="bg-white" />
                    </div>
                    <div className="col-span-4">
                        <InputField label="Size Giầy" type="number" value={info.groomShoeSize || ''} onChange={(val) => handleChange('groomShoeSize', val)} className="bg-white" />
                    </div>
                </div>
            </div>
            {/* Bride's Section */}
            <div>
                <div className="flex justify-between items-center mb-2">
                    <h6 className="font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
                         <span className="w-2 h-2 rounded-full bg-rose-500"></span> Thông tin Cô dâu
                    </h6>
                    <button type="button" onClick={handleAutoFillBride} className="text-xs font-semibold text-[var(--color-accent-600)] hover:underline">Lấy thông tin từ khách hàng</button>
                </div>
                 <div className="grid grid-cols-12 gap-4 p-4 border border-rose-200 dark:border-rose-800 rounded-md bg-rose-50/50 dark:bg-rose-900/10">
                    <div className="col-span-8">
                        <InputField label="Họ tên" value={info.brideName || ''} onChange={(val) => handleChange('brideName', val)} className="bg-white" />
                    </div>
                    <div className="col-span-4">
                        <InputField label="SĐT" type="tel" value={info.bridePhone || ''} onChange={(val) => handleChange('bridePhone', val)} error={!isPhoneValid(info.bridePhone) ? phoneErrorMsg : undefined} className="bg-white" />
                    </div>
                    
                    <div className="col-span-12">
                         <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Địa chỉ</label>
                         <AddressInputWithMap
                            value={info.brideAddress || ''}
                            onChange={(val) => handleChange('brideAddress', val)}
                            mapLinkValue={info.brideMapLink}
                            onMapLinkChange={(link) => handleChange('brideMapLink', link)}
                            placeholder="Nhập địa chỉ cô dâu..."
                            className={inputClass}
                         />
                    </div>

                    <div className="col-span-4">
                        <InputField label="Chiều cao (cm)" type="number" value={info.brideHeight || ''} onChange={(val) => handleChange('brideHeight', val)} className="bg-white" />
                    </div>
                    <div className="col-span-4">
                        <InputField label="Cân nặng (kg)" type="number" value={info.brideWeight || ''} onChange={(val) => handleChange('brideWeight', val)} className="bg-white" />
                    </div>
                    <div className="col-span-4">
                        <InputField label="Size Giầy" type="number" value={info.brideShoeSize || ''} onChange={(val) => handleChange('brideShoeSize', val)} className="bg-white" />
                    </div>
                </div>
            </div>
        </div>
    );
};

const BabyForm = ({ info, onChange }: { info: any, onChange: (newInfo: any) => void }) => {
    const numBabies = info.numBabies || 1;
    const babies = info.babies || Array(numBabies).fill({});

    const handleNumBabiesChange = (num: number) => {
        const newNum = Math.max(1, num);
        const currentBabies = info.babies || [];
        // Preserve existing data
        let newBabies = [...currentBabies];
        if (newNum > currentBabies.length) {
             const added = Array(newNum - currentBabies.length).fill({});
             newBabies = [...newBabies, ...added];
        } else {
             newBabies = newBabies.slice(0, newNum);
        }
        onChange({ ...info, numBabies: newNum, babies: newBabies });
    };

    const handleBabyInfoChange = (index: number, field: string, value: string) => {
        const newBabies = [...babies];
        newBabies[index] = { ...newBabies[index], [field]: value };
        onChange({ ...info, babies: newBabies });
    };

    return (
        <div className="space-y-4">
             <div className="w-1/3">
                 <InputField label="Số bé tham gia" type="number" value={numBabies} onChange={(val) => handleNumBabiesChange(Number(val))} />
            </div>
            {babies.map((baby: any, index: number) => {
                 const color = MEMBER_COLORS[index % MEMBER_COLORS.length];
                 return (
                 <div key={index} className={`p-4 border rounded-md shadow-sm ${color.bg} ${color.border}`}>
                    <h6 className={`font-bold mb-2 flex items-center gap-2 ${color.header}`}>
                        <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center text-xs border border-current">{index + 1}</span>
                        Thông tin bé {index + 1}
                    </h6>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <SelectField label="Giới tính" value={baby.gender || ''} onChange={(val) => handleBabyInfoChange(index, 'gender', val)} className="bg-white">
                            <option value="">Chọn giới tính</option>
                            <option value="Bé trai">Bé trai</option>
                            <option value="Bé gái">Bé gái</option>
                        </SelectField>
                        <InputField label="Ngày sinh nhật" type="date" value={baby.dob || ''} onChange={(val) => handleBabyInfoChange(index, 'dob', val)} className="bg-white" />
                        <InputField label="Số tuổi" type="number" value={baby.age || ''} onChange={(val) => handleBabyInfoChange(index, 'age', val)} className="bg-white" />
                        <InputField label="Chiều cao (cm)" type="number" value={baby.height || ''} onChange={(val) => handleBabyInfoChange(index, 'height', val)} className="bg-white" />
                        <InputField label="Cân nặng (kg)" type="number" value={baby.weight || ''} onChange={(val) => handleBabyInfoChange(index, 'weight', val)} className="bg-white" />
                        <InputField label="Size giầy" type="number" value={baby.shoeSize || ''} onChange={(val) => handleBabyInfoChange(index, 'shoeSize', val)} className="bg-white" />
                    </div>
                </div>
            )})}
        </div>
    );
};

const FamilyForm = ({ info, onChange }: { info: any, onChange: (newInfo: any) => void }) => {
    // Update roles to include specific daughter types for salary logic
    // Ensure "Con gái lớn" and "Con gái nhỏ" are present
    const roles = ['Ông', 'Bà', 'Bố', 'Mẹ', 'Con trai', 'Con gái lớn', 'Con gái nhỏ', 'Dì', 'Cô', 'Khác'];
    
    // Initialize numMembersInput from prop
    const [numMembersInput, setNumMembersInput] = useState<string>(info.numMembers ? String(info.numMembers) : '');
    
    // Update local state if external prop changes (e.g. package swap)
    useEffect(() => {
        if(info.numMembers !== undefined) {
             setNumMembersInput(String(info.numMembers));
        }
    }, [info.numMembers]);

    const members = info.members || [];

    const handleNumMembersChange = (val: string) => {
        setNumMembersInput(val);
        const num = parseInt(val, 10);
        
        if (!isNaN(num) && num > 0) {
            const currentMembers = info.members || [];
            // Preserve existing data, add new empty slots if needed
            let newMembers;
            if (num > currentMembers.length) {
                const added = Array(num - currentMembers.length).fill({ role: '' });
                newMembers = [...currentMembers, ...added];
            } else {
                newMembers = currentMembers.slice(0, num);
            }
            onChange({ ...info, numMembers: num, members: newMembers });
        } else if (val === '') {
             // Optional: clear members or keep them but update numMembers to undefined
             onChange({ ...info, numMembers: 0, members: [] });
        }
    };

    const handleMemberInfoChange = (index: number, field: string, value: string) => {
        const newMembers = [...members];
        newMembers[index] = { ...newMembers[index], [field]: value };
        if (field === 'role' && value !== 'Khác') {
            newMembers[index].customRole = ''; // Clear custom role if a standard one is selected
        }
        onChange({ ...info, members: newMembers });
    };

    const memberLabels = useMemo(() => {
        const counts: Record<string, number> = {};
        return members.map((member: any) => {
            const role = member.role || 'Thành viên';
            if (role === 'Khác') return member.customRole || `Thành viên`;

            counts[role] = (counts[role] || 0) + 1;
            const rolesWithSameName = members.filter((m: any) => m.role === member.role).length;
            return rolesWithSameName > 1 ? `${role} ${counts[role]}` : role;
        });
    }, [members]);


    return (
        <div className="space-y-4">
             <div className="w-1/3">
                 <InputField 
                    label="Số lượng thành viên" 
                    type="number" 
                    value={numMembersInput} 
                    onChange={handleNumMembersChange} 
                    placeholder="Nhập số lượng..."
                />
            </div>
            {members.map((member: any, index: number) => {
                 const color = MEMBER_COLORS[index % MEMBER_COLORS.length];
                 return (
                 <div key={index} className={`p-4 border rounded-md shadow-sm animate-fade-in ${color.bg} ${color.border}`}>
                    <h6 className={`font-bold mb-2 flex items-center gap-2 ${color.header}`}>
                        <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center text-xs border border-current">{index + 1}</span>
                        Thông tin: {memberLabels[index] || `Thành viên ${index + 1}`}
                    </h6>
                     <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <SelectField label="Chức danh" value={member.role || ''} onChange={(val) => handleMemberInfoChange(index, 'role', val)} className="bg-white">
                            <option value="">Chọn chức danh</option>
                            {roles.map(r => <option key={r} value={r}>{r}</option>)}
                        </SelectField>
                        {member.role === 'Khác' && (
                             <InputField label="Chi tiết" value={member.customRole || ''} onChange={(val) => handleMemberInfoChange(index, 'customRole', val)} className="bg-white" />
                        )}
                        <InputField label="Chiều cao (cm)" type="number" value={member.height || ''} onChange={(val) => handleMemberInfoChange(index, 'height', val)} className="bg-white" />
                        <InputField label="Cân nặng (kg)" type="number" value={member.weight || ''} onChange={(val) => handleMemberInfoChange(index, 'weight', val)} className="bg-white" />
                        <InputField label="Size giầy" type="number" value={member.shoeSize || ''} onChange={(val) => handleMemberInfoChange(index, 'shoeSize', val)} className="bg-white" />
                    </div>
                </div>
            )})}
        </div>
    );
};

const GenericForm = ({ info, onChange }: { info: any, onChange: (newInfo: any) => void }) => {
    useEffect(() => {
        if (!info.members || info.members.length === 0) {
            onChange({ ...info, members: [{ role: '', height: '', weight: '', shoeSize: '' }] });
        }
    }, []);

    const members = info.members || [{ role: '', height: '', weight: '', shoeSize: '' }];

    const handleMemberInfoChange = (index: number, field: string, value: string) => {
        const newMembers = [...members];
        newMembers[index] = { ...newMembers[index], [field]: value };
        onChange({ ...info, members: newMembers });
    };

    const addMember = () => {
        onChange({ ...info, members: [...members, { role: '', height: '', weight: '', shoeSize: '' }] });
    };

    const removeMember = (index: number) => {
        if (members.length <= 1) return;
        const newMembers = members.filter((_: any, i: number) => i !== index);
        onChange({ ...info, members: newMembers });
    };

     return (
        <div className="space-y-4">
            {members.map((member: any, index: number) => {
                 const color = MEMBER_COLORS[index % MEMBER_COLORS.length];
                 return (
                 <div key={index} className={`p-4 border rounded-md shadow-sm ${color.bg} ${color.border}`}>
                    <div className="flex justify-between items-center mb-2">
                        <h6 className={`font-bold flex items-center gap-2 ${color.header}`}>
                            <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center text-xs border border-current">{index + 1}</span>
                            Thành viên {index + 1}
                        </h6>
                         {members.length > 1 && (
                            <button type="button" onClick={() => removeMember(index)} className="text-red-500 hover:text-red-700 bg-white rounded-full p-1 shadow-sm"><TrashIcon className="h-4 w-4" /></button>
                         )}
                    </div>
                     <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <InputField label="Vai trò / Chức danh" value={member.role || ''} onChange={(val) => handleMemberInfoChange(index, 'role', val)} placeholder="VD: Nhân vật chính, Bạn thân..." className="bg-white"/>
                        <InputField label="Chiều cao (cm)" type="number" value={member.height || ''} onChange={(val) => handleMemberInfoChange(index, 'height', val)} className="bg-white"/>
                        <InputField label="Cân nặng (kg)" type="number" value={member.weight || ''} onChange={(val) => handleMemberInfoChange(index, 'weight', val)} className="bg-white"/>
                        <InputField label="Size giầy" type="number" value={member.shoeSize || ''} onChange={(val) => handleMemberInfoChange(index, 'shoeSize', val)} className="bg-white"/>
                    </div>
                </div>
            )})}
            <button type="button" onClick={addMember} className="text-sm font-semibold text-[var(--color-accent-600)] hover:underline flex items-center gap-1">
                 <span className="text-lg font-bold">+</span> Thêm thành viên
            </button>
        </div>
    );
};

const MeasurementsForm = ({ info, onChange }: { info: any, onChange: (newInfo: any) => void }) => {
    // Manages a single member object for single-person packages.
    const member = info.member || { height: '', weight: '', shoeSize: '' };

    // Initialize the single member object if it doesn't exist.
    useEffect(() => {
        if (!info.member) {
            onChange({ ...info, member: { height: '', weight: '', shoeSize: '' } });
        }
    }, []);

    const handleMemberInfoChange = (field: string, value: string) => {
        const newMember = { ...member, [field]: value };
        onChange({ ...info, member: newMember });
    };

     return (
        <div className="space-y-4">
            <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-900 shadow-sm">
                <h6 className="font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-gray-500"></span> Thông tin (Nhân vật chính)
                </h6>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <InputField label="Chiều cao (cm)" type="number" value={member.height || ''} onChange={(val) => handleMemberInfoChange('height', val)} />
                    <InputField label="Cân nặng (kg)" type="number" value={member.weight || ''} onChange={(val) => handleMemberInfoChange('weight', val)} />
                    <InputField label="Size giầy" type="number" value={member.shoeSize || ''} onChange={(val) => handleMemberInfoChange('shoeSize', val)} />
                </div>
            </div>
        </div>
    );
};


// --- MAIN COMPONENT ---

interface MemberInfoSectionProps {
    pkgCategory: ComboCategory;
    memberInfo: Record<string, any>;
    onMemberInfoChange: (newMemberInfo: Record<string, any>) => void;
    customerInfo: CustomerInfo;
}

const MemberInfoSection: React.FC<MemberInfoSectionProps> = ({ pkgCategory, memberInfo, onMemberInfoChange, customerInfo }) => {
    const renderForm = () => {
        switch (pkgCategory) {
            case 'Cưới Studio':
            case 'Couple':
                return <WeddingCoupleForm info={memberInfo} onChange={onMemberInfoChange} customerInfo={customerInfo} />;
            case 'Baby':
                 return <BabyForm info={memberInfo} onChange={onMemberInfoChange} />;
            case 'Gia đình':
                 return <FamilyForm info={memberInfo} onChange={onMemberInfoChange} />;
            case 'Sinh Nhật':
            case 'Concept':
            case 'Bầu':
                return <MeasurementsForm info={memberInfo} onChange={onMemberInfoChange} />;
            default:
                return <GenericForm info={memberInfo} onChange={onMemberInfoChange} />;
        }
    };
    
    return (
        <div className="mt-4 p-4 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
            {/* The header is usually rendered by the parent section, but kept here for standalone usage if needed */}
            {/* <h5 className="font-semibold text-app-primary mb-3">Thông tin thành viên</h5> */}
            {renderForm()}
        </div>
    );
};

export default MemberInfoSection;
