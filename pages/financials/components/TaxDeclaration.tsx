import React, { useState, useMemo, useEffect } from 'react';
import { useContracts } from '../../../contexts/AppContext';
import { useSettingsContext } from '../../../contexts/SettingsContext';
import * as XLSX from 'xlsx';

// --- Types ---
type FilterType = 'month' | 'quarter' | 'year';

interface TierRate {
    vat: number;
    pit: number;
}

interface TaxSector {
    id: string;
    name: string;
    isCustom: boolean;
    rates: {
        tier2: TierRate; // 500 Million - 3 Billion
        tier3: TierRate; // 3 Billion - 50 Billion
        tier4: TierRate; // > 50 Billion
    };
}

// Default Configuration
const DEFAULT_SECTORS: TaxSector[] = [
    {
        id: 'dv', name: 'Dịch vụ Nhiếp ảnh / Studio', isCustom: false,
        rates: {
            tier2: { vat: 5, pit: 2 },
            tier3: { vat: 5, pit: 2 },
            tier4: { vat: 5, pit: 2 }
        }
    },
    {
        id: 'pp', name: 'Phân phối, cung cấp hàng hóa', isCustom: false,
        rates: {
            tier2: { vat: 1, pit: 0.5 },
            tier3: { vat: 1, pit: 0.5 },
            tier4: { vat: 1, pit: 0.5 }
        }
    },
];

const TaxDeclaration: React.FC = () => {
    const { contracts } = useContracts();
    const { studioInfo } = useSettingsContext();
    const today = new Date();

    // --- Tab State ---
    const [activeTab, setActiveTab] = useState<'revenue' | 'invoice'>('revenue');

    // --- State ---
    const [filterType, setFilterType] = useState<FilterType>('month');
    const [month, setMonth] = useState(today.getMonth());
    const [quarter, setQuarter] = useState(Math.floor(today.getMonth() / 3));
    const [year, setYear] = useState(today.getFullYear());
    const [showConfig, setShowConfig] = useState(false);

    // Config Data
    const studioName = studioInfo?.name || 'SS STUDIO';
    const studioAddress = studioInfo?.address || 'Chưa cập nhật địa chỉ';
    const [taxId, setTaxId] = useState(studioInfo?.taxCode || '');
    const [signingDate, setSigningDate] = useState<string>(today.toISOString().split('T')[0]);

    // --- SECTOR MANAGEMENT ---
    const [sectors, setSectors] = useState<TaxSector[]>(() => {
        const saved = localStorage.getItem('custom_tax_sectors');
        return saved ? JSON.parse(saved) : DEFAULT_SECTORS;
    });
    const [selectedSectorId, setSelectedSectorId] = useState<string>('dv');

    // Edit/Add Mode
    const [isEditingSector, setIsEditingSector] = useState(false);
    const [editingSector, setEditingSector] = useState<TaxSector>({
        id: '', name: '', isCustom: true,
        rates: { tier2: { vat: 0, pit: 0 }, tier3: { vat: 0, pit: 0 }, tier4: { vat: 0, pit: 0 } }
    });

    // --- MANUAL INPUT ---
    const [useManualInput, setUseManualInput] = useState(false);
    const [manualRevenue, setManualRevenue] = useState<string>('');

    // --- INVOICE STATE ---
    const [invoices, setInvoices] = useState<any[]>(() => {
        const saved = localStorage.getItem('studio_invoices');
        return saved ? JSON.parse(saved) : [];
    });
    const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
    const [invoiceMonth, setInvoiceMonth] = useState(today.getMonth());
    const [invoiceYear, setInvoiceYear] = useState(today.getFullYear());
    const [invoiceFilter, setInvoiceFilter] = useState<'all' | 'invoiced' | 'uninvoiced'>('all');


    // Persist Sectors
    useEffect(() => {
        localStorage.setItem('custom_tax_sectors', JSON.stringify(sectors));
    }, [sectors]);

    useEffect(() => {
        if (studioInfo?.taxCode) setTaxId(studioInfo.taxCode);
    }, [studioInfo?.taxCode]);

    // Persist Invoices
    useEffect(() => {
        localStorage.setItem('studio_invoices', JSON.stringify(invoices));
    }, [invoices]);

    // --- INVOICE LOGIC ---
    const getNextInvoiceNumber = () => {
        const prefix = `HD${String(invoiceYear).slice(-2)}${String(invoiceMonth + 1).padStart(2, '0')}`;
        const existing = invoices.filter(inv => inv.number?.startsWith(prefix));
        const nextSeq = existing.length + 1;
        return `${prefix}-${String(nextSeq).padStart(3, '0')}`;
    };

    const handleCreateInvoice = (contractId: string) => {
        const c = contracts?.find(ct => ct.id === contractId);
        if (!c) return;
        const totalPaid = c.paymentHistory?.reduce((s: number, p: any) => s + (Number(p.amount) || 0), 0) || 0;
        const vatRate = activeSector?.rates?.tier2?.vat || 5;
        const preVat = Math.round(totalPaid / (1 + vatRate / 100));
        const vatAmount = totalPaid - preVat;
        // Get package name from contract items
        const mainItem = c.items?.[0];
        const pkgName = (mainItem?.item as any)?.name || 'Gói dịch vụ';
        const inv = {
            id: `inv_${Date.now()}`,
            number: getNextInvoiceNumber(),
            date: new Date().toISOString().split('T')[0],
            contractId: c.id,
            customerName: c.customerInfo?.name || 'Khách lẻ',
            customerAddress: c.customerInfo?.address || '',
            customerTaxId: '',
            description: `Dịch vụ chụp ảnh - HĐ SĐ.${c.id}`,
            packageName: pkgName,
            quantity: 1,
            unitPrice: preVat,
            vatRate,
            vatAmount,
            totalAmount: totalPaid,
            status: 'issued' as const,
        };
        setInvoices(prev => [...prev, inv]);
        setSelectedInvoice(inv);
    };

    const handleDeleteInvoice = (invId: string) => {
        if (!confirm('Xóa hóa đơn này?')) return;
        setInvoices(prev => prev.filter(i => i.id !== invId));
        if (selectedInvoice?.id === invId) setSelectedInvoice(null);
    };

    const filteredInvoices = useMemo(() => {
        return invoices.filter(inv => {
            const d = new Date(inv.date);
            return d.getMonth() === invoiceMonth && d.getFullYear() === invoiceYear;
        });
    }, [invoices, invoiceMonth, invoiceYear]);

    // Contracts available for invoicing (have payments, not yet invoiced)
    const invoiceableContracts = useMemo(() => {
        const invoicedIds = new Set(invoices.map(i => i.contractId));
        return (contracts || []).filter(c => {
            const hasPaid = (c.paymentHistory?.length || 0) > 0;
            return hasPaid && !invoicedIds.has(c.id);
        });
    }, [contracts, invoices]);

    // --- LOGIC: Sector Management ---
    const handleAddNewSector = () => {
        setEditingSector({
            id: `custom_${Date.now()}`,
            name: 'Nhóm ngành mới',
            isCustom: true,
            rates: { tier2: { vat: 0, pit: 0 }, tier3: { vat: 0, pit: 0 }, tier4: { vat: 0, pit: 0 } }
        });
        setIsEditingSector(true);
    };

    const handleSaveSector = () => {
        if (!editingSector.name.trim()) return alert("Vui lòng nhập tên nhóm ngành!");
        setSectors(prev => {
            const exists = prev.find(s => s.id === editingSector.id);
            if (exists) return prev.map(s => s.id === editingSector.id ? editingSector : s);
            return [...prev, editingSector];
        });
        setSelectedSectorId(editingSector.id);
        setIsEditingSector(false);
    };

    const handleDeleteSector = (id: string) => {
        if (!confirm("Bạn có chắc chắn muốn xóa nhóm này?")) return;
        setSectors(prev => prev.filter(s => s.id !== id));
        setSelectedSectorId(DEFAULT_SECTORS[0].id);
    };

    // --- LOGIC: Helpers ---
    const formatMoney = (n: number) => n.toLocaleString('vi-VN');
    const formatDate = (dateStr: string) => {
        const d = new Date(dateStr);
        return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
    };
    const getPeriodLabel = () => {
        if (filterType === 'month') return `Tháng ${month + 1} năm ${year}`;
        if (filterType === 'quarter') return `Quý ${quarter + 1} năm ${year}`;
        return `Năm ${year}`;
    };
    const getSigningDateParts = () => {
        const d = new Date(signingDate);
        return { d: d.getDate(), m: d.getMonth() + 1, y: d.getFullYear() };
    }

    // --- LOGIC: Data Retrieval ---
    // Set of contract IDs that have been invoiced (only these go into tax declaration)
    const invoicedContractIds = useMemo(() => new Set(invoices.map(i => i.contractId)), [invoices]);

    const systemAnnualRevenue = useMemo(() => {
        if (!contracts) return 0;
        const start = new Date(year, 0, 1);
        const end = new Date(year, 11, 31, 23, 59, 59);
        let total = 0;
        contracts.forEach(c => {
            if (!invoicedContractIds.has(c.id)) return; // Only invoiced contracts
            c.paymentHistory?.forEach(p => {
                const d = new Date(p.date);
                if (d >= start && d <= end) total += Number(p.amount) || 0;
            });
        });
        return total;
    }, [contracts, year, invoicedContractIds]);

    const filteredData = useMemo(() => {
        const start = new Date(year, 0, 1);
        const end = new Date(year, 11, 31);
        if (filterType === 'month') { start.setMonth(month, 1); end.setMonth(month + 1, 0); }
        else if (filterType === 'quarter') { start.setMonth(quarter * 3, 1); end.setMonth((quarter + 1) * 3, 0); }
        start.setHours(0, 0, 0, 0); end.setHours(23, 59, 59, 999);

        const items: { id: string, date: string, desc: string, amount: number, invoiceNumber?: string }[] = [];
        let viewTotal = 0;
        contracts?.forEach(c => {
            if (!invoicedContractIds.has(c.id)) return; // Only invoiced contracts
            const inv = invoices.find(i => i.contractId === c.id);
            c.paymentHistory?.forEach((p, idx) => {
                const d = new Date(p.date);
                if (!isNaN(d.getTime()) && d >= start && d <= end) {
                    const amount = Number(p.amount) || 0;
                    viewTotal += amount;
                    const pkgName = (c.items?.[0]?.item as any)?.name || '';
                    items.push({ id: `${c.id}.${idx + 1}`, date: p.date, desc: `HĐ SĐ.${c.id} - ${pkgName} (${c.customerInfo?.name || 'Khách lẻ'})`, amount, invoiceNumber: inv?.number });
                }
            });
        });
        return { items: items.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()), total: viewTotal };
    }, [contracts, filterType, month, quarter, year, invoicedContractIds, invoices]);

    // --- LOGIC: PROGRESSIVE CALCULATION ---
    const activeSector = sectors.find(s => s.id === selectedSectorId) || DEFAULT_SECTORS[0];

    const taxCalculation = useMemo(() => {
        const annualRevenue = useManualInput ? (Number(manualRevenue) || 0) : systemAnnualRevenue;

        const TIER1_LIMIT = 500_000_000;      // 0 - 500M
        const TIER2_LIMIT = 3_000_000_000;    // 3B
        const TIER3_LIMIT = 50_000_000_000;   // 50B

        let remaining = annualRevenue;
        const breakdown = [];
        let totalVat = 0;
        let totalPit = 0;

        // Tier 1
        const tier1Amount = Math.min(remaining, TIER1_LIMIT);
        if (tier1Amount > 0) breakdown.push({ tier: 'Dưới 500tr (Miễn)', amount: tier1Amount, vatRate: 0, pitRate: 0, vat: 0, pit: 0 });
        remaining = Math.max(0, remaining - tier1Amount);

        // Tier 2
        if (remaining > 0) {
            const tier2Max = TIER2_LIMIT - TIER1_LIMIT;
            const tier2Amount = Math.min(remaining, tier2Max);
            const vat = Math.round(tier2Amount * (activeSector.rates.tier2.vat / 100));
            const pit = Math.round(tier2Amount * (activeSector.rates.tier2.pit / 100));
            breakdown.push({ tier: `500tr - 3 tỷ (${activeSector.rates.tier2.vat}%/${activeSector.rates.tier2.pit}%)`, amount: tier2Amount, vatRate: activeSector.rates.tier2.vat, pitRate: activeSector.rates.tier2.pit, vat, pit });
            totalVat += vat; totalPit += pit;
            remaining = Math.max(0, remaining - tier2Amount);
        }

        // Tier 3
        if (remaining > 0) {
            const tier3Max = TIER3_LIMIT - TIER2_LIMIT;
            const tier3Amount = Math.min(remaining, tier3Max);
            const vat = Math.round(tier3Amount * (activeSector.rates.tier3.vat / 100));
            const pit = Math.round(tier3Amount * (activeSector.rates.tier3.pit / 100));
            breakdown.push({ tier: `3 tỷ - 50 tỷ (${activeSector.rates.tier3.vat}%/${activeSector.rates.tier3.pit}%)`, amount: tier3Amount, vatRate: activeSector.rates.tier3.vat, pitRate: activeSector.rates.tier3.pit, vat, pit });
            totalVat += vat; totalPit += pit;
            remaining = Math.max(0, remaining - tier3Amount);
        }

        // Tier 4
        if (remaining > 0) {
            const tier4Amount = remaining;
            const vat = Math.round(tier4Amount * (activeSector.rates.tier4.vat / 100));
            const pit = Math.round(tier4Amount * (activeSector.rates.tier4.pit / 100));
            breakdown.push({ tier: `Trên 50 tỷ (${activeSector.rates.tier4.vat}%/${activeSector.rates.tier4.pit}%)`, amount: tier4Amount, vatRate: activeSector.rates.tier4.vat, pitRate: activeSector.rates.tier4.pit, vat, pit });
            totalVat += vat; totalPit += pit;
        }

        return { annualRevenue, breakdown, totalVat, totalPit };
    }, [systemAnnualRevenue, useManualInput, manualRevenue, activeSector]);

    // --- Printing ---
    const handlePrint = () => window.print();
    const handleDownloadPDF = async () => {
        try {
            // @ts-ignore
            const module = await import('html2pdf.js');
            const html2pdf = module.default || module;
            const element = document.querySelector('.print-container');
            if (!element) return;
            const opt = { margin: 5, filename: `SoDoanhThu_${filterType}_${year}.pdf`, image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2, useCORS: true, logging: false }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } };
            html2pdf().set(opt).from(element).save();
        } catch (error) { alert("Lỗi tải thư viện PDF."); }
    };

    return (
        <div className="space-y-6 animate-fade-in font-sans">
            <style>
                {`
                @import url('https://fonts.googleapis.com/css2?family=Times+New+Roman:wght@400;700&display=swap');
                .font-times { font-family: "Times New Roman", Times, serif; }
                .A4-page { width: 210mm; min-height: 297mm; padding: 10mm 15mm; margin: 0 auto 20mm auto; background: white; box-shadow: 0 4px 6px rgba(0,0,0,0.1); border: 1px solid #e5e7eb; position: relative; page-break-after: always; box-sizing: border-box; color: black; }
                .report-table { width: 100%; border-collapse: collapse; font-size: 13px; font-family: "Times New Roman", Times, serif; }
                .report-table th, .report-table td { border: 1px solid black; padding: 5px 8px; vertical-align: middle; }
                .report-table th { text-align: center; font-weight: bold; background-color: #f3f4f6; }
                .report-header { text-align: left; }
                .blue-text { color: #0044cc; } 
                @media print {
                    .print-container { position: absolute; left: 0; top: 0; width: 100%; margin: 0; }
                    .no-print { display: none !important; }
                    @page { size: A4; margin: 0; }
                    body { background: white; }
                }
                `}
            </style>

            {/* --- TAB NAVIGATION --- */}
            <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1 no-print">
                <button onClick={() => setActiveTab('revenue')} className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-bold transition-all ${activeTab === 'revenue' ? 'bg-white dark:bg-gray-700 text-blue-700 dark:text-blue-300 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                    📊 Sổ Doanh Thu & Thuế
                </button>
                <button onClick={() => setActiveTab('invoice')} className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-bold transition-all ${activeTab === 'invoice' ? 'bg-white dark:bg-gray-700 text-green-700 dark:text-green-300 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                    🧾 Hóa Đơn Bán Hàng ({invoices.length})
                </button>
            </div>

            {activeTab === 'revenue' && (<>
                {/* --- CONFIG BAR --- */}
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 flex flex-col gap-4 no-print">
                    <div className="flex justify-between items-center">
                        <div className="flex gap-4 items-center">
                            <span className="font-bold text-gray-700">KỲ KÊ KHAI:</span>
                            <select value={filterType} onChange={(e) => setFilterType(e.target.value as FilterType)} className="bg-gray-50 border p-2 rounded text-black font-medium">
                                <option value="month">Tháng</option><option value="quarter">Quý</option><option value="year">Năm</option>
                            </select>
                            <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="bg-gray-50 border p-2 rounded text-black font-bold text-blue-600">
                                {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i).map(y => <option key={y} value={y}>Năm {y}</option>)}
                            </select>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => setShowConfig(!showConfig)} className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 font-medium">⚙️ Cấu hình</button>
                            <button onClick={handleDownloadPDF} className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 font-medium">⬇ PDF</button>
                            <button onClick={handlePrint} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium">🖨 In</button>
                        </div>
                    </div>

                    {/* --- CONFIG MODAL --- */}
                    {showConfig && (
                        <div className="bg-gray-50 border border-gray-200 p-4 rounded-lg mt-2 animate-fade-in text-gray-800">
                            <div className="flex justify-between items-center mb-4 border-b pb-2">
                                <h3 className="font-bold text-lg text-blue-800">⚙️ Cấu hình Nhóm ngành</h3>
                                <button onClick={() => setShowConfig(false)} className="text-red-500 font-bold hover:bg-red-50 px-2 rounded">✖ ĐÓNG</button>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div>
                                    <h4 className="font-bold text-sm text-gray-600 uppercase mb-2">1. Chọn Nhóm Ngành</h4>
                                    <div className="flex gap-2 mb-4">
                                        <select value={selectedSectorId} onChange={(e) => { setSelectedSectorId(e.target.value); setIsEditingSector(false); }} className="flex-1 border p-2 rounded bg-white font-medium shadow-sm" disabled={isEditingSector}>
                                            {sectors.map(s => <option key={s.id} value={s.id}>{s.name} {s.isCustom ? '(Custom)' : ''}</option>)}
                                        </select>
                                        <button onClick={handleAddNewSector} disabled={isEditingSector} className="bg-green-600 text-white px-3 rounded hover:bg-green-700 font-bold">+</button>
                                        {activeSector.isCustom && !isEditingSector && <button onClick={() => { setEditingSector(activeSector); setIsEditingSector(true); }} className="bg-yellow-500 text-white px-3 rounded hover:bg-yellow-600">✏</button>}
                                        {activeSector.isCustom && !isEditingSector && <button onClick={() => handleDeleteSector(activeSector.id)} className="bg-red-500 text-white px-3 rounded hover:bg-red-600">🗑</button>}
                                    </div>
                                    {isEditingSector && (
                                        <div className="bg-white p-4 rounded border border-blue-200 shadow-md">
                                            <div className="mb-3">
                                                <label className="block text-xs font-bold text-gray-500 mb-1">TÊN NHÓM</label>
                                                <input type="text" value={editingSector.name} onChange={(e) => setEditingSector({ ...editingSector, name: e.target.value })} className="w-full border p-2 rounded font-bold" />
                                            </div>
                                            <div className="space-y-2">
                                                <div className="flex gap-2 items-center"><span className="w-24 text-xs font-bold">500Tr-3Tỷ:</span><input type="number" placeholder="VAT%" value={editingSector.rates.tier2.vat} onChange={(e) => setEditingSector({ ...editingSector, rates: { ...editingSector.rates, tier2: { ...editingSector.rates.tier2, vat: Number(e.target.value) } } })} className="w-16 border text-center" /><input type="number" placeholder="TNCN%" value={editingSector.rates.tier2.pit} onChange={(e) => setEditingSector({ ...editingSector, rates: { ...editingSector.rates, tier2: { ...editingSector.rates.tier2, pit: Number(e.target.value) } } })} className="w-16 border text-center" /></div>
                                                <div className="flex gap-2 items-center"><span className="w-24 text-xs font-bold">3Tỷ-50Tỷ:</span><input type="number" placeholder="VAT%" value={editingSector.rates.tier3.vat} onChange={(e) => setEditingSector({ ...editingSector, rates: { ...editingSector.rates, tier3: { ...editingSector.rates.tier3, vat: Number(e.target.value) } } })} className="w-16 border text-center" /><input type="number" placeholder="TNCN%" value={editingSector.rates.tier3.pit} onChange={(e) => setEditingSector({ ...editingSector, rates: { ...editingSector.rates, tier3: { ...editingSector.rates.tier3, pit: Number(e.target.value) } } })} className="w-16 border text-center" /></div>
                                                <div className="flex gap-2 items-center"><span className="w-24 text-xs font-bold">Trên 50Tỷ:</span><input type="number" placeholder="VAT%" value={editingSector.rates.tier4.vat} onChange={(e) => setEditingSector({ ...editingSector, rates: { ...editingSector.rates, tier4: { ...editingSector.rates.tier4, vat: Number(e.target.value) } } })} className="w-16 border text-center" /><input type="number" placeholder="TNCN%" value={editingSector.rates.tier4.pit} onChange={(e) => setEditingSector({ ...editingSector, rates: { ...editingSector.rates, tier4: { ...editingSector.rates.tier4, pit: Number(e.target.value) } } })} className="w-16 border text-center" /></div>
                                            </div>
                                            <div className="flex justify-end gap-2 mt-2"><button onClick={() => setIsEditingSector(false)} className="px-2 py-1 bg-gray-200 rounded">Hủy</button><button onClick={handleSaveSector} className="px-2 py-1 bg-blue-600 text-white rounded">Lưu</button></div>
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <h4 className="font-bold text-sm text-gray-600 uppercase mb-2">2. Dữ liệu đầu vào</h4>
                                    <div className="bg-white p-4 rounded shadow-sm border space-y-2">
                                        <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={useManualInput} onChange={(e) => setUseManualInput(e.target.checked)} /><span className="font-bold text-sm">Nhập doanh thu bằng tay</span></label>
                                        {useManualInput ? <input type="number" value={manualRevenue} onChange={(e) => setManualRevenue(e.target.value)} className="w-full text-lg font-bold border-b border-blue-500 outline-none" placeholder="Nhập doanh thu năm..." />
                                            : <div className="text-lg font-bold">{formatMoney(systemAnnualRevenue)} đ (Từ hợp đồng)</div>}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* --- REPORT LAYOUT (S2a-HKD) --- */}
                <div className="print-container flex flex-col items-center pt-8 pb-8 font-times text-black">
                    <div className="A4-page">
                        {/* Header */}
                        <div className="mb-6 relative">
                            <div className="flex justify-between">
                                <div className="w-3/4">
                                    <p className="font-bold uppercase text-[14px] mb-1">HỘ, CÁ NHÂN KINH DOANH: {studioName.toUpperCase()}</p>
                                    <p className="text-[13px] mb-1">Địa chỉ: {studioAddress}</p>
                                    <p className="text-[13px]">Mã số thuế: {taxId || '...........................................'}</p>
                                </div>
                                <div className="w-1/4 text-right">
                                    <p className="italic text-[12px]">Mẫu số S2a-HKD</p>
                                </div>
                            </div>

                            <div className="text-center mt-6">
                                <h1 className="text-[18px] font-bold uppercase mb-1">SỔ DOANH THU BÁN HÀNG HÓA, DỊCH VỤ</h1>
                                <p className="text-[13px] mb-1">Địa điểm kinh doanh: {studioAddress}</p>
                                <p className="text-[13px] italic">Kỳ kê khai: {getPeriodLabel()}</p>
                            </div>
                            <div className="text-right text-[12px] italic mt-2">Đơn vị tính: Đồng Việt Nam</div>
                        </div>

                        {/* Table */}
                        <table className="report-table mb-4">
                            <thead>
                                <tr>
                                    <th colSpan={2} style={{ width: '25%' }}>Chứng từ</th>
                                    <th rowSpan={2} style={{ width: '55%' }}>Diễn giải</th>
                                    <th rowSpan={2} style={{ width: '20%' }}>Số tiền</th>
                                </tr>
                                <tr>
                                    <th style={{ width: '8%' }}>Số hiệu</th>
                                    <th style={{ width: '17%' }}>Ngày tháng</th>
                                </tr>
                            </thead>
                            <tbody>
                                {/* Group 1 Header */}
                                <tr>
                                    <td colSpan={4} className="font-bold bg-white" style={{ paddingLeft: '5px' }}>
                                        1. Ngành nghề: {activeSector.name}
                                    </td>
                                </tr>

                                {/* Items */}
                                {filteredData.items.slice(0, 15).map((item, idx) => (
                                    <tr key={item.id}>
                                        <td className="text-center">{idx + 1}</td>
                                        <td className="text-center">{formatDate(item.date)}</td>
                                        <td>{item.desc}</td>
                                        <td className="text-right">{formatMoney(item.amount).replace(' đ', '')}</td>
                                    </tr>
                                ))}
                                {filteredData.items.length === 0 && !useManualInput && <tr><td colSpan={4} className="text-center italic text-gray-400 py-6">Không có phát sinh doanh thu</td></tr>}

                                {/* Total 1 */}
                                <tr className="font-bold">
                                    <td colSpan={3} className="text-right">Tổng cộng (1)</td>
                                    <td className="text-right">{formatMoney(taxCalculation.annualRevenue).replace(' đ', '')}</td>
                                </tr>

                                {/* Taxes Breakdown (Progressive) - Injected as Rows */}
                                {taxCalculation.breakdown.length > 0 ? (
                                    taxCalculation.breakdown.map((tier, idx) => (
                                        <React.Fragment key={idx}>
                                            <tr className="italic text-gray-600">
                                                <td colSpan={3} className="text-right text-[12px]" style={{ borderRight: 'none' }}>
                                                    Thuế GTGT ({tier.tier})
                                                </td>
                                                <td className="text-right text-[12px]">{formatMoney(tier.vat).replace(' đ', '')}</td>
                                            </tr>
                                            <tr className="italic text-gray-600">
                                                <td colSpan={3} className="text-right text-[12px]" style={{ borderRight: 'none' }}>
                                                    Thuế TNCN ({tier.tier})
                                                </td>
                                                <td className="text-right text-[12px]">{formatMoney(tier.pit).replace(' đ', '')}</td>
                                            </tr>
                                        </React.Fragment>
                                    ))
                                ) : (
                                    <>
                                        <tr><td colSpan={3} className="text-right">Thuế GTGT</td><td className="text-right">0</td></tr>
                                        <tr><td colSpan={3} className="text-right">Thuế TNCN</td><td className="text-right">0</td></tr>
                                    </>
                                )}

                                {/* Group 2 (Empty) */}
                                <tr>
                                    <td colSpan={4} className="font-bold bg-white" style={{ paddingLeft: '5px' }}>
                                        2. Ngành nghề khác (Không có)
                                    </td>
                                </tr>
                                <tr className="font-bold">
                                    <td colSpan={3} className="text-right">Tổng cộng (2)</td>
                                    <td className="text-right">0</td>
                                </tr>

                                {/* Final Summary (Blue) */}
                                <tr className="blue-text font-bold" style={{ backgroundColor: '#eef6ff' }}>
                                    <td colSpan={3} className="text-right uppercase">TỔNG SỐ THUẾ GTGT PHẢI NỘP</td>
                                    <td className="text-right">{formatMoney(taxCalculation.totalVat).replace(' đ', '')}</td>
                                </tr>
                                <tr className="blue-text font-bold" style={{ backgroundColor: '#eef6ff' }}>
                                    <td colSpan={3} className="text-right uppercase">TỔNG SỐ THUẾ TNCN PHẢI NỘP</td>
                                    <td className="text-right">{formatMoney(taxCalculation.totalPit).replace(' đ', '')}</td>
                                </tr>

                            </tbody>
                        </table>

                        {/* Footer Signature */}
                        <div className="flex justify-end mt-8">
                            <div className="text-center" style={{ width: '250px' }}>
                                <p className="italic text-[13px] mb-1">
                                    Ngày {getSigningDateParts().d} tháng {getSigningDateParts().m} năm {getSigningDateParts().y}
                                </p>
                                <p className="font-bold uppercase text-[13px]">NGƯỜI ĐẠI DIỆN HỘ KINH DOANH</p>
                                <p className="italic text-[12px] mb-12">(Ký, ghi rõ họ tên)</p>
                                <p className="font-bold text-[14px] uppercase">{studioName}</p>
                            </div>
                        </div>

                    </div>
                </div>
            </>)}

            {activeTab === 'invoice' && (
                <div className="space-y-4 animate-fade-in">
                    {/* Invoice Controls */}
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                        <div className="flex justify-between items-center mb-4">
                            <div className="flex gap-3 items-center">
                                <span className="font-bold text-gray-700 dark:text-gray-300">KỲ:</span>
                                <select value={invoiceMonth} onChange={e => setInvoiceMonth(Number(e.target.value))} className="bg-gray-50 dark:bg-gray-700 border p-2 rounded text-sm font-medium">
                                    {Array.from({ length: 12 }, (_, i) => i).map(m => <option key={m} value={m}>Tháng {m + 1}</option>)}
                                </select>
                                <select value={invoiceYear} onChange={e => setInvoiceYear(Number(e.target.value))} className="bg-gray-50 dark:bg-gray-700 border p-2 rounded text-sm font-bold text-blue-600">
                                    {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i).map(y => <option key={y} value={y}>{y}</option>)}
                                </select>
                            </div>
                            <div className="flex gap-2 items-center">
                                {invoiceableContracts.length > 0 && (
                                    <select onChange={e => { if (e.target.value) handleCreateInvoice(e.target.value); e.target.value = ''; }} className="bg-green-50 border-green-300 border p-2 rounded text-sm font-medium text-green-700" defaultValue="">
                                        <option value="" disabled>+ Tạo HĐ từ hợp đồng...</option>
                                        {invoiceableContracts.map(c => <option key={c.id} value={c.id}>HĐ {c.id} - {c.customerInfo?.name || 'Khách lẻ'}</option>)}
                                    </select>
                                )}
                                <button onClick={() => {
                                    const ws = XLSX.utils.json_to_sheet(filteredInvoices.map(inv => ({
                                        'Số HĐ': inv.number, 'Ngày': inv.date, 'Khách hàng': inv.customerName,
                                        'Mô tả': inv.description, 'Trước thuế': inv.unitPrice,
                                        'Thuế GTGT': inv.vatAmount, 'Tổng': inv.totalAmount
                                    })));
                                    const wb = XLSX.utils.book_new();
                                    XLSX.utils.book_append_sheet(wb, ws, 'HoaDon');
                                    XLSX.writeFile(wb, `BangKe_HoaDon_T${invoiceMonth + 1}_${invoiceYear}.xlsx`);
                                }} className="px-3 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 text-sm font-medium">📥 Excel</button>
                            </div>
                        </div>

                        {/* Invoice Statistics Summary Bar */}
                        {(() => {
                            const invoicedIds = new Set(invoices.map(i => i.contractId));
                            const contractsWithPayment = (contracts || []).filter(c => (c.paymentHistory?.length || 0) > 0);
                            const totalContracts = contractsWithPayment.length;
                            const invoicedCount = contractsWithPayment.filter(c => invoicedIds.has(c.id)).length;
                            const uninvoicedCount = totalContracts - invoicedCount;
                            return (
                                <div className="grid grid-cols-3 gap-3 mb-4">
                                    <button
                                        onClick={() => setInvoiceFilter('all')}
                                        className={`p-3 rounded-lg border text-center transition-all ${invoiceFilter === 'all'
                                            ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-400 ring-2 ring-blue-300'
                                            : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600'
                                            }`}
                                    >
                                        <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{totalContracts}</div>
                                        <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">📊 Tổng HĐ có TT</div>
                                    </button>
                                    <button
                                        onClick={() => setInvoiceFilter('invoiced')}
                                        className={`p-3 rounded-lg border text-center transition-all ${invoiceFilter === 'invoiced'
                                            ? 'bg-green-50 dark:bg-green-900/30 border-green-400 ring-2 ring-green-300'
                                            : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600'
                                            }`}
                                    >
                                        <div className="text-2xl font-bold text-green-600 dark:text-green-400">{invoicedCount}</div>
                                        <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">✅ Đã xuất HĐ</div>
                                    </button>
                                    <button
                                        onClick={() => setInvoiceFilter('uninvoiced')}
                                        className={`p-3 rounded-lg border text-center transition-all ${invoiceFilter === 'uninvoiced'
                                            ? 'bg-amber-50 dark:bg-amber-900/30 border-amber-400 ring-2 ring-amber-300'
                                            : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600'
                                            }`}
                                    >
                                        <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">{uninvoicedCount}</div>
                                        <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">⏳ Chưa xuất HĐ</div>
                                    </button>
                                </div>
                            );
                        })()}

                        {/* Uninvoiced Contracts List (shown when filter = uninvoiced) */}
                        {invoiceFilter === 'uninvoiced' && invoiceableContracts.length > 0 && (
                            <div className="mb-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-lg p-3">
                                <h4 className="font-bold text-amber-700 dark:text-amber-400 text-sm mb-2">📋 Danh sách HĐ chưa xuất hóa đơn</h4>
                                <div className="space-y-1 max-h-48 overflow-y-auto">
                                    {invoiceableContracts.map(c => (
                                        <div key={c.id} className="flex items-center justify-between bg-white dark:bg-gray-800 px-3 py-2 rounded border border-amber-100 dark:border-gray-700">
                                            <div>
                                                <span className="font-medium text-sm text-gray-800 dark:text-gray-200">HĐ {c.id}</span>
                                                <span className="text-xs text-gray-500 ml-2">{c.customerInfo?.name || 'Khách lẻ'}</span>
                                                <span className="text-xs text-green-600 ml-2 font-medium">
                                                    {(c.paymentHistory?.reduce((s: number, p: any) => s + (Number(p.amount) || 0), 0) || 0).toLocaleString('vi-VN')} đ
                                                </span>
                                            </div>
                                            <button
                                                onClick={() => handleCreateInvoice(c.id)}
                                                className="text-xs bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700 font-medium"
                                            >+ Xuất HĐ</button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {invoiceFilter === 'uninvoiced' && invoiceableContracts.length === 0 && (
                            <div className="mb-4 text-center py-4 text-green-600 font-medium bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-700">
                                ✅ Tất cả hợp đồng đã được xuất hóa đơn!
                            </div>
                        )}

                        {/* Invoice Table */}
                        <div className="overflow-auto rounded-lg border border-gray-200 dark:border-gray-700">
                            <table className="w-full text-sm">
                                <thead className="bg-gray-50 dark:bg-gray-700 text-[10px] uppercase text-gray-500 font-bold">
                                    <tr>
                                        <th className="px-3 py-2 text-left">Số HĐ</th>
                                        <th className="px-3 py-2 text-left">Ngày</th>
                                        <th className="px-3 py-2 text-left">Khách hàng</th>
                                        <th className="px-3 py-2 text-left">Mô tả</th>
                                        <th className="px-3 py-2 text-right">Trước thuế</th>
                                        <th className="px-3 py-2 text-right">VAT</th>
                                        <th className="px-3 py-2 text-right">Tổng</th>
                                        <th className="px-3 py-2 text-center">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                    {filteredInvoices.length === 0 && <tr><td colSpan={8} className="text-center py-8 text-gray-400 italic">Chưa có hóa đơn nào trong kỳ này</td></tr>}
                                    {filteredInvoices.map(inv => (
                                        <tr key={inv.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                            <td className="px-3 py-2 font-bold text-blue-600">{inv.number}</td>
                                            <td className="px-3 py-2">{formatDate(inv.date)}</td>
                                            <td className="px-3 py-2 font-medium">{inv.customerName}</td>
                                            <td className="px-3 py-2 text-gray-500 text-xs">{inv.description}</td>
                                            <td className="px-3 py-2 text-right">{formatMoney(inv.unitPrice)}</td>
                                            <td className="px-3 py-2 text-right text-red-500">{formatMoney(inv.vatAmount)}</td>
                                            <td className="px-3 py-2 text-right font-bold">{formatMoney(inv.totalAmount)}</td>
                                            <td className="px-3 py-2 text-center">
                                                <button onClick={() => setSelectedInvoice(inv)} className="text-blue-500 hover:text-blue-700 mr-2" title="Xem">👁</button>
                                                <button onClick={() => handleDeleteInvoice(inv.id)} className="text-red-400 hover:text-red-600" title="Xóa">🗑</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                                {filteredInvoices.length > 0 && <tfoot className="bg-gray-50 dark:bg-gray-700 font-bold">
                                    <tr>
                                        <td colSpan={4} className="px-3 py-2 text-right">TỔNG CỘNG</td>
                                        <td className="px-3 py-2 text-right">{formatMoney(filteredInvoices.reduce((s, i) => s + i.unitPrice, 0))}</td>
                                        <td className="px-3 py-2 text-right text-red-500">{formatMoney(filteredInvoices.reduce((s, i) => s + i.vatAmount, 0))}</td>
                                        <td className="px-3 py-2 text-right">{formatMoney(filteredInvoices.reduce((s, i) => s + i.totalAmount, 0))}</td>
                                        <td></td>
                                    </tr>
                                </tfoot>}
                            </table>
                        </div>
                    </div>

                    {/* Invoice Detail Modal */}
                    {selectedInvoice && (() => {
                        const contract = (contracts || []).find(c => c.id === selectedInvoice.contractId);
                        const totalPaid = contract?.paymentHistory?.reduce((s: number, p: any) => s + (Number(p.amount) || 0), 0) || 0;
                        const remaining = selectedInvoice.totalAmount - totalPaid;
                        const paymentHistory = contract?.paymentHistory || [];
                        const contractItems = contract?.items || [];
                        return (
                            <div className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center pt-6 overflow-y-auto" onClick={() => setSelectedInvoice(null)}>
                                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-[600px] w-full mx-4 mb-8" onClick={e => e.stopPropagation()}>
                                    {/* Header */}
                                    <div className="flex justify-between items-start p-5 border-b border-gray-200 dark:border-gray-700">
                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">Phương thức thanh toán</p>
                                            <h3 className="font-bold text-lg text-gray-800 dark:text-white">Chi Tiết Hóa Đơn</h3>
                                        </div>
                                        <div className="flex gap-2 items-center">
                                            <button onClick={async () => {
                                                try {
                                                    // @ts-ignore
                                                    const mod = await import('html2pdf.js');
                                                    const html2pdf = mod.default || mod;
                                                    const el = document.getElementById('invoice-preview');
                                                    if (!el) return;
                                                    (html2pdf as any)().set({ margin: 5, filename: `HoaDon_${selectedInvoice.number}.pdf`, image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2 }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } }).from(el).save();
                                                } catch { alert('Lỗi tải thư viện PDF.'); }
                                            }} className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-200 border border-blue-200">Xem Trước</button>
                                            <button onClick={() => window.print()} className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 border border-gray-200">In</button>
                                            <button onClick={() => setSelectedInvoice(null)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 text-lg">✕</button>
                                        </div>
                                    </div>

                                    <div id="invoice-preview" className="p-5 space-y-4">
                                        {/* Customer Info */}
                                        <div className="space-y-2 text-sm">
                                            <div>
                                                <span className="text-gray-500 dark:text-gray-400">Khách hàng:</span>
                                                <span className="ml-2 font-bold text-gray-800 dark:text-white">{selectedInvoice.customerName}</span>
                                            </div>
                                            {selectedInvoice.customerAddress && (
                                                <div>
                                                    <span className="text-gray-500 dark:text-gray-400">Địa chỉ:</span>
                                                    <span className="ml-2 text-gray-700 dark:text-gray-300">{selectedInvoice.customerAddress || 'Chưa cập nhật'}</span>
                                                </div>
                                            )}
                                            <div>
                                                <span className="text-gray-500 dark:text-gray-400">Số hóa đơn:</span>
                                                <span className="ml-2 font-bold text-blue-600">{selectedInvoice.number}</span>
                                            </div>
                                            <div>
                                                <span className="text-gray-500 dark:text-gray-400">Ngày xuất:</span>
                                                <span className="ml-2 text-gray-700 dark:text-gray-300">{formatDate(selectedInvoice.date)}</span>
                                            </div>
                                        </div>

                                        {/* Product Table */}
                                        <div>
                                            <h4 className="font-bold text-sm text-gray-600 dark:text-gray-400 mb-2 flex items-center gap-1">📦 CHI TIẾT SẢN PHẨM</h4>
                                            <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                                                <table className="w-full text-sm">
                                                    <thead className="bg-gray-50 dark:bg-gray-700">
                                                        <tr className="text-xs text-gray-500 dark:text-gray-400 uppercase">
                                                            <th className="px-3 py-2 text-left w-10">STT</th>
                                                            <th className="px-3 py-2 text-left">Tên Sản Phẩm</th>
                                                            <th className="px-3 py-2 text-center w-16">SL</th>
                                                            <th className="px-3 py-2 text-right w-28">Đơn Giá</th>
                                                            <th className="px-3 py-2 text-right w-28">Thành Tiền</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                                        {contractItems.length > 0 ? contractItems.map((item: any, idx: number) => {
                                                            const name = item?.item?.name || item?.name || selectedInvoice.packageName || 'Dịch vụ';
                                                            const qty = item?.quantity || 1;
                                                            const price = item?.negotiatedPrice || item?.item?.price || selectedInvoice.unitPrice;
                                                            return (
                                                                <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                                                    <td className="px-3 py-3 text-center text-gray-500">{idx + 1}</td>
                                                                    <td className="px-3 py-3 font-medium text-gray-800 dark:text-white">{name}</td>
                                                                    <td className="px-3 py-3 text-center">{qty}</td>
                                                                    <td className="px-3 py-3 text-right">{formatMoney(price)} đ</td>
                                                                    <td className="px-3 py-3 text-right font-medium">{formatMoney(price * qty)} đ</td>
                                                                </tr>
                                                            );
                                                        }) : (
                                                            <tr>
                                                                <td className="px-3 py-3 text-center text-gray-500">1</td>
                                                                <td className="px-3 py-3 font-medium text-gray-800 dark:text-white">{selectedInvoice.description}<br /><span className="text-xs text-gray-500 italic">{selectedInvoice.packageName}</span></td>
                                                                <td className="px-3 py-3 text-center">1</td>
                                                                <td className="px-3 py-3 text-right">{formatMoney(selectedInvoice.unitPrice)} đ</td>
                                                                <td className="px-3 py-3 text-right font-medium">{formatMoney(selectedInvoice.unitPrice)} đ</td>
                                                            </tr>
                                                        )}
                                                    </tbody>
                                                    <tfoot className="bg-gray-50 dark:bg-gray-700">
                                                        <tr className="font-bold">
                                                            <td colSpan={4} className="px-3 py-2 text-right text-gray-600 dark:text-gray-300">Tổng:</td>
                                                            <td className="px-3 py-2 text-right font-bold text-gray-800 dark:text-white">{formatMoney(selectedInvoice.unitPrice)} đ</td>
                                                        </tr>
                                                    </tfoot>
                                                </table>
                                            </div>
                                        </div>

                                        {/* Summary */}
                                        <div className="space-y-2 text-sm border-t border-gray-200 dark:border-gray-700 pt-3">
                                            <div className="flex justify-between">
                                                <span className="text-gray-500 dark:text-gray-400">Tạm tính (chưa VAT):</span>
                                                <span className="font-medium text-gray-700 dark:text-gray-300">{formatMoney(selectedInvoice.unitPrice)} đ</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-500 dark:text-gray-400">Thuế GTGT ({selectedInvoice.vatRate}%):</span>
                                                <span className="font-medium text-gray-700 dark:text-gray-300">{formatMoney(selectedInvoice.vatAmount)} đ</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-500 dark:text-gray-400">Tổng tiền hàng:</span>
                                                <span className="font-medium text-gray-700 dark:text-gray-300">{formatMoney(selectedInvoice.totalAmount)} đ</span>
                                            </div>
                                        </div>

                                        {/* Total Amount */}
                                        <div className="flex justify-between items-center py-3 border-t-2 border-gray-300 dark:border-gray-600">
                                            <span className="text-base font-bold text-gray-800 dark:text-white">TỔNG TIỀN:</span>
                                            <span className="text-2xl font-bold text-red-600">{formatMoney(selectedInvoice.totalAmount)} đ</span>
                                        </div>

                                        {/* Payment Status */}
                                        <div className="space-y-1 text-sm">
                                            <div className="flex justify-between">
                                                <span className="text-gray-500 dark:text-gray-400">Đã thanh toán:</span>
                                                <span className="font-bold text-green-600">{formatMoney(totalPaid)} đ</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-500 dark:text-gray-400">Còn nợ:</span>
                                                <span className={`font-bold ${remaining > 0 ? 'text-red-500' : 'text-green-600'}`}>{formatMoney(Math.max(remaining, 0))} đ</span>
                                            </div>
                                        </div>

                                        {/* Payment History */}
                                        {paymentHistory.length > 0 && (
                                            <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
                                                <div className="flex items-center justify-between mb-3">
                                                    <h4 className="font-bold text-sm text-gray-600 dark:text-gray-400">💰 Lịch sử thanh toán</h4>
                                                </div>
                                                <div className="space-y-2 max-h-48 overflow-y-auto">
                                                    {paymentHistory.map((p: any, idx: number) => {
                                                        const pDate = p.date ? new Date(p.date) : new Date();
                                                        const method = p.method || p.paymentMethod || 'Tiền mặt';
                                                        const isTransfer = method?.toLowerCase().includes('chuyển') || method?.toLowerCase().includes('transfer') || method?.toLowerCase().includes('bank');
                                                        return (
                                                            <div key={idx} className={`p-3 rounded-lg border ${isTransfer ? 'border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-900/20' : 'border-green-200 dark:border-green-800 bg-green-50/50 dark:bg-green-900/20'}`}>
                                                                <div className="flex items-center justify-between mb-1">
                                                                    <span className="text-xs text-gray-500 dark:text-gray-400">{pDate.toLocaleString('vi-VN')}</span>
                                                                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${isTransfer ? 'bg-blue-100 text-blue-700 dark:bg-blue-800 dark:text-blue-300' : 'bg-green-100 text-green-700 dark:bg-green-800 dark:text-green-300'}`}>
                                                                        {isTransfer ? '💳 Chuyển khoản' : '💵 Tiền mặt'}
                                                                    </span>
                                                                </div>
                                                                <div className={`text-lg font-bold ${isTransfer ? 'text-blue-600 dark:text-blue-400' : 'text-green-600 dark:text-green-400'}`}>
                                                                    {formatMoney(Number(p.amount) || 0)} đ
                                                                </div>
                                                                {p.note && <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{p.note}</p>}
                                                                {p.receiver && <p className="text-xs text-gray-500 dark:text-gray-400">Người nhận: {p.receiver}</p>}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}

                                        {/* Remaining Payment CTA */}
                                        {remaining > 0 && (
                                            <div className="pt-2">
                                                <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">Thanh toán thêm</div>
                                                <div className="bg-red-500 hover:bg-red-600 text-white text-center py-3 rounded-lg font-bold cursor-pointer transition-colors">
                                                    🔴 Thanh toán nợ ({formatMoney(remaining)} đ)
                                                </div>
                                            </div>
                                        )}

                                        {remaining <= 0 && (
                                            <div className="text-center py-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-700">
                                                <span className="text-green-600 dark:text-green-400 font-bold">✅ Đã thanh toán đầy đủ</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })()}
                </div>
            )}
        </div>
    );
};

export default TaxDeclaration;
