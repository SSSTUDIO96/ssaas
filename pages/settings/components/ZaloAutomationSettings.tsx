
import React, { useState, useEffect, useRef } from 'react';
import { AutomationRule, ZaloApiInfo } from '../../../types';
import { ExclamationTriangleIcon, CheckBadgeIcon, DocumentTextIcon, XMarkIcon, ChevronDownIcon, ArrowPathIcon, PlusIcon, UserGroupIcon } from '../../contracts/components/shared/Icons';
import { COMBO_CATEGORIES } from '../../../constants';
import { useSettings } from '../../../contexts/AppContext';

interface ZaloAutomationSettingsProps {
    rules: AutomationRule[];
    setRules: React.Dispatch<React.SetStateAction<AutomationRule[]>>;
    zaloApiInfo: ZaloApiInfo;
}

const BoltIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z" />
  </svg>
);

// --- REUSING PREVIOUS HELPER FUNCTIONS ---
const getSystemTemplate = (ruleId: string, category: string): string => {
    if (ruleId === 'sale_remind_shoot') {
        const base = `Chào {{greetingName}}, Studio xin nhắc lịch chụp của {{vocative}} vào ngày mai ({{date}}) nhé.\n\n⏰ Thời gian:\n- Bắt đầu makeup: {{time}}\n- Địa điểm: {{location}}\n\nLưu ý: \n- {{vocative}} vui lòng đến đúng giờ để Ekip đón tiếp chu đáo nhất.`;
        if (category === 'Baby') return base + `\n- Ba mẹ nhớ mang theo đồ chơi yêu thích và đồ ăn nhẹ cho bé nhé.\n\nHẹn gặp gia đình mình ngày mai ạ! ❤️`;
        if (category === 'Cưới Studio') return base + `\n- Cô dâu nhớ gội đầu sạch và ngủ sớm để ngày mai thật xinh nha.\n\nEkip đã sẵn sàng để tiếp đón {{vocative}} rồi ạ! ❤️`;
        return base + `\n\nHẹn gặp {{vocative}} vào ngày mai ạ! ❤️`;
    }
    if (ruleId === 'sale_post_shoot') {
        return `Chào {{greetingName}},\n\nCảm ơn {{vocative}} đã vất vả cùng EKIP trong buổi chụp hôm nay.\nHy vọng {{vocative}} đã có những trải nghiệm vui vẻ.\n\nBộ phận CSKH nhắn tin để hỏi thăm xem {{vocative}} có hài lòng về buổi chụp không? Có điều gì khiến {{vocative}} chưa ưng ý cần Studio rút kinh nghiệm không ạ?\n\nRất mong nhận được chia sẻ của {{vocative}}!`;
    }
    if (ruleId === 'photo_raw_link') {
        return `{{studioName}} xin chào❤️
Ekip đã upload ảnh gốc của buổi chụp {{date}} rồi ạ.

📌 Link ảnh gốc: {{link}}
🔐 Mã hợp đồng: {{contractId}}
🎁 Gói chụp: {{packageName}}

✅ Số ảnh được sửa trong gói: {{editedCount}} ảnh (đã bao gồm cả ảnh in)
➕ Nếu {{vocative}} muốn sửa thêm ngoài gói: phát sinh {{extraPrice}} đ/ảnh (tính theo gói {{packageName}}).

✅ Cách gửi ảnh cần sửa cho Studio (chọn 1 trong 2 cách):
Cách 1 (ưu tiên): {{vocative}} chụp màn hình ảnh cần sửa (trong link) sao cho hiển thị đầy đủ mã số/ tên file.
Cách 2: {{vocative}} ghi giúp Studio 4 số cuối của ảnh ngay trên ảnh (hoặc nhắn danh sách 4 số cuối), ví dụ: 0123, 0456…

📌 Lưu ý lưu trữ: Link ảnh gốc trên Drive bên Studio chỉ lưu 60 ngày kể từ ngày gửi. {{vocative}} vui lòng tải về giúp Studio để tránh mất link ạ.

⏳ Thời gian trả ảnh đã sửa: Studio trả ảnh theo mốc đã ghi trên hợp đồng: ....

Khi {{vocative}} gửi xong danh sách ảnh cần sửa, Studio sẽ xác nhận lại số lượng ảnh (trong gói / phát sinh nếu có) và bắt đầu xử lý ngay ạ.
Cảm ơn {{vocative}} đã tin tưởng {{studioName}} ❤️`;
    }
    if (ruleId === 'photo_return_edit') {
        return `Chào {{greetingName}},\nBộ ảnh của mình đã được Team Hậu kỳ chỉnh sửa hoàn thiện rồi đây ạ. Mời {{vocative}} cùng xem nhé:\n\n👉 Link ảnh sửa: {{link}}\n\nNếu cần chỉnh sửa gì thêm, {{vocative}} hãy nhắn lại chi tiết cho Ekip (kèm ảnh chụp màn hình khoanh vùng) nhé.\nNếu đã ưng ý, {{vocative}} nhắn xác nhận **"OK IN"** để Studio tiến hành in ấn ạ!`;
    }
    if (ruleId === 'sale_remind_pickup') {
         return `Chào {{greetingName}},\nSắp đến ngày trọng đại rồi! Studio nhắc {{vocative}} lịch lấy trang phục vào ngày mai ({{date}}) nhé.\n\nĐồ đã được giặt hấp và là ủi sẵn sàng tại: {{location}}.\n{{vocative}} ghé Studio để fitting lại lần cuối cho thật vừa vặn và kiểm tra đủ phụ kiện trước khi mang về nha.\n\nChúc {{vocative}} giữ gìn sức khỏe thật tốt!`;
    }
    if (ruleId === 'reception_return') {
        return `Chào {{greetingName}},\nHy vọng {{vocative}} đã có một ngày lễ thật trọn vẹn! ❤️\n\nStudio nhắn nhẹ lịch hẹn trả trang phục của mình là ngày mai ({{date}}) ạ.\n{{vocative}} sắp xếp thời gian mang đồ qua Studio giúp EKIP nhé.\nLưu ý: Kiểm tra kỹ phụ kiện đi kèm để tránh thất lạc nha.`;
    }
    if (ruleId === 'reception_product_ready') {
        return `Thông báo tới {{greetingName}}!\n\nCác sản phẩm ảnh in (Album, Ảnh phóng...) của mình đã hoàn thiện và hiện có tại Studio rồi ạ.\nMời {{vocative}} ghé qua Studio kiểm tra và rước "siêu phẩm" về nhé.\n\n📍 Địa chỉ: {{location}}\nTrước khi qua, {{vocative}} nhắn trước giúp mình để các bạn Lễ tân chuẩn bị sẵn sàng nha.`;
    }
    if (ruleId === 'sale_congrats_wed') {
        return `💌 THƯ GỬI TỪ STUDIO\n\nGửi {{greetingName}} thân mến,\nHôm nay là một ngày vô cùng đặc biệt! Thay mặt toàn thể gia đình Studio, chúng mình xin gửi tới hai bạn ngàn lời chúc phúc ngọt ngào nhất. ❤️\n\nCảm ơn hai bạn đã tin tưởng giao phó những khoảnh khắc thanh xuân quý giá nhất cho Studio.\nChúc cuộc sống hôn nhân của hai bạn sẽ luôn ngập tràn tiếng cười và sớm đón thêm thành viên mới nha! 💕\n\nMãi yêu thương!`;
    }
    return "Nội dung tin nhắn...";
};

const TemplateEditorModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    rule: AutomationRule;
    onSave: (id: string, templates: Record<string, string>) => void;
}> = ({ isOpen, onClose, rule, onSave }) => {
    const [templates, setTemplates] = useState<Record<string, string>>(rule.templates || { default: '' });
    const [activeTab, setActiveTab] = useState('default');
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const tabs = ['default', ...COMBO_CATEGORIES];
    const getTabLabel = (key: string) => { if (key === 'default') return 'Mặc định (Chung)'; return key; };
    useEffect(() => {
        const currentContent = templates[activeTab];
        if (!currentContent) {
            const systemDefault = getSystemTemplate(rule.id, activeTab === 'default' ? 'Khác' : activeTab);
            setTemplates(prev => ({ ...prev, [activeTab]: systemDefault }));
        }
    }, [activeTab, rule.id]);
    const handleContentChange = (val: string) => { setTemplates(prev => ({ ...prev, [activeTab]: val })); };
    const handleInsertVariable = (variable: string) => {
        const textarea = textareaRef.current;
        if (!textarea) return;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = templates[activeTab] || '';
        const newText = text.substring(0, start) + variable + text.substring(end);
        handleContentChange(newText);
        setTimeout(() => { textarea.focus(); textarea.setSelectionRange(start + variable.length, start + variable.length); }, 0);
    };
    const handleResetToSystem = () => { if (window.confirm("Bạn có chắc muốn khôi phục nội dung mẫu chuẩn từ hệ thống? Nội dung hiện tại sẽ bị mất.")) { const systemDefault = getSystemTemplate(rule.id, activeTab === 'default' ? 'Khác' : activeTab); setTemplates(prev => ({ ...prev, [activeTab]: systemDefault })); } };
    const handleApplyDefaultToAll = () => { if (window.confirm("Bạn có chắc muốn áp dụng nội dung 'Mặc định' cho tất cả các nhóm dịch vụ không? Các nội dung riêng sẽ bị ghi đè.")) { const defaultContent = templates['default'] || ''; const newTemplates: Record<string, string> = { default: defaultContent }; setTemplates(newTemplates); } };
    if (!isOpen) return null;
    const variables = [ 
        { code: '{{customerName}}', desc: 'Tên khách hàng' }, 
        { code: '{{greetingName}}', desc: 'Danh xưng đầy đủ' }, 
        { code: '{{vocative}}', desc: 'Xưng hô (Bạn/Anh/Chị/Gia đình)' }, 
        { code: '{{date}}', desc: 'Ngày sự kiện' }, 
        { code: '{{time}}', desc: 'Giờ sự kiện' }, 
        { code: '{{location}}', desc: 'Địa điểm' }, 
        { code: '{{link}}', desc: 'Link ảnh/file' }, 
        { code: '{{contractId}}', desc: 'Mã HĐ' }, 
        { code: '{{studioName}}', desc: 'Tên Studio' },
        { code: '{{packageName}}', desc: 'Tên gói chụp' },
        { code: '{{editedCount}}', desc: 'Số ảnh sửa trong gói' },
        { code: '{{extraPrice}}', desc: 'Giá sửa thêm' },
    ];
    return ( <div className="fixed inset-0 bg-black bg-opacity-70 z-[150] flex justify-center items-center p-4 backdrop-blur-sm"> <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-5xl flex flex-col h-[90vh] overflow-hidden" onClick={e => e.stopPropagation()}> <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-900"> <div> <h3 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2"> <DocumentTextIcon className="h-6 w-6 text-blue-600"/> Soạn thảo mẫu tin nhắn: {rule.name} </h3> </div> <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"><XMarkIcon className="h-8 w-8" /></button> </div> <div className="flex flex-grow overflow-hidden"> <div className="w-64 bg-gray-50 dark:bg-gray-900/50 border-r border-gray-200 dark:border-gray-700 overflow-y-auto flex-shrink-0"> <div className="p-4"> <h4 className="text-xs font-bold text-gray-400 uppercase mb-3">Nhóm dịch vụ</h4> <div className="space-y-1"> {tabs.map(tabKey => ( <button key={tabKey} onClick={() => setActiveTab(tabKey)} className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-all flex items-center justify-between ${ activeTab === tabKey ? 'bg-white dark:bg-gray-800 text-blue-600 shadow-sm ring-1 ring-gray-200 dark:ring-gray-700' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800' }`} > <span className="truncate">{getTabLabel(tabKey)}</span> {templates[tabKey] && tabKey !== 'default' && <span className="w-2 h-2 rounded-full bg-green-500"></span>} </button> ))} </div> </div> </div> <div className="flex-grow flex flex-col bg-white dark:bg-gray-800"> <div className="px-6 py-3 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-white dark:bg-gray-800"> <div className="flex items-center gap-2"> <span className="text-xs font-bold text-gray-500 uppercase bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">Đang soạn:</span> <span className="text-sm font-bold text-blue-600">{getTabLabel(activeTab)}</span> </div> <div className="flex gap-2"> <button onClick={handleResetToSystem} className="text-xs font-medium text-gray-600 hover:text-blue-600 flex items-center gap-1 px-3 py-1.5 rounded hover:bg-blue-50 transition-colors" title="Lấy lại mẫu chuẩn từ hệ thống" > <ArrowPathIcon className="h-4 w-4" /> Khôi phục mẫu chuẩn </button> {activeTab === 'default' && ( <button onClick={handleApplyDefaultToAll} className="text-xs font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded transition-colors" > Áp dụng cho tất cả nhóm </button> )} </div> </div> <div className="flex-grow flex flex-col p-6"> <div className="flex-grow relative rounded-xl border border-gray-300 dark:border-gray-600 shadow-sm overflow-hidden focus-within:ring-2 focus-within:ring-blue-500 transition-shadow"> <textarea ref={textareaRef} value={templates[activeTab] || ''} onChange={e => handleContentChange(e.target.value)} className="w-full h-full p-6 text-sm bg-white dark:bg-gray-800 dark:text-white focus:outline-none resize-none font-sans leading-relaxed" placeholder={activeTab === 'default' ? "Nhập nội dung mặc định..." : `(Trống) Sẽ dùng mẫu Mặc định.`} /> <div className="absolute bottom-3 right-3 text-[10px] font-medium text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full"> {templates[activeTab]?.length || 0} ký tự </div> </div> <div className="mt-4"> <p className="text-xs font-bold text-gray-500 uppercase mb-2 flex items-center gap-1"> <PlusIcon className="h-3 w-3"/> Chèn biến tự động (Click để chèn) </p> <div className="flex flex-wrap gap-2"> {variables.map(v => ( <button key={v.code} onClick={() => handleInsertVariable(v.code)} className="group flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-800 rounded-lg text-xs transition-all hover:scale-105 active:scale-95" title={v.desc} > <span className="font-mono font-bold text-blue-700 dark:text-blue-300">{v.code}</span> <span className="text-blue-400 dark:text-blue-500 border-l border-blue-200 dark:border-blue-700 pl-1 ml-1 group-hover:text-blue-600 dark:group-hover:text-blue-300">{v.desc}</span> </button> ))} </div> </div> </div> </div> </div> <div className="p-5 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3 bg-gray-50 dark:bg-gray-900"> <button onClick={onClose} className="px-6 py-2.5 rounded-lg bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 font-bold text-sm shadow-sm transition-colors">Hủy</button> <button onClick={() => onSave(rule.id, templates)} className="px-8 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 shadow-md transition-transform active:scale-95 flex items-center gap-2"> <CheckBadgeIcon className="h-5 w-5"/> Lưu Cấu Hình </button> </div> </div> </div> );
};

const ZaloAutomationSettings: React.FC<ZaloAutomationSettingsProps> = ({ rules, setRules, zaloApiInfo }) => {
    const { setZaloApiInfo } = useSettings();
    const isZaloConfigured = !!zaloApiInfo.appId && !!zaloApiInfo.secretKey && !!zaloApiInfo.oaId;
    const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
    const [editingRule, setEditingRule] = useState<AutomationRule | null>(null);
    const [activeTab, setActiveTab] = useState('All');

    // Group rules by category
    const tabs = ['All', ...COMBO_CATEGORIES];

    const filteredRules = rules.filter(r => {
        if (activeTab === 'All') return true;
        return (!r.applyToCategories || r.applyToCategories.length === 0 || r.applyToCategories.includes(activeTab));
    });

    const handleToggleEnabled = (id: string) => {
        setRules(prev => prev.map(r => r.id === id ? { ...r, enabled: !r.enabled } : r));
    };

    const handleChannelChange = (id: string, channel: 'manual' | 'zalo_oa') => {
        setRules(prev => prev.map(r => r.id === id ? { ...r, channel } : r));
    };
    
    const handleSaveTemplates = (id: string, templates: Record<string, string>) => {
        setRules(prev => prev.map(r => r.id === id ? { ...r, templates } : r));
        setEditingRule(null);
    };
    
    // NEW: Handle Group Template Changes
    const handleGroupTemplateChange = (field: 'wedding' | 'general', value: string) => {
        setZaloApiInfo(prev => ({
            ...prev,
            groupTemplates: {
                ...prev.groupTemplates!,
                [field]: value
            }
        }));
    };
    
    // NEW: Handle Auto Add Member Toggle
    const handleAutoAddToggle = (checked: boolean) => {
        setZaloApiInfo(prev => ({ ...prev, autoAddMembers: checked }));
    };

    const handleSave = () => {
        setSaveState('saving');
        setTimeout(() => {
            setSaveState('saved');
            setTimeout(() => setSaveState('idle'), 2000);
        }, 600);
    };

    const selectClass = "block w-full rounded-md border-app bg-white dark:bg-gray-800 shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const inputClass = "block w-full rounded-md border-app bg-white dark:bg-gray-800 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 text-app-primary";

    return (
        <div className="space-y-8 animate-fade-in">
            {editingRule && (
                <TemplateEditorModal 
                    isOpen={!!editingRule} 
                    onClose={() => setEditingRule(null)} 
                    rule={editingRule} 
                    onSave={handleSaveTemplates} 
                />
            )}

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-app pb-6">
                <div>
                    <h3 className="text-2xl font-bold text-app-primary flex items-center gap-2">
                        <BoltIcon className="h-8 w-8 text-blue-600" />
                        Cấu hình Tự động gửi tin (Zalo OA)
                    </h3>
                    <p className="text-sm text-app-secondary mt-1 max-w-3xl">
                        Thiết lập kịch bản tin nhắn tự động và quy tắc đặt tên nhóm Zalo.
                    </p>
                </div>
                
                {!isZaloConfigured && (
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 px-4 py-3 rounded-xl flex items-center gap-3 text-sm text-yellow-800 dark:text-yellow-200 shadow-sm animate-pulse">
                        <ExclamationTriangleIcon className="h-6 w-6 text-yellow-600" />
                        <div>
                            <p className="font-bold">Chưa kết nối API Zalo OA</p>
                            <p className="text-xs opacity-80">Vui lòng vào tab "Cấu hình API" để kết nối.</p>
                        </div>
                    </div>
                )}
            </div>
            
            {/* NEW: GROUP NAMING CONFIGURATION */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-app p-6">
                <div className="flex items-center gap-2 mb-4 text-blue-800 dark:text-blue-300">
                    <UserGroupIcon className="h-6 w-6" />
                    <h4 className="text-lg font-bold">Cấu trúc Tên Nhóm Zalo Tự động</h4>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                    <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Cưới Studio & Couple</label>
                        <input 
                            type="text" 
                            value={zaloApiInfo.groupTemplates?.wedding || '{{id}} CD {{bride}} CR {{groom}}'} 
                            onChange={e => handleGroupTemplateChange('wedding', e.target.value)} 
                            className={inputClass}
                        />
                        <p className="text-[10px] text-gray-400 mt-1">Biến: {'{{id}}, {{bride}}, {{groom}}'}</p>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Các nhóm khác</label>
                        <input 
                            type="text" 
                            value={zaloApiInfo.groupTemplates?.general || '{{id}} chụp {{category}} {{salutation}} {{name}}'} 
                            onChange={e => handleGroupTemplateChange('general', e.target.value)} 
                            className={inputClass}
                        />
                         <p className="text-[10px] text-gray-400 mt-1">Biến: {'{{id}}, {{category}}, {{salutation}}, {{name}}'}</p>
                    </div>
                </div>
                
                <div className="flex items-center gap-2 bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg border border-blue-100 dark:border-blue-800">
                    <input 
                        type="checkbox" 
                        checked={zaloApiInfo.autoAddMembers ?? true} 
                        onChange={e => handleAutoAddToggle(e.target.checked)}
                        className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
                        id="autoAdd"
                    />
                    <label htmlFor="autoAdd" className="text-sm font-medium text-blue-900 dark:text-blue-200 cursor-pointer">
                        Tự động thêm thành viên vào nhóm dựa trên Số điện thoại trong Hợp đồng
                    </label>
                </div>
            </div>
            
            {/* TABS */}
            <div className="flex gap-2 overflow-x-auto pb-2 border-b border-app">
                 {tabs.map(tab => (
                     <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`px-4 py-2 rounded-t-lg text-sm font-bold whitespace-nowrap transition-colors border-t border-x border-b-0 ${
                            activeTab === tab
                            ? 'bg-white dark:bg-gray-800 text-blue-600 border-app'
                            : 'bg-transparent text-gray-500 border-transparent hover:bg-gray-100 dark:hover:bg-gray-800'
                        }`}
                     >
                         {tab === 'All' ? 'Tất cả' : tab}
                     </button>
                 ))}
            </div>

            <div className="bg-app-card rounded-b-xl border border-t-0 border-app overflow-visible shadow-sm">
                <table className="w-full text-sm text-left">
                    <thead className="bg-gray-100 dark:bg-gray-900/50 text-gray-500 font-bold border-b border-app text-xs uppercase tracking-wider">
                        <tr>
                            <th className="px-6 py-4 w-16 text-center">Bật</th>
                            <th className="px-6 py-4">Tên kịch bản</th>
                            <th className="px-6 py-4 w-48">Kênh gửi</th>
                            <th className="px-6 py-4 w-80">Thời điểm</th>
                            <th className="px-6 py-4 text-center w-28">Mẫu tin</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-app">
                        {filteredRules.map(rule => (
                            <tr key={rule.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                                <td className="px-6 py-4 text-center align-top pt-6">
                                    <input 
                                        type="checkbox" 
                                        checked={rule.enabled} 
                                        onChange={() => handleToggleEnabled(rule.id)}
                                        className="h-5 w-5 rounded border-gray-300 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)] cursor-pointer"
                                    />
                                </td>
                                <td className="px-6 py-4 align-top">
                                    <p className="font-bold text-app-primary text-base">{rule.name}</p>
                                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">{rule.description}</p>
                                    {rule.applyToCategories && rule.applyToCategories.length > 0 ? (
                                        <div className="mt-2 flex flex-wrap gap-1">
                                            {rule.applyToCategories.map(cat => (
                                                <span key={cat} className="text-[10px] bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300">{cat}</span>
                                            ))}
                                        </div>
                                    ) : <span className="text-[10px] text-green-600 mt-2 block font-medium">Áp dụng tất cả</span>}
                                </td>
                                <td className="px-6 py-4 align-top pt-5">
                                    <select 
                                        value={rule.channel} 
                                        onChange={e => handleChannelChange(rule.id, e.target.value as any)} 
                                        className={selectClass}
                                        disabled={!rule.enabled}
                                    >
                                        <option value="manual">Thủ công (Nhắc NV)</option>
                                        <option value="zalo_oa" disabled={!isZaloConfigured}>Auto Zalo OA</option>
                                    </select>
                                    {rule.channel === 'zalo_oa' && !isZaloConfigured && (
                                        <p className="text-[10px] text-red-500 mt-1 italic flex items-center gap-1 font-bold"><ExclamationTriangleIcon className="h-3 w-3"/> Cần API Key</p>
                                    )}
                                </td>
                                <td className="px-6 py-4 align-top pt-5">
                                    <div className="text-sm text-gray-700 dark:text-gray-300 font-medium">
                                        {rule.timing.value === 0 ? 'Ngay khi' : `${rule.timing.value} ${rule.timing.unit}`} 
                                        <span className="text-[var(--color-accent-600)] font-bold mx-1">
                                            {rule.timing.type === 'before' ? 'TRƯỚC' : 'SAU'}
                                        </span> 
                                        sự kiện
                                    </div>
                                    {rule.timing.timeOfDay && (
                                        <div className="text-xs text-gray-500 mt-1">
                                            Lúc: <span className="font-mono font-bold">{rule.timing.timeOfDay}</span>
                                        </div>
                                    )}
                                </td>
                                <td className="px-6 py-4 text-center align-top pt-5">
                                     <button 
                                        onClick={() => setEditingRule(rule)}
                                        className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors shadow-sm group w-full flex items-center justify-center gap-2"
                                        title="Soạn thảo nội dung"
                                        disabled={!rule.enabled}
                                     >
                                         <DocumentTextIcon className="h-4 w-4 group-hover:scale-110 transition-transform" />
                                         <span className="text-xs font-bold">Soạn thảo</span>
                                     </button>
                                     <p className="text-[10px] text-gray-400 mt-2 text-center">
                                         {Object.keys(rule.templates || {}).length > 1 ? `${Object.keys(rule.templates).length} mẫu` : '1 mẫu chung'}
                                     </p>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="flex justify-end pt-6 border-t border-app">
                 <button
                    type="button"
                    onClick={handleSave}
                    disabled={saveState === 'saving'}
                    className={`flex items-center justify-center gap-2 font-bold py-3 px-8 rounded-xl shadow-lg transition-all duration-300 min-w-[160px] transform active:scale-95
                        ${saveState === 'saving'
                            ? 'bg-gray-400 dark:bg-gray-600 text-white cursor-not-allowed'
                            : saveState === 'saved'
                            ? 'bg-green-600 text-white hover:bg-green-700'
                            : 'bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white'
                        }`}
                >
                    {saveState === 'saving' ? (
                        <>Lưu...</>
                    ) : saveState === 'saved' ? (
                        <><CheckBadgeIcon className="h-5 w-5"/> Đã lưu</>
                    ) : (
                        'Lưu Cấu hình'
                    )}
                </button>
            </div>
        </div>
    );
};

export default ZaloAutomationSettings;
