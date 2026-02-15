
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Contract, ComboPackage } from '../../../types';
import { useSettings } from '../../../contexts/AppContext';
import { useAuth } from '../../../contexts/AuthContext';
import { CheckIcon, CopyIcon, ChevronDownIcon, ClockIcon, PencilIcon, PlusIcon } from './shared/Icons';
import { getVietnamToday } from '../../../utils/dateUtils';
import { extraPhotoPrices, DEFAULT_EXTRA_PHOTO_PRICE } from '../../../data/pricing/photoEditingPrices';

// Import modules
import { MessageTemplate, MessageContext } from './supportMessages/types';
import { getPhotoMessages } from './supportMessages/photoMessages';
import { getMakeupMessages } from './supportMessages/makeupMessages';
import { getReceptionMessages } from './supportMessages/receptionMessages';
import { getSaleMessages } from './supportMessages/saleMessages';

interface CustomerSupportMessagesProps {
    contract: Contract;
    focusField?: string | null;
    isPhotoTeam?: boolean; // If true, only show "Gửi ảnh gốc" and "Gửi ảnh sửa" messages
}

// Helper to safely get nested value from contract by path string
const getValueByPath = (obj: any, path: string): any => {
    if (!path || !obj) return undefined;
    return path.split('.').reduce((acc, part) => acc && acc[part], obj);
};

// --- STRICT PRIORITY ORDER ---
const getMessagePriority = (id: string): number => {
    // 1. Pre-Shoot Phase
    if (id.includes('welcome')) return 10;
    if (id.includes('remind_shoot')) return 20;

    // 2. Post-Shoot Phase
    if (id.includes('post_shoot')) return 30;

    // 3. Post-Production Phase
    if (id.includes('raw_link')) return 40;
    if (id.includes('return_edit')) return 50;
    if (id.includes('approve_print')) return 60;

    // 4. Event Phase (Wedding/Engagement)
    // Engagement
    if (id.includes('remind_pickup_eng')) return 70;
    if (id.includes('pickup_eng')) return 71;
    if (id.includes('advice_eng')) return 72;
    if (id.includes('congrats_eng')) return 73;
    if (id.includes('return_eng')) return 74;

    // Wedding
    if (id.includes('remind_pickup_wed')) return 80;
    if (id.includes('pickup_wed')) return 81;
    if (id.includes('advice_wed')) return 82;
    if (id.includes('congrats_wed')) return 83;
    if (id.includes('return_wed')) return 84;

    // 5. Delivery Phase
    if (id.includes('product_ready')) return 90;
    if (id.includes('return')) return 91; // Generic return

    // 6. Final Phase
    if (id.includes('feedback')) return 100;

    return 500; // Others
};

const applyTemplate = (template: string, data: any) => {
    let result = template;
    const replacements: Record<string, string> = {
        '{{greetingName}}': data.greetingName || data.customerName || 'Khách hàng',
        '{{customerName}}': data.customerName || 'Khách hàng',
        '{{vocative}}': data.vocative || 'bạn',
        '{{contractId}}': data.contractId || '',
        '{{date}}': data.date || data.shootDate || '',
        '{{time}}': data.time || '',
        '{{location}}': data.location || data.studioAddress || '',
        '{{link}}': data.originalLink || data.editedLink || data.printLink || '',
        '{{studioName}}': data.studioName || 'SS STUDIO',
        '{{packageName}}': data.packageName || 'Dịch vụ',
        '{{editedCount}}': data.editedCount ? String(data.editedCount) : '0',
        '{{extraPrice}}': data.extraPrice ? data.extraPrice.toLocaleString('vi-VN') : '0',
        '{{editReturnDate}}': data.editReturnDate || '...',
    };

    Object.entries(replacements).forEach(([key, value]) => {
        result = result.split(key).join(value || '');
    });
    return result;
};

// ... (TemplateEditor - KEEP AS IS) ...
const TemplateEditor: React.FC<{
    template: string;
    onSave: (newTemplate: string) => void;
    onCancel: () => void;
}> = ({ template, onSave, onCancel }) => {
    const [text, setText] = useState(template);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const variables = [
        { code: '{{customerName}}', desc: 'Tên khách hàng' },
        { code: '{{greetingName}}', desc: 'Danh xưng đầy đủ' },
        { code: '{{vocative}}', desc: 'Xưng hô' },
        { code: '{{date}}', desc: 'Ngày sự kiện' },
        { code: '{{time}}', desc: 'Giờ sự kiện' },
        { code: '{{location}}', desc: 'Địa điểm' },
        { code: '{{link}}', desc: 'Link ảnh/file' },
        { code: '{{contractId}}', desc: 'Mã HĐ' },
        { code: '{{studioName}}', desc: 'Tên Studio' },
        { code: '{{packageName}}', desc: 'Tên gói chụp' },
        { code: '{{editedCount}}', desc: 'Số ảnh sửa trong gói' },
        { code: '{{extraPrice}}', desc: 'Giá sửa thêm' },
        { code: '{{editReturnDate}}', desc: 'Ngày trả ảnh sửa (Dự kiến)' },
    ];
    const insertVariable = (code: string) => {
        const textarea = textareaRef.current;
        if (!textarea) return;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const newText = text.substring(0, start) + code + text.substring(end);
        setText(newText);
        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(start + code.length, start + code.length);
        }, 0);
    };
    return (
        <div className="mt-2 p-4 bg-white dark:bg-gray-800 border-2 border-blue-400 dark:border-blue-600 rounded-xl shadow-lg animate-fade-in relative z-10">
            <div className="flex justify-between items-center mb-3 border-b border-gray-100 dark:border-gray-700 pb-2">
                <label className="text-xs font-bold text-blue-700 dark:text-blue-300 uppercase flex items-center gap-2">
                    <PencilIcon className="h-4 w-4" /> Chỉnh sửa Mẫu tin (Đồng bộ Global)
                </label>
                <div className="flex gap-2">
                    <button onClick={onCancel} className="text-xs px-3 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-lg text-gray-600 dark:text-gray-300 font-bold transition-colors">Hủy</button>
                    <button onClick={() => onSave(text)} className="text-xs px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-md transition-colors flex items-center gap-1">
                        <CheckIcon className="h-3 w-3" /> Lưu & Đồng bộ
                    </button>
                </div>
            </div>
            <div className="relative">
                <textarea
                    ref={textareaRef}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="w-full text-xs p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 h-48 focus:ring-2 focus:ring-blue-400 focus:border-transparent font-sans leading-relaxed resize-none"
                    placeholder="Nhập nội dung mẫu..."
                />
                <div className="absolute bottom-2 right-2 text-[10px] text-gray-400 bg-white/80 dark:bg-black/50 px-2 py-0.5 rounded-full backdrop-blur-sm pointer-events-none">
                    {text.length} ký tự
                </div>
            </div>
            <div className="mt-3">
                <p className="text-[10px] font-bold text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-1 uppercase">
                    <PlusIcon className="h-3 w-3" /> Chèn biến tự động:
                </p>
                <div className="flex flex-wrap gap-2">
                    {variables.map(v => (
                        <button
                            key={v.code}
                            onClick={() => insertVariable(v.code)}
                            className="group flex items-center gap-1 px-2 py-1 bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-800 rounded-md text-[10px] transition-all"
                            title={v.desc}
                        >
                            <span className="font-mono font-bold text-blue-700 dark:text-blue-300">{v.code}</span>
                            <span className="text-blue-400 dark:text-blue-500 border-l border-blue-200 dark:border-blue-700 pl-1 ml-1 group-hover:text-blue-600 dark:group-hover:text-blue-300">{v.desc}</span>
                        </button>
                    ))}
                </div>
            </div>
            <p className="text-[10px] text-orange-600 dark:text-orange-400 mt-3 italic bg-orange-50 dark:bg-orange-900/20 p-2 rounded border border-orange-100 dark:border-orange-800 flex items-start gap-2">
                <span>ℹ️</span>
                <span>Lưu ý: Nội dung bạn sửa tại đây sẽ được lưu làm <strong>Mẫu tin nhắn chuẩn</strong> cho toàn bộ hệ thống (áp dụng cho nhóm dịch vụ này).</span>
            </p>
        </div>
    );
}

const CustomerSupportMessages: React.FC<CustomerSupportMessagesProps> = ({ contract, focusField, isPhotoTeam = false }) => {
    const { studioInfo, automationRules, setAutomationRules, zaloApiInfo } = useSettings();
    const { user, checkPermission } = useAuth();
    const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
    const [showAll, setShowAll] = useState(false);

    const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);
    const [isCreatingGroup, setIsCreatingGroup] = useState(false);
    const [isGroupCreated, setIsGroupCreated] = useState(!!contract.zaloGroup?.link);
    const [autoWelcomeMsg, setAutoWelcomeMsg] = useState<string | null>(null);
    const [creationStatus, setCreationStatus] = useState<string>(''); // For loading text

    const [editingMsgId, setEditingMsgId] = useState<string | null>(null);

    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);
    const userTeam = user?.team;

    const handleCopy = (text: string, index: number) => {
        navigator.clipboard.writeText(text);
        setCopiedIndex(index);
        setTimeout(() => { setCopiedIndex(null); }, 2000);
    };

    useEffect(() => {
        if (focusField && focusField.startsWith('msg:')) {
            const messageId = focusField.replace('msg:', '');
            setHighlightedMessageId(messageId);
        } else {
            setHighlightedMessageId(null);
        }
    }, [focusField]);

    const allMessages = useMemo(() => {
        const mainPackageItem = contract.items.find(i => i.type === 'Gói Combo');
        const pkg = mainPackageItem?.item as ComboPackage | undefined;
        const memberInfo = mainPackageItem?.memberInfo || {};
        const customerInfo = contract.customerInfo;
        const today = getVietnamToday();
        today.setHours(0, 0, 0, 0);

        const ctx: MessageContext = { contract, pkg, mainPackageItem, studioInfo, memberInfo, customerInfo, today };
        let msgs: MessageTemplate[] = [];

        // Combine all possible messages first
        msgs = [
            ...getSaleMessages(ctx),
            ...getPhotoMessages(ctx),
            ...getMakeupMessages(ctx),
            ...getReceptionMessages(ctx)
        ];

        // Process Templates and Filter based on Role/Permission if needed (Optional: Admin sees all)
        msgs = msgs.map(msg => {
            // FIND THE MATCHING RULE BY ID IN SETTINGS
            const matchingRule = automationRules.find(r => msg.id.includes(r.id));

            if (matchingRule && matchingRule.templates) {
                const currentCategory = pkg?.category || 'Khác';

                // Get the correct template (Category specific or Default)
                let templateString = matchingRule.templates[currentCategory];
                if (!templateString || templateString.trim() === '') {
                    templateString = matchingRule.templates['default'];
                }

                if (templateString) {
                    // Prepare data for variable replacement
                    const salutation = customerInfo.salutation || 'Bạn';
                    const bride = memberInfo.brideName || 'Cô dâu';
                    const groom = memberInfo.groomName || 'Chú rể';

                    let greetingName = `${salutation} ${customerInfo.name}`;
                    if (currentCategory === 'Cưới Studio' || currentCategory === 'Couple') {
                        greetingName = `${bride} & ${groom}`;
                    }

                    let vocative: string = salutation;
                    if (currentCategory === 'Cưới Studio' || currentCategory === 'Couple') vocative = 'hai bạn';
                    else if (currentCategory === 'Gia đình') vocative = 'gia đình';
                    else if (currentCategory === 'Baby') vocative = 'ba mẹ';

                    const extraPrice = contract.cachedConfig?.edit.byCategory?.[currentCategory]?.price
                        ?? extraPhotoPrices[currentCategory]
                        ?? DEFAULT_EXTRA_PHOTO_PRICE;

                    const baseEditedCount = pkg?.productInfo.editedPhotos || 0;

                    const editReturnDate = mainPackageItem?.productHandoverInfo?.editedPhotoInfo?.returnDate
                        ? new Date(mainPackageItem.productHandoverInfo.editedPhotoInfo.returnDate).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
                        : '...';

                    const data = {
                        greetingName: greetingName,
                        vocative: vocative,
                        customerName: customerInfo.name,
                        contractId: contract.id,
                        studioAddress: studioInfo.address,
                        studioName: studioInfo.name,
                        packageName: pkg?.name || 'Gói chụp',
                        editedCount: baseEditedCount,
                        extraPrice: extraPrice,
                        date: msg.targetDate ? new Date(msg.targetDate).toLocaleDateString('vi-VN') : '',
                        originalLink: mainPackageItem?.productHandoverInfo?.editedPhotoInfo?.originalPhotoLink,
                        editedLink: mainPackageItem?.productHandoverInfo?.editedPhotoInfo?.editedPhotoLink,
                        printLink: mainPackageItem?.productHandoverInfo?.editedPhotoInfo?.printPhotoLink,
                        link: mainPackageItem?.productHandoverInfo?.editedPhotoInfo?.originalPhotoLink || mainPackageItem?.productHandoverInfo?.editedPhotoInfo?.editedPhotoLink,
                        time: mainPackageItem?.shootDayInfo?.startTime || '09:00',
                        location: studioInfo.address,
                        editReturnDate: editReturnDate
                    };

                    // REPLACE CONTENT WITH PROCESSED TEMPLATE
                    return { ...msg, content: applyTemplate(templateString, data) };
                }
            }
            // Fallback: Return original message if no rule matches
            return msg;
        });

        // Deduplicate by ID
        const uniqueMsgs = Array.from(new Map(msgs.map(item => [item.id, item])).values());

        // --- STRICT SORTING ---
        let sortedMsgs = uniqueMsgs.sort((a, b) => getMessagePriority(a.id) - getMessagePriority(b.id));

        // --- PHOTO TEAM FILTER: Only show "Gửi ảnh gốc" (raw_link) and "Gửi ảnh sửa" (return_edit) ---
        if (isPhotoTeam) {
            sortedMsgs = sortedMsgs.filter(msg =>
                msg.id.includes('raw_link') || msg.id.includes('return_edit')
            );
        }

        return sortedMsgs;

    }, [contract, studioInfo, automationRules, isPhotoTeam]); // Depend on automationRules and isPhotoTeam to trigger re-render


    // ... (relevantMessages logic - KEEP AS IS) ...
    const today = getVietnamToday();
    today.setHours(0, 0, 0, 0);

    // Filter logic for "Timeline" view (relevant) vs "All" view
    const relevantMessages = useMemo(() => {
        return allMessages.filter(msg => {
            // Always show messages relevant to TODAY or FUTURE nearby
            if (!msg.targetDate) return false;
            try {
                const target = new Date(msg.targetDate); target.setHours(0, 0, 0, 0);
                const diffTime = target.getTime() - today.getTime();
                const diffDays = diffTime / (1000 * 3600 * 24);
                // Show if within window
                return diffDays <= msg.window.before && diffDays >= -msg.window.after;
            } catch { return false; }
        });
    }, [allMessages, today]);

    const otherMessages = useMemo(() => {
        const relevantIds = new Set(relevantMessages.map(m => m.id));
        return allMessages.filter(m => !relevantIds.has(m.id));
    }, [allMessages, relevantMessages]);

    // --- ZALO AUTO-CREATION LOGIC WITH MEMBER ADDING ---
    const handleCreateZaloGroup = () => {
        setIsCreatingGroup(true);
        setCreationStatus('Khởi tạo nhóm...');

        // Collect Phones
        const phones = [contract.customerInfo.phone];
        const mainItem = contract.items.find(i => i.type === 'Gói Combo');
        if (mainItem?.memberInfo) {
            if (mainItem.memberInfo.groomPhone && mainItem.memberInfo.groomPhone !== contract.customerInfo.phone) phones.push(mainItem.memberInfo.groomPhone);
            if (mainItem.memberInfo.bridePhone && mainItem.memberInfo.bridePhone !== contract.customerInfo.phone) phones.push(mainItem.memberInfo.bridePhone);
        }

        const autoAdd = zaloApiInfo?.autoAddMembers ?? true;

        setTimeout(() => {
            if (autoAdd && phones.length > 0) {
                setCreationStatus(`Đang thêm thành viên từ SĐT: ${phones.join(', ')}...`);

                setTimeout(() => {
                    finishCreation();
                }, 1500);
            } else {
                finishCreation();
            }
        }, 1000);
    };

    const finishCreation = () => {
        setCreationStatus('');
        setIsCreatingGroup(false);
        setIsGroupCreated(true);

        const salutation = contract.customerInfo.salutation || 'Bạn';
        const customerName = contract.customerInfo.name;

        // Calculate financials
        const totalPaid = contract.paymentHistory.reduce((sum, p) => sum + p.amount, 0);
        const remaining = contract.finalAmount - totalPaid;

        // Get Package Info
        const mainItem = contract.items.find(i => i.type === 'Gói Combo');
        const pkgName = mainItem ? mainItem.item.name : 'Dịch vụ';

        // Get Shoot Info
        const shootDateStr = mainItem?.shootDayInfo?.date;
        const shootDate = shootDateStr ? new Date(shootDateStr).toLocaleDateString('vi-VN') : 'Chưa chốt';
        const shootTime = mainItem?.shootDayInfo?.startTime || '...';

        // Determine vocative for generic message based on package category
        const pkgCategory = (mainItem?.item as ComboPackage)?.category;
        let genericVocative = salutation;
        if (pkgCategory === 'Cưới Studio' || pkgCategory === 'Couple') genericVocative = 'hai bạn';
        else if (pkgCategory === 'Gia đình') genericVocative = 'gia đình';
        else if (pkgCategory === 'Baby') genericVocative = 'ba mẹ';

        // NOTE: This welcome message structure matches the user request
        const msg = `${studioInfo.name} xin gửi thông tin xác nhận hợp đồng:

🔖 Mã HĐ: ${contract.id}
📦 Thông tin gói chụp: ${pkgName}
✅ Đã đặt cọc: ${totalPaid.toLocaleString('vi-VN')} đ

📅 Lịch chụp dự kiến:
- Ngày: ${shootDate}
- Giờ: ${shootTime}
- Địa điểm: ${studioInfo.address}
- Google Map: ${studioInfo.googleMapLink || ''}

☎️ Hotline: ${studioInfo.phone}

Mọi thông tin cần hỗ trợ, ${genericVocative} nhắn lên nhóm này để Ekip hỗ trợ nhanh nhất nhé!`;

        setAutoWelcomeMsg(msg);
    };

    // --- TEMPLATE EDITING HANDLER ---
    const handleSaveTemplate = (msgId: string, newTemplate: string) => {
        // Find matching rule by ID partial match
        const matchingRule = automationRules.find(r => msgId.includes(r.id));

        if (matchingRule) {
            const currentCategory = (contract.items.find(i => i.type === 'Gói Combo')?.item as ComboPackage)?.category || 'default';

            // Update the specific template key for this rule
            const updatedTemplates = {
                ...matchingRule.templates,
                [currentCategory]: newTemplate
            };

            // Update Settings Context (Global State)
            setAutomationRules(prev => prev.map(r =>
                r.id === matchingRule.id ? { ...r, templates: updatedTemplates } : r
            ));

            setEditingMsgId(null);
        } else {
            alert("Mẫu tin này chưa được liên kết với Automation Rule. Vui lòng cấu hình trong Cài đặt.");
        }
    };

    const getAutomationStatus = (msgId: string) => { const rule = automationRules.find(r => msgId.includes(r.id)); const currentCategory = (contract.items.find(i => i.type === 'Gói Combo')?.item as ComboPackage)?.category; if (rule && rule.enabled && rule.channel === 'zalo_oa') { if (!rule.applyToCategories || rule.applyToCategories.length === 0 || (currentCategory && rule.applyToCategories.includes(currentCategory))) { return { isAuto: true, time: rule.timing.timeOfDay || 'định kỳ' }; } } return { isAuto: false }; };

    // Check if editable: Must match a rule ID
    const canEditTemplate = (msgId: string) => automationRules.some(r => msgId.includes(r.id));

    // Get raw template for editing
    const getRawTemplate = (msgId: string) => {
        const rule = automationRules.find(r => msgId.includes(r.id));
        const currentCategory = (contract.items.find(i => i.type === 'Gói Combo')?.item as ComboPackage)?.category || 'default';
        if (rule) return rule.templates[currentCategory] || rule.templates['default'] || '';
        return '';
    };

    const userAllTeams = [userTeam, ...(user?.secondaryTeams || [])];
    const canCreateGroup = isDirector || userAllTeams.includes('Sale') || userAllTeams.includes('Lễ Tân');

    const renderMessageCard = (msg: MessageTemplate, index: number, isHighlighted: boolean) => {
        const { isAuto, time } = getAutomationStatus(msg.id);
        const isEditable = canEditTemplate(msg.id);

        // Calculate Scheduled Send Date based on window/target
        const targetDate = msg.targetDate ? new Date(msg.targetDate) : null;
        let scheduledDateStr = '';
        if (targetDate) {
            const sendDate = new Date(targetDate);
            sendDate.setDate(sendDate.getDate() - (msg.window.before > 0 ? msg.window.before : 0));
            if (msg.window.before < 0) { sendDate.setDate(sendDate.getDate() + Math.abs(msg.window.before)); }
            scheduledDateStr = sendDate.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
        }

        return (
            <div key={`msg-${index}`} id={`msg-${msg.id}`} className={`p-3 rounded-md border shadow-sm transition-all duration-500 ${isHighlighted ? 'bg-yellow-50 dark:bg-yellow-900/30 border-yellow-400 ring-2 ring-yellow-200 dark:ring-yellow-800' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'}`} >
                <div className="flex justify-between items-center mb-2">
                    <div className="flex flex-col">
                        <h6 className={`font-bold text-xs ${isHighlighted ? 'text-yellow-800 dark:text-yellow-200' : 'text-gray-700 dark:text-gray-200'}`}> {msg.title} </h6>
                        <div className="flex items-center gap-2 mt-0.5">
                            {scheduledDateStr && (
                                <span className="text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded border border-gray-200">
                                    📅 Dự kiến: {scheduledDateStr}
                                </span>
                            )}
                            {isAuto && (
                                <span className="text-[9px] text-blue-600 font-bold bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100 flex items-center gap-1">
                                    <ClockIcon className="h-3 w-3" /> Auto {time && `(${time})`}
                                </span>
                            )}
                        </div>
                    </div>
                    <div className="flex gap-1">
                        {isEditable && (<button onClick={() => setEditingMsgId(msg.id)} className="p-1.5 bg-gray-50 dark:bg-gray-700 border border-app rounded-md text-gray-500 hover:text-yellow-600 transition-colors" title="Chỉnh sửa mẫu tin nhắn" > <PencilIcon className="h-3 w-3" /> </button>)}
                        <button onClick={() => handleCopy(msg.content, index)} className="p-1.5 bg-gray-50 dark:bg-gray-700 border border-app rounded-md text-gray-500 hover:text-blue-600 transition-colors" title="Sao chép nội dung" > {copiedIndex === index ? <CheckIcon className="h-3 w-3 text-green-500" /> : <CopyIcon className="h-3 w-3" />} </button>
                    </div>
                </div>
                {editingMsgId === msg.id ? (<TemplateEditor template={getRawTemplate(msg.id) || msg.content} onSave={(txt) => handleSaveTemplate(msg.id, txt)} onCancel={() => setEditingMsgId(null)} />) : (<div className="group relative cursor-pointer" onClick={() => { if (isEditable) setEditingMsgId(msg.id); }} title={isEditable ? "Bấm để sửa mẫu tin" : ""} > <pre className="whitespace-pre-wrap text-[11px] leading-relaxed text-gray-600 dark:text-gray-300 font-sans bg-gray-50 dark:bg-gray-900/50 p-2 rounded border border-app/50 max-h-40 overflow-y-auto custom-scrollbar group-hover:bg-gray-100 dark:group-hover:bg-gray-800 transition-colors"> {msg.content} </pre> {isEditable && (<div className="absolute inset-0 bg-white/50 dark:bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded"> <span className="bg-white text-gray-800 text-xs font-bold px-3 py-1 rounded-full shadow-md flex items-center gap-1 border border-gray-200"> <PencilIcon className="h-3 w-3" /> Sửa nội dung </span> </div>)} </div>)}
            </div>);
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-app shadow-sm overflow-hidden flex flex-col h-full">
            <div className="p-3 bg-blue-50/50 dark:bg-blue-900/10 border-b border-app flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                        <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 bg-blue-500`}></span>
                        <span className={`relative inline-flex rounded-full h-2 w-2 bg-blue-600`}></span>
                    </span>
                    <h6 className={`font-bold text-xs uppercase text-blue-700 dark:text-blue-300`}>
                        TRỢ LÝ ZALO OA
                    </h6>
                </div>
            </div>

            <div className="p-3 space-y-4 overflow-y-auto custom-scrollbar flex-grow">
                {/* 1. AUTO GROUP */}
                {canCreateGroup && (
                    <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800">
                        <h6 className="font-bold text-xs text-blue-800 dark:text-blue-200 mb-2 uppercase">1. Khởi tạo Nhóm CSKH</h6>
                        {!isGroupCreated ? (
                            <button
                                onClick={handleCreateZaloGroup}
                                disabled={isCreatingGroup}
                                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-md shadow-sm text-xs flex items-center justify-center gap-2 disabled:bg-blue-300 transition-all"
                            >
                                {isCreatingGroup ? (
                                    <>
                                        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        {creationStatus}
                                    </>
                                ) : '🚀 Tạo nhóm & Thêm thành viên'}
                            </button>
                        ) : (
                            <div className="space-y-2">
                                <div className="flex items-center gap-2 text-green-600 text-xs font-bold bg-white p-2 rounded border border-green-200">
                                    <CheckIcon className="h-4 w-4" /> Đã tạo nhóm thành công!
                                </div>
                                {autoWelcomeMsg && (
                                    <div className="animate-fade-in">
                                        <div className="flex justify-between items-center mb-1">
                                            <span className="text-[10px] font-bold text-gray-500 uppercase">Tin nhắn mở đầu:</span>
                                            <button onClick={() => handleCopy(autoWelcomeMsg, 999)} className="text-blue-600 hover:underline text-[10px] flex items-center gap-1">
                                                {copiedIndex === 999 ? <CheckIcon className="h-3 w-3" /> : <CopyIcon className="h-3 w-3" />} Copy
                                            </button>
                                        </div>
                                        <pre className="whitespace-pre-wrap text-[10px] text-gray-600 bg-white p-2 rounded border border-gray-200 h-24 overflow-y-auto">{autoWelcomeMsg}</pre>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* 2. CONTEXT MESSAGES (NOW SORTED) */}
                <div>
                    <h6 className="font-bold text-xs text-gray-500 dark:text-gray-400 mb-2 uppercase flex justify-between items-center">
                        2. Lộ trình Chăm sóc (Dự kiến)
                        {allMessages.length > 0 && <span className="bg-gray-100 text-gray-600 px-1.5 rounded text-[10px]">{allMessages.length} tin</span>}
                    </h6>
                    {allMessages.length > 0 ? (
                        <div className="space-y-3">
                            {allMessages.map((msg, index) => {
                                const isHighlighted = msg.id === highlightedMessageId;
                                return renderMessageCard(msg, index, isHighlighted);
                            })}
                        </div>
                    ) : (
                        <p className="text-xs text-gray-400 italic bg-gray-50 p-2 rounded border border-dashed text-center">Chưa có lịch trình chăm sóc.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CustomerSupportMessages;
