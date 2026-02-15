
import React, { useState, useMemo } from 'react';
import { useContracts, useNotifications } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { ConceptShoot, Expense } from '../../types';
import AddConceptShootModal from './components/AddConceptShootModal';
import { CameraIcon, CalendarDaysIcon, UserGroupIcon, PlusIcon, CheckBadgeIcon } from '../contracts/components/shared/Icons';

const ConceptShoots: React.FC = () => {
    const { conceptShoots, addConceptShoot, updateConceptShoot, expenses, addExpense, deleteExpense } = useContracts();
    const { checkPermission, user } = useAuth();
    const { notify } = useNotifications();

    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);

    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [editingShoot, setEditingShoot] = useState<ConceptShoot | undefined>(undefined);
    const [filterType, setFilterType] = useState<'all' | 'concept' | 'makeup'>('all');

    // Filter States
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    const filteredShoots = useMemo(() => {
        return conceptShoots.filter(shoot => {
            // 1. Type Filter
            if (filterType !== 'all' && shoot.type !== filterType) return false;

            // 2. Date Filter
            if (startDate) {
                if (new Date(shoot.shootDate) < new Date(startDate)) return false;
            }
            if (endDate) {
                if (new Date(shoot.shootDate) > new Date(endDate)) return false;
            }

            // 3. Search Filter
            if (searchTerm) {
                const lowerTerm = searchTerm.toLowerCase();
                const matchesGroup = shoot.conceptGroup.toLowerCase().includes(lowerTerm);
                const matchesModel = shoot.models.some(m => m.name.toLowerCase().includes(lowerTerm));
                const matchesConcept = shoot.concepts.some(c => c.conceptName.toLowerCase().includes(lowerTerm));

                if (!matchesGroup && !matchesModel && !matchesConcept) return false;
            }

            return true;
        }).sort((a, b) => new Date(b.shootDate).getTime() - new Date(a.shootDate).getTime());
    }, [conceptShoots, filterType, startDate, endDate, searchTerm]);

    const handleEdit = (shoot: ConceptShoot) => {
        setEditingShoot(shoot);
        setIsAddModalOpen(true);
    };

    // --- NEW FUNCTION: Sync Concept Shoot Payments to Expenses ---
    const syncFinancials = (shoot: ConceptShoot) => {
        const shootDateStr = new Date(shoot.shootDate).toLocaleDateString('vi-VN');

        // 1. Sync Models
        shoot.models.forEach(model => {
            const expenseId = `exp-${model.id}`;
            const payId = `pay-${model.id}`;

            // Check if user entered a payment
            if (model.paidAmount && model.paidAmount > 0) {
                const existing = expenses.find(e => e.id === expenseId);
                if (existing) {
                    deleteExpense(expenseId);
                }

                const expenseData: Expense = {
                    id: expenseId,
                    date: shoot.shootDate,
                    amount: Number(model.hiringCost),
                    category: 'Chụp mẫu',
                    description: `Chi mẫu: ${model.name} (${shoot.conceptGroup} - ${shootDateStr})`,
                    payerId: model.payerId || user?.id || 0,
                    sourceId: shoot.id,
                    sourceType: 'ConceptShoot',
                    status: Number(model.paidAmount) >= Number(model.hiringCost) ? 'Đã thanh toán' : 'Thanh toán 1 phần',
                    totalAmount: Number(model.hiringCost),
                    paidAmount: Number(model.paidAmount),
                    remainingAmount: Math.max(0, Number(model.hiringCost) - Number(model.paidAmount)),
                    payments: [{
                        id: payId,
                        date: shoot.shootDate,
                        amount: Number(model.paidAmount),
                        method: model.paymentMethod || 'Chuyển khoản',
                        payerId: model.payerId || user?.id || 0,
                        notes: `Thanh toán chi phí mẫu ${model.name}`,
                        proofImageUrl: model.paymentProofUrl
                    }]
                };
                addExpense(expenseData);
            }
        });

        // 2. Sync Extra Expenses
        if (shoot.extraExpenses) {
            shoot.extraExpenses.forEach((item, idx) => {
                const uniqueId = `extra-${shoot.id}-${idx}`;
                const expenseId = `exp-${uniqueId}`;
                const payId = `pay-${uniqueId}`;

                if (item.paidAmount && item.paidAmount > 0) {
                    const existing = expenses.find(e => e.id === expenseId);
                    if (existing) {
                        deleteExpense(expenseId);
                    }

                    const expenseData: Expense = {
                        id: expenseId,
                        date: shoot.shootDate,
                        amount: Number(item.amount),
                        category: 'Chụp mẫu',
                        description: `Chi phí: ${item.description} (${shoot.conceptGroup} - ${shootDateStr})`,
                        payerId: item.payerId || user?.id || 0,
                        sourceId: shoot.id,
                        sourceType: 'ConceptShoot',
                        status: Number(item.paidAmount) >= Number(item.amount) ? 'Đã thanh toán' : 'Thanh toán 1 phần',
                        totalAmount: Number(item.amount),
                        paidAmount: Number(item.paidAmount),
                        remainingAmount: Math.max(0, Number(item.amount) - Number(item.paidAmount)),
                        payments: [{
                            id: payId,
                            date: shoot.shootDate,
                            amount: Number(item.paidAmount),
                            method: item.paymentMethod || 'Tiền mặt',
                            payerId: item.payerId || user?.id || 0,
                            notes: item.description,
                            proofImageUrl: item.paymentProofUrl
                        }]
                    };
                    addExpense(expenseData);
                }
            });
        }
    };

    const handleSave = (shootData: Omit<ConceptShoot, 'id'>) => {
        const newShootId = `SHOOT-${Date.now()}`;
        const newShoot: ConceptShoot = { ...shootData, id: newShootId };

        addConceptShoot(newShoot);
        syncFinancials(newShoot);
        notify('Tạo lịch mới', `Đã tạo lịch chụp ${newShoot.conceptGroup}`, 'Lịch chụp', 'success');
    };

    const handleUpdate = (shoot: ConceptShoot) => {
        updateConceptShoot(shoot);
        syncFinancials(shoot);
        notify('Cập nhật thành công', `Đã cập nhật lịch chụp ${shoot.conceptGroup}`, 'Lịch chụp', 'success');
    }

    // Helper to get expense status by aggregating all related expenses
    const getExpenseStatus = (shoot: ConceptShoot) => {
        const linkedExpenses = expenses.filter(e => e.sourceId === shoot.id && e.sourceType === 'ConceptShoot');

        if (linkedExpenses.length === 0) return null;

        const total = linkedExpenses.reduce((sum, e) => sum + e.totalAmount, 0);
        const paid = linkedExpenses.reduce((sum, e) => sum + e.paidAmount, 0);
        const remaining = Math.max(0, total - paid);

        let status = 'Chưa thanh toán';
        if (remaining <= 0 && total > 0) status = 'Đã thanh toán';
        else if (paid > 0) status = 'Thanh toán 1 phần';

        return {
            status,
            total,
            paid,
            remaining
        };
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {isAddModalOpen && (
                <AddConceptShootModal
                    isOpen={isAddModalOpen}
                    onClose={() => { setIsAddModalOpen(false); setEditingShoot(undefined); }}
                    onSave={editingShoot ? (shoot) => handleUpdate({ ...shoot, id: editingShoot.id } as ConceptShoot) : handleSave}
                    existingShoot={editingShoot}
                />
            )}

            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-app-primary">Lịch Chụp Mẫu & Concept</h2>
                    <p className="text-app-secondary text-sm">Quản lý các buổi chụp mẫu quảng cáo, update hình ảnh và chi phí liên quan.</p>
                </div>

                <div className="flex flex-col md:flex-row gap-3 w-full xl:w-auto">
                    {/* Filters */}
                    <div className="flex bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-1 shadow-sm">
                        <input
                            type="text"
                            placeholder="Tìm kiếm Concept, Mẫu..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="text-sm bg-transparent border-none focus:ring-0 px-2 w-48 text-gray-700 dark:text-gray-300"
                        />
                    </div>

                    <div className="flex items-center gap-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-1 shadow-sm">
                        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="text-xs bg-transparent border-none focus:ring-0 text-gray-600 dark:text-gray-300" />
                        <span className="text-gray-400">-</span>
                        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="text-xs bg-transparent border-none focus:ring-0 text-gray-600 dark:text-gray-300" />
                    </div>

                    <div className="flex bg-app-card border border-app rounded-lg p-1">
                        <button onClick={() => setFilterType('all')} className={`px-3 py-1.5 text-sm rounded-md transition-colors ${filterType === 'all' ? 'bg-blue-100 text-blue-700 font-bold' : 'text-app-secondary hover:bg-app-hover'}`}>Tất cả</button>
                        <button onClick={() => setFilterType('concept')} className={`px-3 py-1.5 text-sm rounded-md transition-colors ${filterType === 'concept' ? 'bg-blue-100 text-blue-700 font-bold' : 'text-app-secondary hover:bg-app-hover'}`}>Concept</button>
                        <button onClick={() => setFilterType('makeup')} className={`px-3 py-1.5 text-sm rounded-md transition-colors ${filterType === 'makeup' ? 'bg-blue-100 text-blue-700 font-bold' : 'text-app-secondary hover:bg-app-hover'}`}>Makeup</button>
                    </div>
                    {isDirector && (
                        <button
                            onClick={() => { setEditingShoot(undefined); setIsAddModalOpen(true); }}
                            className="bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white font-bold py-2 px-4 rounded-lg shadow-md transition-colors flex items-center gap-2 whitespace-nowrap"
                        >
                            <PlusIcon className="h-5 w-5" /> Tạo lịch
                        </button>
                    )}
                </div>
            </div>

            {filteredShoots.length === 0 ? (
                <div className="text-center py-20 bg-app-card rounded-lg border-2 border-dashed border-app">
                    <CameraIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-app-secondary">Chưa có lịch chụp mẫu nào.</p>
                    {isDirector && <button onClick={() => setIsAddModalOpen(true)} className="text-blue-600 hover:underline mt-2 text-sm">Tạo lịch ngay</button>}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {filteredShoots.map(shoot => {
                        const typeColor = shoot.type === 'makeup' ? 'bg-pink-100 text-pink-800' : 'bg-blue-100 text-blue-800';
                        const typeLabel = shoot.type === 'makeup' ? 'Mẫu Makeup' : 'Mẫu Concept';
                        const expenseInfo = getExpenseStatus(shoot);

                        return (
                            <div key={shoot.id} className="p-4 border border-app rounded-lg shadow-sm hover:shadow-md transition-shadow relative overflow-hidden bg-white dark:bg-gray-800 group cursor-pointer" onClick={() => handleEdit(shoot)}>
                                <div className={`absolute top-0 right-0 px-3 py-1 text-xs font-bold rounded-bl-lg ${typeColor}`}>
                                    {typeLabel}
                                </div>

                                <div className="mb-4 pr-16">
                                    <h4 className="font-bold text-lg text-app-primary truncate" title={shoot.conceptGroup}>{shoot.conceptGroup}</h4>
                                    <div className="flex items-center gap-2 text-sm text-app-secondary mt-1">
                                        <CalendarDaysIcon className="h-4 w-4" />
                                        <span>{new Date(shoot.shootDate).toLocaleDateString('vi-VN')}</span>
                                    </div>
                                    {/* Timeline Summary */}
                                    {shoot.concepts.length > 0 && (
                                        <div className="flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400 mt-1 font-mono">
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13a.75.75 0 00-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 000-1.5h-3.25V5z" clipRule="evenodd" />
                                            </svg>
                                            <span>
                                                {shoot.concepts.map(c => c.startTime).sort()[0]} - {shoot.concepts.map(c => c.endTime).sort().reverse()[0]} ({shoot.concepts.length} Concept)
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {/* Models Summary */}
                                <div className="mb-3 p-2 bg-gray-50 dark:bg-gray-900 rounded text-xs space-y-1">
                                    <p className="font-semibold text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1">
                                        <UserGroupIcon className="h-3 w-3" /> Mẫu ảnh:
                                    </p>
                                    <ul className="list-disc list-inside text-gray-600 dark:text-gray-400 pl-1">
                                        {shoot.models.map(m => (
                                            <li key={m.id}>{m.name} ({m.role === 'female_model' ? 'Nữ' : 'Nam'})</li>
                                        ))}
                                    </ul>
                                </div>

                                {/* Concepts & Costumes Quick View */}
                                <div className="space-y-2 mt-2">
                                    {shoot.concepts.slice(0, 2).map(c => (
                                        <div key={c.id} className="text-xs bg-app-bg px-2 py-1.5 rounded border border-app/50">
                                            <div className="flex justify-between items-center mb-1">
                                                <span className="font-bold text-app-primary truncate">{c.conceptName}</span>
                                                <span className="text-[10px] text-gray-500">{c.startTime}-{c.endTime}</span>
                                            </div>
                                            {/* Costume Codes */}
                                            {/* Costume Codes */}
                                            <div className="flex flex-wrap gap-1 mt-1">
                                                {Object.values(c.costumesByModel || {}).flat().map((item: any, i) => (
                                                    <div key={i} className="flex items-center gap-1 px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded border border-blue-100 dark:border-blue-800 max-w-full">
                                                        <span className="text-[10px] font-medium truncate max-w-[120px]" title={item.name}>{item.name || 'Sản phẩm'}</span>
                                                        <span className="text-[9px] text-blue-500 font-mono hidden sm:inline-block">#{item.itemId}</span>
                                                    </div>
                                                ))}
                                                {(!c.costumesByModel || Object.values(c.costumesByModel).flat().length === 0) && (
                                                    <span className="text-[10px] text-gray-400 italic">Chưa chọn đồ</span>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                    {shoot.concepts.length > 2 && <p className="text-[10px] text-center text-gray-400 italic font-medium pt-1">+ {shoot.concepts.length - 2} concept khác</p>}
                                </div>

                                {/* Financial Status Badge (Director Only) */}
                                {isDirector && expenseInfo && expenseInfo.total > 0 && (
                                    <div className="mt-3 pt-2 border-t border-dashed border-gray-300 dark:border-gray-700">
                                        <div className="flex justify-between items-center mb-1">
                                            <span className="font-bold text-gray-500 dark:text-gray-400 uppercase text-[10px]">Tổng chi phí</span>
                                            <span className="text-gray-800 dark:text-white font-bold">{expenseInfo.total.toLocaleString()} đ</span>
                                        </div>

                                        <div className="flex justify-between items-center">
                                            <span className={`text-[10px] px-2 py-0.5 rounded border font-bold ${expenseInfo.status === 'Đã thanh toán' ? 'bg-green-100 text-green-700 border-green-200' :
                                                expenseInfo.status === 'Thanh toán 1 phần' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
                                                    'bg-red-100 text-red-700 border-red-200'
                                                }`}>
                                                {expenseInfo.status}
                                            </span>
                                            {expenseInfo.remaining > 0 ? (
                                                <span className="text-[10px] text-red-500 font-bold">Nợ: {expenseInfo.remaining.toLocaleString()} đ</span>
                                            ) : (
                                                <span className="text-[10px] text-green-500 font-bold flex items-center gap-1"><CheckBadgeIcon className="h-3 w-3" /> Đủ</span>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default ConceptShoots;
