
import React, { useState, useEffect, useMemo } from 'react';
import { Staff, Team, Title, TeamConfig, StaffRankConfig } from '../../../types';
import { TITLES, VIETNAM_BANKS } from '../../../constants';
import { useSettingsContext } from '../../../contexts/SettingsContext';
import { usePersonnel } from '../../../contexts/AppContext';
import CurrencyInput from '../../../components/CurrencyInput';
import { getPhoneValidationError } from '../../../utils/validationUtils';
import { CurrencyDollarIcon } from '../../contracts/components/shared/Icons';
import SmartSearchSelect from '../../../components/SmartSearchSelect';
import { uploadImage } from '../../../services/uploadService';

interface AddNewEmployeeProps {
    onAddEmployee: (employee: Omit<Staff, 'id'>) => void;
    staffList: Staff[]; // Added to check for duplicates
}

const AddNewEmployee: React.FC<AddNewEmployeeProps> = ({ onAddEmployee, staffList }) => {
    const { teams, setTeams } = useSettingsContext();
    const { salaryRules } = usePersonnel();
    const staffRanks = useMemo(() => (salaryRules?.staffRanks || []).sort((a: StaffRankConfig, b: StaffRankConfig) => a.order - b.order), [salaryRules?.staffRanks]);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [dob, setDob] = useState('');
    const [team, setTeam] = useState<Team>(teams.length > 0 ? teams[0].name : '');
    const [secondaryTeams, setSecondaryTeams] = useState<Team[]>([]);

    // New Team Creation State
    const [showNewTeamModal, setShowNewTeamModal] = useState(false);
    const [newTeamName, setNewTeamName] = useState('');
    const [newTeamModes, setNewTeamModes] = useState<('product' | 'percent' | 'time')[]>(['product']);
    const [title, setTitle] = useState<Title>('Nhân viên');
    const [rankId, setRankId] = useState<string>('');
    const [startDate, setStartDate] = useState('');
    const [baseSalary, setBaseSalary] = useState('');
    const [allowance, setAllowance] = useState('');
    const [avatar, setAvatar] = useState<string | null>(null);
    const [identityCard, setIdentityCard] = useState(''); // Need this for ID logic

    // Account Info
    const [createAccount, setCreateAccount] = useState(false);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    // Bank Info - Initialize with empty string to force selection
    const [bankName, setBankName] = useState('');
    const [accountNumber, setAccountNumber] = useState('');
    const [accountHolder, setAccountHolder] = useState('');

    const [avatarUploading, setAvatarUploading] = useState(false);

    const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setAvatarUploading(true);
            try {
                const url = await uploadImage(e.target.files[0], 'avatars');
                setAvatar(url);
            } catch (error) {
                console.error('Avatar upload failed:', error);
                alert('Upload ảnh thất bại. Vui lòng thử lại.');
            } finally {
                setAvatarUploading(false);
            }
        }
    };

    const resetForm = () => {
        setName('');
        setEmail('');
        setPhone('');
        setDob('');
        setDob('');
        setTeam(teams.length > 0 ? teams[0].name : '');
        setSecondaryTeams([]);
        setTitle('Nhân viên');
        setRankId('');
        setStartDate('');
        setBaseSalary('');
        setAllowance('');
        setAvatar(null);
        setCreateAccount(false);
        setUsername('');
        setPassword('');
        setBankName('');
        setAccountNumber('');
        setAccountHolder('');
        setIdentityCard('');
        // Reset file input
        const fileInput = document.getElementById('avatar-upload') as HTMLInputElement;
        if (fileInput) fileInput.value = "";
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmedName = name.trim();

        if (!trimmedName || !avatar || !email.trim()) {
            alert('Vui lòng điền Họ và Tên, Email và chọn ảnh đại diện.');
            return;
        }

        // Phone validation
        if (phone) {
            const phoneError = getPhoneValidationError(phone);
            if (phoneError) {
                alert(phoneError);
                return;
            }
        }

        if (createAccount && (!username.trim() || !password.trim())) {
            alert('Vui lòng nhập Tên đăng nhập và Mật khẩu để tạo tài khoản.');
            return;
        }

        // Validate Bank Info
        if (!bankName || !accountNumber.trim() || !accountHolder.trim()) {
            alert('Vui lòng nhập đầy đủ thông tin tài khoản ngân hàng để trả lương.');
            return;
        }

        // --- DUPLICATE NAME CHECK & ID SUFFIX LOGIC ---
        // Check if name exists (case insensitive) in ANY staff (active or inactive)
        const isDuplicateName = staffList.some(s => s.name.toLowerCase() === trimmedName.toLowerCase());

        let finalName = trimmedName;
        if (isDuplicateName) {
            if (!identityCard || identityCard.length < 4) {
                alert(`Tên "${trimmedName}" đã tồn tại trong hệ thống (bao gồm cả nhân sự đã nghỉ). Vui lòng nhập Số CCCD để tạo ID phân biệt (4 số cuối).`);
                return;
            }
            const suffix = identityCard.slice(-4);
            finalName = `${trimmedName} - ${suffix}`;
        }

        const newEmployeeData: Omit<Staff, 'id'> = {
            name: finalName,
            email,
            phone,
            dob,
            team,
            secondaryTeams: secondaryTeams.length > 0 ? secondaryTeams : undefined,
            title,
            rankId: rankId || undefined,
            startDate,
            avatarUrl: avatar,
            identityCard,
            salary: {
                base: Number(baseSalary) || 0,
                allowance: Number(allowance) || 0
            },
            allowanceHistory: [],
            account: createAccount ? {
                username,
                password,
                isActive: true
            } : undefined,
            bankAccount: {
                bankName: bankName, // Stores the Code (e.g. 'VCB')
                accountNumber: accountNumber.trim(),
                accountHolder: accountHolder.trim().toUpperCase()
            }
        };

        onAddEmployee(newEmployeeData);
        resetForm();
        alert(`Thêm nhân viên thành công!${isDuplicateName ? ` (Đã tự động thêm hậu tố ID: ${finalName})` : ''}`);
    };

    const inputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";
    const smartSelectClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";

    return (
        <div>
            <h3 className="text-xl font-semibold text-app-primary mb-6">Thêm mới nhân viên</h3>
            <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl mx-auto">
                <div className="flex items-center space-x-6">
                    <div className="shrink-0">
                        <img
                            className="h-24 w-24 object-cover rounded-full border border-app"
                            src={avatar || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22150%22 height=%22150%22 fill=%22%23e2e8f0%22%3E%3Crect width=%22150%22 height=%22150%22/%3E%3Ctext x=%2275%22 y=%2275%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%2394a3b8%22 font-size=%2214%22%3EAvatar%3C/text%3E%3C/svg%3E'}
                            alt="Current avatar"
                        />
                    </div>
                    <label className="block">
                        <span className={labelClass}>Ảnh đại diện</span>
                        <input
                            type="file"
                            id="avatar-upload"
                            onChange={handleAvatarChange}
                            accept="image/*"
                            className="block w-full text-sm text-app-secondary file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[var(--color-accent-50)] file:text-[var(--color-accent-700)] hover:file:bg-[var(--color-accent-100)] dark:file:bg-gray-600 dark:file:text-gray-200 dark:hover:file:bg-gray-500"
                        />
                    </label>
                </div>

                <div className="bg-app-card p-4 rounded-lg border border-app">
                    <h4 className="font-semibold text-lg mb-4 text-app-primary">Thông tin cơ bản</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="name" className={labelClass}>Họ và Tên <span className="text-red-500">*</span></label>
                            <input type="text" id="name" value={name} onChange={e => setName(e.target.value)} className={inputClass} required />
                        </div>
                        <div>
                            <label htmlFor="identityCard" className={labelClass}>Số CCCD (Bắt buộc nếu trùng tên)</label>
                            <input type="text" id="identityCard" value={identityCard} onChange={e => setIdentityCard(e.target.value)} className={inputClass} placeholder="12 số" />
                        </div>
                        <div>
                            <label htmlFor="email" className={labelClass}>Email <span className="text-red-500">*</span></label>
                            <input type="email" id="email" value={email} onChange={e => setEmail(e.target.value)} className={inputClass} required />
                        </div>
                        <div>
                            <label htmlFor="phone" className={labelClass}>Số điện thoại</label>
                            <input type="tel" id="phone" value={phone} onChange={e => setPhone(e.target.value)} className={inputClass} placeholder="10-12 số" />
                        </div>
                        <div>
                            <label htmlFor="dob" className={labelClass}>Ngày sinh</label>
                            <input type="date" id="dob" value={dob} onChange={e => setDob(e.target.value)} className={inputClass} />
                        </div>
                        <div>
                            <label htmlFor="startDate" className={labelClass}>Ngày bắt đầu làm việc</label>
                            <input type="date" id="startDate" value={startDate} onChange={e => setStartDate(e.target.value)} className={inputClass} />
                        </div>
                        <div>
                            <label htmlFor="team" className={labelClass}>Team</label>
                            <select
                                id="team"
                                value={team}
                                onChange={e => {
                                    if (e.target.value === 'NEW_TEAM_OPTION') {
                                        setShowNewTeamModal(true);
                                    } else {
                                        setTeam(e.target.value);
                                    }
                                }}
                                className={inputClass}
                            >
                                {teams.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
                                <option value="NEW_TEAM_OPTION" className="font-bold text-[var(--color-accent-600)]">+ Thêm Team mới...</option>
                            </select>

                            {/* Team phụ - Multi-select */}
                            <div className="mt-2">
                                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Nhóm phụ <span className="font-normal text-gray-400">(hưởng lương sản phẩm)</span></label>
                                <div className="flex flex-wrap gap-1.5">
                                    {teams.filter(t => t.name !== team).map(t => (
                                        <button
                                            key={t.id}
                                            type="button"
                                            onClick={() => {
                                                setSecondaryTeams(prev =>
                                                    prev.includes(t.name)
                                                        ? prev.filter(n => n !== t.name)
                                                        : [...prev, t.name]
                                                );
                                            }}
                                            className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-all ${secondaryTeams.includes(t.name)
                                                ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border-indigo-400 shadow-sm'
                                                : 'bg-gray-50 dark:bg-gray-800 text-gray-400 border-gray-200 dark:border-gray-600 hover:border-gray-400'
                                                }`}
                                        >
                                            {secondaryTeams.includes(t.name) ? '✓ ' : ''}{t.name}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* New Team Modal (Inline or Overlay) */}
                            {showNewTeamModal && (
                                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md shadow-xl border border-app">
                                        <h3 className="text-lg font-bold mb-4">Thêm Nhóm Nhân sự Mới</h3>
                                        <div className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-medium mb-1">Tên Nhóm</label>
                                                <input
                                                    type="text"
                                                    value={newTeamName}
                                                    onChange={e => setNewTeamName(e.target.value)}
                                                    className={inputClass}
                                                    placeholder="VD: Marketing"
                                                    autoFocus
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium mb-2">Hình thức Trả lương</label>
                                                <div className="space-y-2">
                                                    <label className="flex items-center space-x-2">
                                                        <input
                                                            type="checkbox"
                                                            checked={newTeamModes.includes('product')}
                                                            onChange={e => {
                                                                if (e.target.checked) setNewTeamModes([...newTeamModes, 'product']);
                                                                else setNewTeamModes(newTeamModes.filter(m => m !== 'product'));
                                                            }}
                                                            className="rounded text-[var(--color-accent-600)]"
                                                        />
                                                        <span>Theo Sản phẩm (Product Salary)</span>
                                                    </label>
                                                    <label className="flex items-center space-x-2">
                                                        <input
                                                            type="checkbox"
                                                            checked={newTeamModes.includes('percent')}
                                                            onChange={e => {
                                                                if (e.target.checked) setNewTeamModes([...newTeamModes, 'percent']);
                                                                else setNewTeamModes(newTeamModes.filter(m => m !== 'percent'));
                                                            }}
                                                            className="rounded text-[var(--color-accent-600)]"
                                                        />
                                                        <span>Theo % Doanh thu (Commission)</span>
                                                    </label>
                                                    <label className="flex items-center space-x-2">
                                                        <input
                                                            type="checkbox"
                                                            checked={newTeamModes.includes('time')}
                                                            onChange={e => {
                                                                if (e.target.checked) setNewTeamModes([...newTeamModes, 'time']);
                                                                else setNewTeamModes(newTeamModes.filter(m => m !== 'time'));
                                                            }}
                                                            className="rounded text-[var(--color-accent-600)]"
                                                        />
                                                        <span>Lương Cứng (Time-based)</span>
                                                    </label>
                                                </div>
                                            </div>
                                            <div className="flex justify-end gap-2 pt-4">
                                                <button
                                                    type="button"
                                                    onClick={() => setShowNewTeamModal(false)}
                                                    className="px-4 py-2 text-sm bg-gray-200 rounded hover:bg-gray-300"
                                                >
                                                    Hủy
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (!newTeamName.trim()) { alert("Vui lòng nhập tên nhóm"); return; }
                                                        if (newTeamModes.length === 0) { alert("Vui lòng chọn ít nhất 1 hình thức lương"); return; }

                                                        const id = newTeamName.toLowerCase().replace(/[^a-z0-9]/g, '-');
                                                        if (teams.find(t => t.id === id)) { alert("Mã nhóm đã tồn tại!"); return; }

                                                        const newTeam: TeamConfig = {
                                                            id,
                                                            name: newTeamName,
                                                            salaryModes: newTeamModes
                                                        };
                                                        setTeams([...teams, newTeam]);
                                                        setTeam(newTeamName);
                                                        setShowNewTeamModal(false);
                                                        setNewTeamName('');
                                                        setNewTeamModes(['product']);
                                                    }}
                                                    className="px-4 py-2 text-sm bg-[var(--color-accent-600)] text-white rounded hover:bg-[var(--color-accent-700)]"
                                                >
                                                    Tạo Nhóm
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div>
                            <label htmlFor="title" className={labelClass}>Chức danh</label>
                            <select id="title" value={title} onChange={e => setTitle(e.target.value as Title)} className={inputClass}>
                                {TITLES.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        {staffRanks.length > 0 && (
                            <div>
                                <label htmlFor="rankId" className={labelClass}>Cấp bậc</label>
                                <select id="rankId" value={rankId} onChange={e => setRankId(e.target.value)} className={inputClass}>
                                    <option value="">-- Chọn cấp bậc --</option>
                                    {staffRanks.map((rank: StaffRankConfig) => (
                                        <option key={rank.id} value={rank.id}>
                                            {rank.name} (Bậc {rank.order})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                        <div>
                            <label htmlFor="baseSalary" className={labelClass}>Lương cơ bản</label>
                            <CurrencyInput value={baseSalary} onChange={setBaseSalary} placeholder="VD: 15000000" />
                        </div>
                        <div>
                            <label htmlFor="allowance" className={labelClass}>Phụ cấp</label>
                            <CurrencyInput value={allowance} onChange={setAllowance} placeholder="VD: 5000000" />
                        </div>
                    </div>
                </div>

                {/* Bank Information */}
                <div className="bg-app-card p-4 rounded-lg border border-app">
                    <h4 className="font-semibold text-lg mb-4 text-app-primary flex items-center gap-2">
                        <CurrencyDollarIcon className="h-5 w-5 text-green-600" />
                        Thông tin Tài khoản Ngân hàng (Nhận lương)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="bankName" className={labelClass}>Tên Ngân hàng <span className="text-red-500">*</span></label>
                            <SmartSearchSelect
                                options={[{ value: '', label: '-- Chọn ngân hàng --' }, ...VIETNAM_BANKS]}
                                value={bankName}
                                onChange={setBankName}
                                placeholder="Chọn ngân hàng..."
                                className={smartSelectClass}
                            />
                        </div>
                        <div>
                            <label htmlFor="accountNumber" className={labelClass}>Số Tài khoản <span className="text-red-500">*</span></label>
                            <input type="text" id="accountNumber" value={accountNumber} onChange={e => setAccountNumber(e.target.value)} className={inputClass} placeholder="Nhập số tài khoản" required />
                        </div>
                        <div className="md:col-span-2">
                            <label htmlFor="accountHolder" className={labelClass}>Tên Chủ Tài khoản (Không dấu) <span className="text-red-500">*</span></label>
                            <input type="text" id="accountHolder" value={accountHolder} onChange={e => setAccountHolder(e.target.value.toUpperCase())} className={inputClass} placeholder="NGUYEN VAN A" required />
                        </div>
                    </div>
                </div>

                <div className="bg-app-card p-4 rounded-lg border border-app">
                    <div className="flex items-center justify-between mb-4">
                        <h4 className="font-semibold text-lg text-app-primary">Tài khoản Đăng nhập</h4>
                        <div className="flex items-center">
                            <input id="createAccount" type="checkbox" checked={createAccount} onChange={e => setCreateAccount(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" />
                            <label htmlFor="createAccount" className="ml-2 text-sm font-medium text-app-secondary">Tạo tài khoản truy cập</label>
                        </div>
                    </div>
                    {createAccount && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
                            <div>
                                <label htmlFor="username" className={labelClass}>Tên đăng nhập <span className="text-red-500">*</span></label>
                                <input type="text" id="username" value={username} onChange={e => setUsername(e.target.value)} className={inputClass} placeholder="VD: nguyenvanan" required={createAccount} />
                            </div>
                            <div>
                                <label htmlFor="password" className={labelClass}>Mật khẩu <span className="text-red-500">*</span></label>
                                <div className="relative">
                                    <input type={showPassword ? 'text' : 'password'} id="password" value={password} onChange={e => setPassword(e.target.value)} className={`${inputClass} pr-10`} placeholder="••••••" required={createAccount} />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 transition-colors"
                                        tabIndex={-1}
                                    >
                                        {showPassword ? (
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12c1.292 4.338 5.31 7.5 10.066 7.5.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
                                            </svg>
                                        ) : (
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                                            </svg>
                                        )}
                                    </button>
                                </div>
                                <p className="text-xs text-yellow-600 mt-1">Lưu ý: Mật khẩu sẽ được lưu trữ. Hãy chọn mật khẩu an toàn.</p>
                            </div>
                        </div>
                    )}
                </div>

                <div className="flex justify-end pt-4">
                    <button type="submit" className="bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white font-bold py-2 px-6 rounded-lg shadow-md transition-colors">
                        Thêm mới
                    </button>
                </div>
            </form>
        </div>
    );
};

export default AddNewEmployee;
