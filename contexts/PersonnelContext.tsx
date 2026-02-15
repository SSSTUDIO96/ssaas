
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Staff, LeaveRequest, LateEarlyRequest, OTRequest, PasswordResetRequest, SalaryRules } from '../types';
import { initialSalaryRules } from '../data/salaryRules';
import { staffApi, requestsApi, settingsApi, publicApi } from '../services/api';
import { deleteStorageUrls } from '../services/uploadService';

interface PersonnelContextType {
    staffList: Staff[];
    setStaffList: React.Dispatch<React.SetStateAction<Staff[]>>;
    addEmployee: (staff: Omit<Staff, 'id'>) => void;
    updateEmployee: (staff: Staff) => void;
    deleteEmployee: (id: number) => void;
    salaryRules: any;
    setSalaryRules: (rules: any) => void;
    isLoading: boolean;

    // Requests
    leaveRequests: LeaveRequest[];
    addLeaveRequest: (req: Omit<LeaveRequest, 'id' | 'status' | 'requestDate'>) => void;
    approveLeaveRequest: (id: string, approverId: number) => void;
    rejectLeaveRequest: (id: string, approverId: number, reason: string) => void;

    lateEarlyRequests: LateEarlyRequest[];
    addLateEarlyRequest: (req: any) => void;
    approveLateEarlyRequest: (id: string, approverId: number) => void;
    rejectLateEarlyRequest: (id: string, approverId: number, reason: string) => void;

    otRequests: OTRequest[];
    addOTRequest: (req: any) => void;
    approveOTRequest: (id: string, approverId: number, minutes: number) => void;
    rejectOTRequest: (id: string, approverId: number, reason: string) => void;

    passwordRequests: PasswordResetRequest[];
    addPasswordRequest: (req: any) => void;
    approvePasswordRequest: (id: string, approverId: number, newPass: string) => void;
    rejectPasswordRequest: (id: string, approverId: number) => void;
}

const PersonnelContext = createContext<PersonnelContextType | undefined>(undefined);

// Deep merge helper: ensures all nested properties from defaults are present
const deepMergeSalaryRules = (saved: any, defaults: SalaryRules): SalaryRules => {
    if (!saved || typeof saved !== 'object') return { ...defaults };
    const result: any = { ...defaults };
    for (const key of Object.keys(saved)) {
        if (saved[key] !== null && saved[key] !== undefined) {
            if (Array.isArray(saved[key])) {
                result[key] = saved[key];
            } else if (typeof saved[key] === 'object' && typeof result[key] === 'object' && !Array.isArray(result[key])) {
                result[key] = deepMergeSalaryRules(saved[key], result[key]);
            } else {
                result[key] = saved[key];
            }
        }
    }
    return result;
};

export const PersonnelProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [salaryRules, setSalaryRulesState] = useState<SalaryRules>(initialSalaryRules);
    const [staffList, setStaffList] = useState<Staff[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Requests State
    const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
    const [lateEarlyRequests, setLateEarlyRequests] = useState<LateEarlyRequest[]>([]);
    const [otRequests, setOtRequests] = useState<OTRequest[]>([]);
    const [passwordRequests, setPasswordRequests] = useState<PasswordResetRequest[]>([]);

    // Load all data from API on mount (always — customer-facing pages need staff data)
    useEffect(() => {
        loadAllData();
    }, []);

    const loadAllData = async () => {
        setIsLoading(true);
        try {
            const token = localStorage.getItem('auth_token');
            if (token) {
                // Authenticated: load everything
                const [apiStaff, apiSettings, apiLeave, apiOT, apiLateEarly] = await Promise.all([
                    staffApi.getAll().catch(() => []),
                    settingsApi.get().catch(() => null),
                    requestsApi.getLeaveRequests().catch(() => []),
                    requestsApi.getOTRequests().catch(() => []),
                    requestsApi.getLateEarlyRequests().catch(() => []),
                ]);

                if (apiStaff.length > 0) {
                    setStaffList(apiStaff);
                    try { localStorage.setItem('staffList_backup', JSON.stringify(apiStaff)); } catch { }
                } else {
                    try {
                        const backup = localStorage.getItem('staffList_backup');
                        if (backup) {
                            const parsed = JSON.parse(backup);
                            if (Array.isArray(parsed) && parsed.length > 0) {
                                setStaffList(parsed);
                                console.log('[PersonnelContext] Loaded', parsed.length, 'staff from localStorage backup');
                            }
                        }
                    } catch { }
                }

                if (apiSettings?.salaryRules) {
                    setSalaryRulesState(deepMergeSalaryRules(apiSettings.salaryRules, initialSalaryRules));
                }

                // Distribute requests by type
                if (Array.isArray(apiLeave)) setLeaveRequests(apiLeave.map((r: any) => r.data || r));
                if (Array.isArray(apiLateEarly)) setLateEarlyRequests(apiLateEarly.map((r: any) => r.data || r));
                if (Array.isArray(apiOT)) setOtRequests(apiOT.map((r: any) => r.data || r));
            } else {
                // Guest: load only public staff data (name, title, team, avatar)
                const result = await publicApi.getStaff().catch(() => ({ data: [] }));
                if (result.data && result.data.length > 0) {
                    setStaffList(result.data as Staff[]);
                }
            }
        } catch (error) {
            console.error('[PersonnelContext] Failed to load data from API:', error);
        } finally {
            setIsLoading(false);
        }
    };

    // Save salaryRules to API when changed
    const setSalaryRules = async (rulesOrUpdater: any) => {
        // Resolve function updaters (e.g. prev => ({...prev, staffRanks: newRanks}))
        let resolvedRules: any;
        if (typeof rulesOrUpdater === 'function') {
            setSalaryRulesState((prev: any) => {
                resolvedRules = rulesOrUpdater(prev);
                return resolvedRules;
            });
        } else {
            resolvedRules = rulesOrUpdater;
            setSalaryRulesState(resolvedRules);
        }

        // Wait a tick for state to resolve, then persist
        await new Promise(r => setTimeout(r, 0));
        try {
            await settingsApi.update({ salaryRules: resolvedRules });
            console.log('[PersonnelContext] Salary rules saved to API successfully');
            // Notify SettingsContext to sync its salaryRules state
            window.dispatchEvent(new CustomEvent('salary-rules-updated', { detail: resolvedRules }));
        } catch (error) {
            console.error('[PersonnelContext] Failed to save salary rules to API:', error);
        }
    };

    // --- Listen for Team Rename/Delete events from SettingsContext ---
    useEffect(() => {
        const handleTeamRename = (e: Event) => {
            const { oldName, newName } = (e as CustomEvent).detail;
            if (!oldName || !newName) return;
            setStaffList(prev => prev.map(s =>
                s.team === oldName ? { ...s, team: newName } : s
            ));
        };

        const handleTeamDelete = (e: Event) => {
            const { teamName, reassignTo } = (e as CustomEvent).detail;
            if (!teamName) return;
            setStaffList(prev => prev.map(s =>
                s.team === teamName ? { ...s, team: reassignTo || 'Sale' } : s
            ));
        };

        window.addEventListener('team-rename', handleTeamRename);
        window.addEventListener('team-delete', handleTeamDelete);
        return () => {
            window.removeEventListener('team-rename', handleTeamRename);
            window.removeEventListener('team-delete', handleTeamDelete);
        };
    }, []);

    // Staff CRUD — API only
    const addEmployee = async (staff: Omit<Staff, 'id'>) => {
        try {
            const newStaff = await staffApi.create(staff);
            setStaffList(prev => [...prev, newStaff]);
        } catch (error) {
            console.error('[PersonnelContext] Failed to add employee:', error);
        }
    };

    const updateEmployee = async (staff: Staff) => {
        // Optimistic update: always update local state immediately
        setStaffList(prev => {
            const next = prev.map(s => s.id === staff.id ? staff : s);
            // Persist to localStorage as fallback
            try { localStorage.setItem('staffList_backup', JSON.stringify(next)); } catch { }
            return next;
        });
        // Then try to sync with API
        try {
            await staffApi.update(staff.id, staff);
        } catch (error) {
            console.warn('[PersonnelContext] API sync failed, data saved locally:', error);
        }
    };

    const deleteEmployee = async (id: number) => {
        const employee = staffList.find(s => s.id === id);
        try {
            await staffApi.archive(id);
            setStaffList(prev => prev.filter(s => s.id !== id));
            // Clean up avatar from Storage
            if (employee?.avatar) {
                await deleteStorageUrls([employee.avatar]);
            }
        } catch (error) {
            console.error('[PersonnelContext] Failed to delete employee:', error);
        }
    };

    // Request Handlers — API only
    const addLeaveRequest = async (req: any) => {
        try {
            const newReq = await requestsApi.createLeaveRequest(req);
            setLeaveRequests(prev => [...prev, newReq]);
        } catch (error) {
            console.error('[PersonnelContext] Failed to add leave request:', error);
        }
    };

    const approveLeaveRequest = async (id: string, approverId: number) => {
        try {
            const updated = await requestsApi.approveLeaveRequest(id, approverId);
            setLeaveRequests(prev => prev.map(r => r.id === id ? updated : r));
        } catch (error) {
            console.error('[PersonnelContext] Failed to approve leave request:', error);
        }
    };

    const rejectLeaveRequest = async (id: string, approverId: number, reason: string) => {
        try {
            const updated = await requestsApi.rejectLeaveRequest(id, approverId, reason);
            setLeaveRequests(prev => prev.map(r => r.id === id ? updated : r));
        } catch (error) {
            console.error('[PersonnelContext] Failed to reject leave request:', error);
        }
    };

    const addLateEarlyRequest = async (req: any) => {
        try {
            const newReq = await requestsApi.createLateEarlyRequest(req);
            setLateEarlyRequests(prev => [...prev, newReq]);
        } catch (error) {
            console.error('[PersonnelContext] Failed to add late/early request:', error);
        }
    };

    const approveLateEarlyRequest = async (id: string, approverId: number) => {
        try {
            const updated = await requestsApi.approveLateEarlyRequest(id, approverId);
            setLateEarlyRequests(prev => prev.map(r => r.id === id ? updated : r));
        } catch (error) {
            console.error('[PersonnelContext] Failed to approve late/early request:', error);
        }
    };

    const rejectLateEarlyRequest = async (id: string, approverId: number, reason: string) => {
        try {
            const updated = await requestsApi.rejectLateEarlyRequest(id, approverId, reason);
            setLateEarlyRequests(prev => prev.map(r => r.id === id ? updated : r));
        } catch (error) {
            console.error('[PersonnelContext] Failed to reject late/early request:', error);
        }
    };

    const addOTRequest = async (req: any) => {
        try {
            const newReq = await requestsApi.createOTRequest(req);
            setOtRequests(prev => [...prev, newReq]);
        } catch (error) {
            console.error('[PersonnelContext] Failed to add OT request:', error);
        }
    };

    const approveOTRequest = async (id: string, approverId: number, minutes: number) => {
        try {
            const updated = await requestsApi.approveOTRequest(id, approverId, minutes);
            setOtRequests(prev => prev.map(r => r.id === id ? updated : r));
        } catch (error) {
            console.error('[PersonnelContext] Failed to approve OT request:', error);
        }
    };

    const rejectOTRequest = async (id: string, approverId: number, reason: string) => {
        try {
            const updated = await requestsApi.rejectOTRequest(id, approverId, reason);
            setOtRequests(prev => prev.map(r => r.id === id ? updated : r));
        } catch (error) {
            console.error('[PersonnelContext] Failed to reject OT request:', error);
        }
    };

    const addPasswordRequest = async (req: any) => {
        // Password reset requests handled locally (no API endpoint)
        const newReq = { ...req, id: req.id || Date.now().toString(), status: 'pending' };
        setPasswordRequests(prev => [...prev, newReq]);
    };

    const approvePasswordRequest = async (id: string, approverId: number, newPass: string) => {
        try {
            const req = passwordRequests.find(r => r.id === id);
            if (req && req.staffId) {
                await staffApi.resetPassword(req.staffId, newPass);
                setPasswordRequests(prev => prev.map(r => r.id === id ? { ...r, status: 'Đã cấp lại', approvedBy: approverId, newPassword: newPass } : r));
                setStaffList(prev => prev.map(s => s.id === req.staffId && s.account ? { ...s, account: { ...s.account, password: newPass } } : s));
            }
        } catch (error) {
            console.error('[PersonnelContext] Failed to approve password request:', error);
        }
    };

    const rejectPasswordRequest = (id: string, approverId: number) => {
        setPasswordRequests(prev => prev.map(r => r.id === id ? { ...r, status: 'Từ chối', approvedBy: approverId } : r));
    };

    return (
        <PersonnelContext.Provider value={{
            staffList, setStaffList, addEmployee, updateEmployee, deleteEmployee,
            salaryRules, setSalaryRules, isLoading,
            leaveRequests, addLeaveRequest, approveLeaveRequest, rejectLeaveRequest,
            lateEarlyRequests, addLateEarlyRequest, approveLateEarlyRequest, rejectLateEarlyRequest,
            otRequests, addOTRequest, approveOTRequest, rejectOTRequest,
            passwordRequests, addPasswordRequest, approvePasswordRequest, rejectPasswordRequest
        }}>
            {children}
        </PersonnelContext.Provider>
    );
};

export const usePersonnelContext = () => {
    const context = useContext(PersonnelContext);
    if (!context) throw new Error("usePersonnelContext must be used within PersonnelProvider");
    return context;
};
