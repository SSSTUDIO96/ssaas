
import { SalaryRules, SalaryRuleVersion } from '../types';

export const initialSalaryRules: SalaryRules = {
    otRate: 30000,
    standardWorkingDays: 26,
    enabledSalaryTeams: [], // Start with NO teams enabled by default

    bonuses: {
        attendance: {
            amount: 500000,
            maxLeaveDays: 2,
        },
        fiveStarRating: {
            amount: 50000,
            condition: "Chỉ áp dụng Cưới Studio"
        },
        excellentStaff: 1000000,
        kpi: {
            sale: [
                { threshold: 30, amount: 2000000 },
                { threshold: 25, amount: 1500000 },
                { threshold: 18, amount: 1000000 },
            ]
        }
    },

    penalties: {
        'time_attendance': [
            { id: 'time_late', content: 'Đi muộn / về sớm / vắng không báo', amount: 50000 },
            { id: 'time_checkin', content: 'Không điểm danh/không xin phép đúng quy trình', amount: 50000 },
            { id: 'time_attitude', content: 'Trang phục, vệ sinh cá nhân, thái độ thiếu chuyên nghiệp trước khách', amount: 100000 },
            { id: 'time_private', content: 'Làm việc riêng khi đang tiếp khách / chụp / makeup', amount: 100000 }
        ],
        'sales_process': [
            { id: 'sale_quote', content: 'Báo giá sai, hứa sai chính sách (giá/khuyến mãi/ảnh sửa/thời gian trả)', amount: 200000 },
            { id: 'sale_input', content: 'Không nhập/nhập sai thông tin hợp đồng, thiếu chữ ký/thiếu cọc', amount: 100000 },
            { id: 'sale_confirm', content: 'Không xác nhận lịch hẹn, không nhắc khách trước lịch', amount: 100000 },
            { id: 'sale_miss', content: 'Bỏ sót quyền lợi gói, tư vấn gây hiểu nhầm làm phát sinh khiếu nại', amount: 200000 }
        ],
        'service_quality': [
            { id: 'service_late', content: 'Makeup trễ giờ gây trễ lịch chụp', amount: 200000 },
            { id: 'service_prep', content: 'Thiếu dụng cụ/đạo cụ/đồ (váy, phụ kiện) do không chuẩn bị checklist', amount: 150000 },
            { id: 'service_attitude', content: 'Thái độ với khách: cáu gắt, nói chuyện thiếu tôn trọng, tranh cãi', amount: 500000 },
            { id: 'service_concept', content: 'Chụp sai concept, sai background, sai bố cục theo brief đã chốt', amount: 300000 }
        ],
        'asset_management': [
            { id: 'asset_damage', content: 'Làm hư/hỏng/mất đồ (váy – vest – phụ kiện – máy móc – thẻ nhớ – đèn) do chủ quan', amount: 500000 },
            { id: 'asset_check', content: 'Không kiểm kê đầu/ cuối ca, không bàn giao', amount: 50000 },
            { id: 'asset_clean', content: 'Không vệ sinh, bảo quản sai quy định', amount: 50000 }
        ],
        'file_data': [
            { id: 'file_backup', content: 'Mất dữ liệu do không backup theo quy trình', amount: 2000000 },
            { id: 'file_export', content: 'Xuất sai thư mục, sai tên mã hợp đồng, sai định dạng giao ảnh', amount: 50000 },
            { id: 'file_leak', content: 'Lộ link ảnh, gửi nhầm ảnh khách khác', amount: 200000 },
            { id: 'file_deadline', content: 'Trễ deadline do không cập nhật trạng thái, không báo sớm khi quá tải', amount: 100000 }
        ],
        'retouch_handover': [
            { id: 'retouch_wrong', content: 'Sửa sai tone/màu/da, làm méo mặt, sai yêu cầu khách đã ghi chú', amount: 100000 },
            { id: 'retouch_missing', content: 'Giao thiếu ảnh/sai ảnh, không đúng số lượng ảnh sửa theo gói', amount: 100000 },
            { id: 'retouch_note', content: 'Không lưu “ghi chú sửa” dẫn tới khách phải nhắc lại nhiều lần', amount: 50000 }
        ],
        'customer_service': [
            { id: 'cs_slow', content: 'Trả lời chậm/tắt máy, bỏ sót tin nhắn khách', amount: 50000 },
            { id: 'cs_prep', content: 'Hẹn khách lấy ảnh/đồ nhưng không chuẩn bị', amount: 100000 },
            { id: 'cs_info', content: 'Nói sai thông tin, đổ lỗi, làm căng thẳng tình huống', amount: 200000 }
        ],
        'discipline_security': [
            { id: 'sec_image', content: 'Tự ý dùng hình khách để đăng khi chưa được phép', amount: 200000 },
            { id: 'sec_data', content: 'Chia sẻ dữ liệu nội bộ, giá vốn, file preset, quy trình', amount: 1000000 },
            { id: 'sec_moonlight', content: 'Nhận job riêng cạnh tranh trực tiếp trong giờ làm/ dùng tài nguyên studio', amount: 2000000 }
        ]
    },

    sale: [
        {
            category: 'Cưới Studio',
            type: 'percent',
            value: 4,
            paymentPhase: 'custom',
            phases: [
                { phase: 'contract_signing', value: 2 },
                { phase: 'completion', value: 2 }
            ]
        },
        { category: 'Baby', type: 'percent', value: 4, paymentPhase: 'after_delivery' },
        { category: 'Gia đình', type: 'percent', value: 4, paymentPhase: 'after_delivery' },
        { category: 'Sinh Nhật', type: 'percent', value: 4, paymentPhase: 'after_delivery' },
        { category: 'Bầu', type: 'percent', value: 4, paymentPhase: 'after_delivery' },
        { category: 'Concept', type: 'percent', value: 4, paymentPhase: 'after_delivery' },
        { category: 'Couple', type: 'percent', value: 4, paymentPhase: 'after_delivery' },
        { category: 'Kỷ yếu', type: 'percent', value: 4, paymentPhase: 'after_delivery' },
    ],
    reception: [
        {
            category: 'Cưới Studio',
            type: 'percent',
            value: 3,
            paymentPhase: 'custom',
            phases: [
                { phase: 'after_shoot', value: 1 },
                { phase: 'engagement_return', value: 1 },
                { phase: 'completion', value: 1 }
            ]
        },
        { category: 'Baby', type: 'percent', value: 3, paymentPhase: 'after_delivery' },
        { category: 'Gia đình', type: 'percent', value: 3, paymentPhase: 'after_delivery' },
        { category: 'Sinh Nhật', type: 'percent', value: 3, paymentPhase: 'after_delivery' },
        { category: 'Bầu', type: 'percent', value: 3, paymentPhase: 'after_delivery' },
        { category: 'Concept', type: 'percent', value: 3, paymentPhase: 'after_delivery' },
        { category: 'Couple', type: 'percent', value: 3, paymentPhase: 'after_delivery' },
        { category: 'Kỷ yếu', type: 'percent', value: 3, paymentPhase: 'after_delivery' },
    ],
    photo: {
        'Cưới Studio': { perConcept: 100000, perPhoto: 10000, eventDay: { engagement: 1000000, wedding: 1500000, combo: 2200000 }, travelSurcharge: 200000 },
        'Couple': { perConcept: 150000, perPhoto: 10000 },
        'Baby': { perConcept: 100000, perPhoto: 5000 },
        'Gia đình': { perConcept: 120000, perPhoto: 8000 },
        'Concept': { perConcept: 120000, perPhoto: 8000 },
        'Sinh Nhật': { perConcept: 100000, perPhoto: 8000 },
        'Bầu': { perConcept: 120000, perPhoto: 8000 },
        'Kỷ yếu': { perConcept: 0, perPhoto: 8000 },
    },
    // MAKEUP NHÂN VIÊN CHÍNH THỨC
    makeup: {
        'Cưới Studio': { studio: { firstConcept: 200000, nextConcept: 100000 }, eventDay: { base: 250000, travelFeePerKm: 10000 } },
        'Couple': { studio: { firstConcept: 150000, nextConcept: 70000 }, eventDay: { base: 250000, travelFeePerKm: 10000 } },
        'Baby': { studio: { firstConcept: 60000, nextConcept: 30000 }, eventDay: { base: 0, travelFeePerKm: 10000 } },
        'Gia đình': { studio: { firstConcept: 120000, nextConcept: 60000 }, eventDay: { base: 0, travelFeePerKm: 10000 } },
        'Concept': { studio: { firstConcept: 150000, nextConcept: 70000 }, eventDay: { base: 0, travelFeePerKm: 10000 } },
        'Sinh Nhật': { studio: { firstConcept: 100000, nextConcept: 50000 }, eventDay: { base: 0, travelFeePerKm: 10000 } },
        'Bầu': { studio: { firstConcept: 120000, nextConcept: 60000 }, eventDay: { base: 0, travelFeePerKm: 10000 } },
        'Kỷ yếu': { studio: { firstConcept: 150000, nextConcept: 0 }, eventDay: { base: 0, travelFeePerKm: 10000 } },
    },
    // FREELANCER (BAO GỒM MAKEUP & PHOTO)
    freelancer: {
        dailyWage: 0,
        mealAllowance: 30000,
        kpi: [
            { threshold: 10, amount: 200000 },
            { threshold: 20, amount: 500000 },
        ],
        photo: {
            'Cưới Studio': { perConcept: 150000, perPhoto: { baseRate: 10000, tierThreshold: 50, tierRate: 15000 }, eventDay: { engagement: 1200000, wedding: 1800000, combo: 2800000 }, travelSurcharge: 200000 },
            'Couple': { perConcept: 150000, perPhoto: 10000 },
            'Baby': { perConcept: 100000, perPhoto: 5000 },
            'Gia đình': { perConcept: 120000, perPhoto: 8000 },
            'Concept': { perConcept: 120000, perPhoto: 8000 },
            'Sinh Nhật': { perConcept: 100000, perPhoto: 8000 },
            'Bầu': { perConcept: 120000, perPhoto: 8000 },
            'Kỷ yếu': { perConcept: 0, perPhoto: 8000 },
        },
        makeup: {
            'Cưới Studio': { studio: { firstConcept: 240000, nextConcept: 120000 }, eventDay: { base: 350000, travelFeePerKm: 12000 } },
            'Couple': { studio: { firstConcept: 200000, nextConcept: 80000 }, eventDay: { base: 350000, travelFeePerKm: 12000 } },
            'Baby': { studio: { firstConcept: 70000, nextConcept: 40000 }, eventDay: { base: 0, travelFeePerKm: 12000 } },
            'Gia đình': { studio: { firstConcept: 200000, nextConcept: 100000 }, eventDay: { base: 0, travelFeePerKm: 12000 } },
            'Concept': { studio: { firstConcept: 200000, nextConcept: 80000 }, eventDay: { base: 0, travelFeePerKm: 12000 } },
            'Sinh Nhật': { studio: { firstConcept: 200000, nextConcept: 80000 }, eventDay: { base: 0, travelFeePerKm: 12000 } },
            'Bầu': { studio: { firstConcept: 200000, nextConcept: 80000 }, eventDay: { base: 0, travelFeePerKm: 12000 } },
            'Kỷ yếu': { studio: { firstConcept: 200000, nextConcept: 0 }, eventDay: { base: 0, travelFeePerKm: 12000 } },
        },
        reception: [
            { category: 'Cưới Studio', value: 2 },
            { category: 'Baby', value: 1 },
            { category: 'Gia đình', value: 1 },
            { category: 'Sinh Nhật', value: 1 },
            { category: 'Bầu', value: 1 },
            { category: 'Concept', value: 1 },
            { category: 'Couple', value: 2 },
            { category: 'Kỷ yếu', value: 2 },
        ]
    },
    apprentice: {
        productSalaryRate: 70,
        bonusRate: 60
    },
    director: {
        photo: {},
        makeup: {},
        reception: [],
        sale: [],
        upsell: { printProduct: { photo: 0, reception: 0 }, extraRental: { reception: 0 } },
        customTeams: {}
    },
    upsell: {
        printProduct: { photo: 5, reception: 3 },
        extraRental: { reception: 8 }
    }
};

export const initialSalaryRuleHistory: SalaryRuleVersion[] = [
    { effectiveDate: '2025-01-01', rules: initialSalaryRules }
];

export const getRuleForDate = (history: SalaryRuleVersion[], dateStr: string | Date): SalaryRules => {
    const date = new Date(dateStr);
    const sorted = [...history].sort((a, b) => new Date(b.effectiveDate).getTime() - new Date(a.effectiveDate).getTime());
    const match = sorted.find(v => new Date(v.effectiveDate) <= date);
    return match ? match.rules : sorted[sorted.length - 1].rules;
};
