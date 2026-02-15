
import { SurchargeRates, CustomerViewConfig, ServicePageConfig, AutomationRule, ZaloApiInfo, ContractConfig } from '../types';
import { COMBO_CATEGORIES } from '../constants';

export const initialStudioInfo = {
    name: 'Tên Studio',
    address: 'Địa chỉ Studio',
    phone: '0000000000',
    email: 'contact@studio.com',
    taxCode: '', // Default Empty
    googleMapLink: '',
    facebookLink: '',
    tiktokLink: '',
    zaloLink: '',
    instagramLink: '', // Added Instagram Link
    bankAccount: {
        bankName: 'MB',
        accountNumber: '0000000000',
        accountHolder: 'TEN CHU TAI KHOAN'
    }
};

export const initialAccountInfo = {
    username: 'admin',
    password: ''
};

export const initialGoogleDriveInfo = {
    accountEmail: '',
    rootFolderId: '',
    backupConfig: {
        enabled: false,
        frequency: 'daily' as 'daily' | 'weekly' | 'monthly',
        destinationFolderId: '',
        lastBackup: null
    }
};

export const initialZaloApiInfo: ZaloApiInfo = {
    appId: '',
    secretKey: '',
    oaId: '',
    // Default Group Templates
    groupTemplates: {
        wedding: '{{id}} CD {{bride}} CR {{groom}}',
        general: '{{id}} chụp {{category}} {{salutation}} {{name}}'
    },
    autoAddMembers: true
};

export const initialGeminiApiInfo = {
    apiKey: ''
};

export const initialGoogleMapsApiInfo = {
    apiKey: ''
};

export const initialNASStorageInfo = {
    enabled: false,
    serverAddress: '',
    sharedFolder: '',
    port: 445,
    protocol: 'SMB' as 'SMB' | 'NFS' | 'WebDAV',
    username: '',
    password: '',
    autoSync: false,
    syncFolder: ''
};

// Initial Contract Configuration for Printable Template
export const initialContractConfig: ContractConfig = {
    companyName: 'Tên Studio',
    companyAddress: 'Địa chỉ Studio',
    companyPhone: '0000000000',
    companyEmail: 'contact@studio.com',
    representative: 'Tên Người Đại Diện',
    representativeRole: 'Quản lý',
    slogan: 'Sự lựa chọn hàng đầu cho các cặp đôi',
    terms: `1. Bên B đặt cọc để giữ chỗ và xác nhận dịch vụ. Tiền cọc không được hoàn lại nếu Bên B hủy hợp đồng.
2. Bên A cam kết thực hiện đầy đủ các dịch vụ đã thỏa thuận trong hợp đồng.
3. Thời gian chụp, trả ảnh có thể thay đổi tùy theo thời tiết, hai bên sẽ thống nhất lại.
4. Bên B có trách nhiệm bảo quản trang phục, đạo cụ khi thuê. Mọi hư hỏng/mất mát sẽ bồi thường theo giá trị thực tế.
5. Hạng mục quà tặng ngày tổ chức không dùng sẽ không trừ tiền và không đổi sang hạng mục khác (trừ hạng mục Makeup có quy định riêng).`
};

// NEW: Initial Automation Rules with mapped IDs to Support Messages
export const initialAutomationRules: AutomationRule[] = [
    // ... existing rules ...
    {
        id: 'sale_remind_shoot', // MATCHES Sale Messages ID prefix
        name: 'Nhắc lịch chụp (Trước 1 ngày)',
        description: 'Tự động gửi tin nhắn nhắc khách hàng về lịch chụp ngày mai, bao gồm giờ makeup và địa chỉ.',
        enabled: true,
        channel: 'manual',
        timing: { value: 1, unit: 'days', type: 'before', timeOfDay: '09:00' },
        applyToCategories: [], // All by default
        templates: {
            default: `Chào {{greetingName}} ❤️\nStudio xin nhắc lịch chụp của {{vocative}} vào ngày mai ({{date}}) nhé.\n\n⏰ Thời gian:\n- Bắt đầu makeup: {{time}}\n- Địa điểm: {{location}}\n\nLưu ý: \n- {{vocative}} vui lòng đến đúng giờ để Ekip đón tiếp chu đáo nhất.\n- Mang theo đồ cá nhân cần thiết.\n\nHẹn gặp {{vocative}} vào ngày mai ạ! ❤️`,
            'Baby': `Chào {{greetingName}} ❤️\nStudio xin nhắc lịch chụp cho bé vào ngày mai ({{date}}) nhé.\n\n⏰ Thời gian: {{time}}\n📍 Địa điểm: {{location}}\n\nLưu ý cho ba mẹ:\n- Nhớ mang theo đồ chơi yêu thích, nước và đồ ăn nhẹ cho bé.\n- Nên cho bé ngủ đủ giấc trước khi đến để bé tươi tỉnh nhất.\n\nHẹn gặp gia đình mình ngày mai ạ! ❤️`
        }
    },
    {
        id: 'sale_post_shoot', // MATCHES Sale Messages
        name: 'Cảm ơn & Hỏi thăm sau chụp',
        description: 'Gửi tin nhắn cảm ơn khách hàng đã vất vả buổi chụp, đồng thời xin feedback về ekip.',
        enabled: true,
        channel: 'manual',
        timing: { value: 1, unit: 'days', type: 'after', timeOfDay: '10:00' },
        applyToCategories: [],
        templates: {
            default: `Chào {{greetingName}},\n\nCảm ơn {{vocative}} đã vất vả cùng EKIP trong buổi chụp hôm qua. Hy vọng {{vocative}} đã có những trải nghiệm vui vẻ.\n\nBộ phận CSKH nhắn tin để hỏi thăm xem {{vocative}} có hài lòng về buổi chụp không? Có điều gì khiến {{vocative}} chưa ưng ý cần Studio rút kinh nghiệm không ạ?\n\nRất mong nhận được chia sẻ của {{vocative}}!`
        }
    },
    {
        id: 'photo_raw_link', // MATCHES Photo Messages (Generic for raw link)
        name: 'Gửi Link ảnh gốc',
        description: 'Thông báo đã có ảnh gốc và hướng dẫn khách chọn ảnh. [Trạng thái: Đã gửi ảnh gốc (Chờ chọn ảnh sửa)]',
        enabled: true,
        channel: 'manual',
        timing: { value: 0, unit: 'days', type: 'after', timeOfDay: '20:00' },
        applyToCategories: [],
        templates: {
            default: `{{studioName}} xin chào❤️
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
⏳ Thời gian trả ảnh đã sửa: Studio trả ảnh theo mốc đã ghi trên hợp đồng: {{editReturnDate}}
Khi {{vocative}} gửi xong danh sách ảnh cần sửa, Studio sẽ xác nhận lại số lượng ảnh (trong gói / phát sinh nếu có) và bắt đầu xử lý ngay ạ.
Cảm ơn {{vocative}} đã tin tưởng {{studioName}} ❤️`
        }
    },
    {
        id: 'photo_return_edit', // MATCHES Photo Messages
        name: 'Trả ảnh sửa (File)',
        description: 'Thông báo đã hoàn thiện ảnh sửa, gửi link file để khách duyệt. [Trạng thái: Đã sửa (Chờ kiểm tra)]',
        enabled: true,
        channel: 'manual',
        timing: { value: 0, unit: 'days', type: 'after' },
        applyToCategories: [],
        templates: {
            default: `Chào {{greetingName}},\nBộ ảnh của mình đã được Team Hậu kỳ chỉnh sửa hoàn thiện rồi đây ạ. Mời {{vocative}} cùng xem nhé:\n\n👉 Link ảnh sửa: {{link}}\n\nNếu cần chỉnh sửa gì thêm, {{vocative}} hãy nhắn lại chi tiết cho Ekip (kèm ảnh chụp màn hình khoanh vùng) nhé.\nNếu đã ưng ý, {{vocative}} nhắn xác nhận **"OK IN"** để Studio tiến hành in ấn ạ!`
        }
    },
    {
        id: 'sale_remind_pickup', // MATCHES Sale Messages
        name: 'Nhắc lịch Lấy đồ (Cưới/Hỏi)',
        description: 'Nhắc khách hàng qua lấy trang phục trước ngày tổ chức.',
        enabled: true,
        channel: 'manual',
        timing: { value: 1, unit: 'days', type: 'before', timeOfDay: '14:00' },
        applyToCategories: ['Cưới Studio'],
        templates: {
            default: `Chào {{greetingName}},\nSắp đến ngày trọng đại rồi! Studio nhắc {{vocative}} lịch lấy trang phục vào ngày mai ({{date}}) nhé.\n\nĐồ đã được giặt hấp và là ủi sẵn sàng tại: {{location}}.\n{{vocative}} ghé Studio để fitting lại lần cuối cho thật vừa vặn và kiểm tra đủ phụ kiện trước khi mang về nha.\n\nChúc {{vocative}} giữ gìn sức khỏe thật tốt!`
        }
    },
    {
        id: 'reception_return', // MATCHES Reception Messages
        name: 'Nhắc lịch Trả đồ',
        description: 'Nhắc khách hàng mang đồ qua trả sau ngày cưới.',
        enabled: true,
        channel: 'manual',
        timing: { value: 1, unit: 'days', type: 'after', timeOfDay: '09:00' },
        applyToCategories: ['Cưới Studio'],
        templates: {
            default: `Chào {{greetingName}},\nHy vọng {{vocative}} đã có một ngày lễ thật trọn vẹn! ❤️\n\nStudio nhắn nhẹ lịch hẹn trả trang phục của mình là ngày mai ({{date}}) ạ.\n{{vocative}} sắp xếp thời gian mang đồ qua Studio giúp EKIP nhé.\nLưu ý: Kiểm tra kỹ phụ kiện đi kèm để tránh thất lạc nha.`
        }
    },
    {
        id: 'reception_product_ready', // MATCHES Reception Messages
        name: 'Thông báo có Ảnh in/Album',
        description: 'Báo khách hàng qua Studio nhận sản phẩm hoàn thiện.',
        enabled: true,
        channel: 'manual',
        timing: { value: 0, unit: 'days', type: 'after' },
        applyToCategories: [],
        templates: {
            default: `Thông báo tới {{greetingName}}!\n\nCác sản phẩm ảnh in (Album, Ảnh phóng...) của mình đã hoàn thiện và hiện có tại Studio rồi ạ.\nMời {{vocative}} ghé qua Studio kiểm tra và rước "siêu phẩm" về nhé.\n\n📍 Địa chỉ: {{location}}\nTrước khi qua, {{vocative}} nhắn trước giúp mình để các bạn Lễ tân chuẩn bị sẵn sàng nha.`
        }
    },
    {
        id: 'sale_congrats_wed', // MATCHES Sale Messages
        name: 'Chúc mừng Ngày cưới',
        description: 'Gửi lời chúc mừng hạnh phúc tới cô dâu chú rể vào đúng ngày lễ.',
        enabled: true,
        channel: 'manual',
        timing: { value: 0, unit: 'days', type: 'after', timeOfDay: '08:00' },
        applyToCategories: ['Cưới Studio'],
        templates: {
            default: `💌 THƯ GỬI TỪ STUDIO\n\nGửi {{greetingName}} thân mến,\nHôm nay là một ngày vô cùng đặc biệt! Thay mặt toàn thể gia đình Studio, chúng mình xin gửi tới hai bạn ngàn lời chúc phúc ngọt ngào nhất. ❤️\n\nCảm ơn hai bạn đã tin tưởng giao phó những khoảnh khắc thanh xuân quý giá nhất cho Studio.\nChúc cuộc sống hôn nhân của hai bạn sẽ luôn ngập tràn tiếng cười và sớm đón thêm thành viên mới nha! 💕\n\nMãi yêu thương!`
        }
    },
    {
        id: 'sale_ask_feedback', // MATCHES Sale Messages
        name: 'Xin đánh giá dịch vụ',
        description: 'Gửi tin nhắn xin feedback cuối cùng khi kết thúc hợp đồng.',
        enabled: true,
        channel: 'manual',
        timing: { value: 3, unit: 'days', type: 'after', timeOfDay: '10:00' },
        applyToCategories: [],
        templates: {
            default: `Chào {{greetingName}},\n\nHành trình của chúng mình đã đi đến đích rồi. Thay mặt toàn thể Studio, cảm ơn chân thành nhất tới {{vocative}}.\n\nĐể nâng cao chất lượng dịch vụ, Studio rất mong nhận được những chia sẻ, đánh giá thật lòng của {{vocative}} về trải nghiệm vừa qua.\n\nRất mong có dịp được phục vụ gia đình mình trong những sự kiện tiếp theo!\nThân mến!`
        }
    }
];

export const initialSurchargeRates: SurchargeRates = {
    makeup: {
        travelFeePerKm: 20000,
        travelFeeSalaryPerKm: 10000,
    },
    photo: {
        engagementExtra: 1600000,
        engagementExtraSalary: 600000,
        weddingExtra: 1900000,
        weddingExtraSalary: 700000,
        combinedExtra: 2500000,
        combinedExtraSalary: 900000,
        travelSurcharge: 300000,
        travelSurchargeSalary: 200000,
    },
    edit: {
        extraPerPhoto: 50000,
        extraPerPhotoSalary: 10000,
        byCategory: {
            'Cưới Studio': { price: 50000, salary: 10000 },
            'Baby': { price: 20000, salary: 4000 },
            'Gia đình': { price: 40000, salary: 8000 },
            'Concept': { price: 40000, salary: 8000 },
            'Sinh Nhật': { price: 40000, salary: 8000 },
            'Bầu': { price: 40000, salary: 8000 },
            'Couple': { price: 50000, salary: 10000 },
            'Kỷ yếu': { price: 40000, salary: 8000 },
        }
    },
    personnelPolicy: {
        generalRules: [
            "Văn hóa phục vụ: Luôn giữ thái độ nhiệt tình, vui vẻ, tạo năng lượng tích cực nhất để mang lại sự hài lòng tối đa cho khách hàng.",
            "Tôn chỉ: Luôn Lấy Studio làm cốt lõi trong mọi hoạt động và quyết định.",
            "Sáng kiến & Cải tiến: Mỗi ý tưởng cải tiến quy trình/hiệu quả sẽ có thưởng nóng tùy vào mức độ hiệu quả thực tế.",
            "Thời gian làm việc: 08:00 - 18:00. Nghỉ trưa 1 tiếng linh động theo khách hàng thực tế (12h-13h).",
            "Đồng phục: Mặc đồng phục 100% khi đi làm. Đầu tóc gọn gàng.",
            "Văn hóa điện thoại: Tuyệt đối KHÔNG sử dụng điện thoại làm việc riêng khi đang phục vụ khách hàng."
        ],
        cultureRules: [
            "Chủ động hỗ trợ đồng nghiệp khi rảnh việc.",
            "Giữ gìn vệ sinh chung, sắp xếp đồ đạc gọn gàng.",
            "Góp ý thẳng thắn, tôn trọng, không bàn tán tiêu cực."
        ],
        leavePolicy: "Nghỉ 3 ngày/tháng (Có lương). Không nghỉ T7, CN.",
        imageUsageRules: [
            "Không tự ý sử dụng hình ảnh khách khi chưa xin phép.",
            "100% hình ảnh đăng cá nhân PHẢI GẮN THẺ Studio."
        ],
        promotionPath: [
            { level: 1, title: 'THỰC TẬP SINH / THỬ VIỆC', description: 'Làm quen văn hóa và quy trình', color: 'gray' },
            { level: 2, title: 'NHÂN VIÊN CHÍNH THỨC', description: 'Đảm nhiệm công việc độc lập', color: 'blue' },
            { level: 3, title: 'CHUYÊN VIÊN (SENIOR)', description: 'Phụ trách các Hợp đồng quan trọng', color: 'purple' },
            { level: 4, title: 'TRƯỞNG NHÓM (LEADER)', description: 'Quản lý team và chất lượng đầu ra', color: 'orange' },
            { level: 5, title: 'QUẢN LÝ BỘ PHẬN / PGĐ', description: 'Điều hành chiến lược Studio', color: 'red' }
        ],
        teams: {
            'Sale': {
                mission: [],
                responsibilities: {
                    customer: [
                        "Tốc độ phản hồi: Trả lời tin nhắn/cuộc gọi trong vòng 5 phút (giờ làm việc).",
                        "Trung thực: Tư vấn đúng dịch vụ, không hứa hẹn những điều Studio không thể đáp ứng (thời gian có ảnh, tặng đồ ngoài quy định...).",
                        "Đồng hành: Theo sát khách từ lúc ký HĐ đến khi trả ảnh. Là người giải quyết khiếu nại đầu tiên.",
                        "Chăm sóc sau bán: Xin feedback, chúc mừng ngày cưới/sinh nhật."
                    ],
                    studio: [
                        "Dữ liệu App: Tạo Hợp đồng với thông tin chính xác 100% (SĐT, Ngày chụp, Gói). Sai thông tin => Phạt.",
                        "Tài chính: Thu đủ cọc, nhắc lịch thanh toán đúng hạn. Không tự ý giảm giá quá quy định.",
                        "KPI: Đạt chỉ tiêu doanh số cá nhân và hỗ trợ team.",
                        "Bảo vệ thương hiệu: Không nói xấu đối thủ, giữ hình ảnh chuyên nghiệp trên MXH."
                    ]
                },
                salaryMode: "Lương cứng + Hoa hồng (4%)",
                specificRules: [
                    "Kỳ hạn trả lương: Chốt công cuối tháng, thanh toán vào Ngày 10 tháng sau.",
                    "Thưởng chuyên cần: 300.000 đ/tháng (Đi làm đủ công, không vi phạm nội quy, không đi muộn quá 2 lần/tháng, không nghỉ phép vào T7, CN).",
                    "QUY ĐỊNH BẮT BUỘC VỀ APP (100%): Hệ thống chỉ tính hoa hồng/thù lao khi nhân viên Xác nhận hoàn thành trên App.",
                    "- Quên xác nhận = Không được tính công (dù thực tế có làm).",
                    "- Xác nhận sai/khống = Phạt vi phạm quy chế gian lận (Trừ 200% giá trị)."
                ],
                kpiBonus: [
                    "Thưởng Feedback: 50.000đ/review 5 sao (Chỉ áp dụng Cưới Studio)."
                ],
                commissionSteps: [
                    { step: 1, title: "Ký Hợp Đồng & Đặt cọc", rewardLabel: "Nhận 50% (2%)", description: "Khách đã ký HĐ and thanh toán cọc. Sale tạo HĐ trên App đầy đủ thông tin." },
                    { step: 2, title: "Hoàn tất & Feedback", rewardLabel: "Nhận 50% (2%)", description: "Khách đã thanh toán 100%. Đã bàn giao sản phẩm và có đánh giá từ khách." }
                ],
                kpiTable: {
                    columns: ["Mốc HĐ (>=)", "Mức thưởng"],
                    rows: [
                        { label: "18 HĐ", value: "1.000.000 đ" },
                        { label: "25 HĐ", value: "1.500.000 đ" },
                        { label: "30 HĐ", value: "2.000.000 đ" }
                    ]
                }
            },
            'Lễ Tân': {
                mission: [],
                responsibilities: {
                    customer: [
                        "Bộ mặt Studio: Luôn đứng dậy chào, mỉm cười khi khách vào/ra.",
                        "Thử đồ (Fitting): Theo sát khách, hỗ trợ cài váy, chỉnh form. Tuyệt đối không để khách tự xoay sở.",
                        "Tư vấn tận tâm: Giúp khách chọn trang phục phù hợp vóc dáng, không ép khách chọn đồ cũ/hỏng.",
                        "Chu đáo: Mời nước, quan tâm đến người nhà đi cùng khách."
                    ],
                    studio: [
                        "Kiểm soát tài sản: Kiểm tra kỹ tình trạng đồ (rách, bẩn, phụ kiện) TRƯỚC và SAU khi khách thuê. Mọi lỗi phải báo khách ký xác nhận.",
                        "Vận hành App: Cập nhật trạng thái \"Đã lấy\", \"Đã trả\" ngay lập tức để kho được đồng bộ.",
                        "Vệ sinh: Giữ gìn showroom, phòng thay đồ gọn gàng, sạch sẽ.",
                        "Bảo mật: Không tiết lộ thông tin khách hàng ra ngoài."
                    ]
                },
                salaryMode: "Lương cứng + Thưởng hoàn thành & OT",
                specificRules: [
                    "Trang phục: Mặc đồng phục chỉnh tề, makeup nhẹ nhàng khi đứng quầy.",
                    "Ca gãy: Sẵn sàng hỗ trợ khách thử đồ ngoài giờ hành chính (tính OT).",
                    "App: Phải cập nhật tồn kho Voucher/Quà tặng hàng ngày."
                ],
                kpiBonus: [
                    "Thưởng Feedback: 50.000đ/review 5 sao có nhắc tên nhân viên.",
                    "Thưởng Upsale: Nhận hoa hồng khi bán thêm sản phẩm/dịch vụ (Váy, Ảnh)."
                ]
            },
            'Photo': {
                mission: [],
                responsibilities: {
                    customer: [
                        "Thái độ: Luôn vui vẻ, nhiệt tình hướng dẫn tạo dáng. Không tỏ thái độ mệt mỏi/khó chịu.",
                        "Tôn trọng: Lắng nghe mong muốn của khách về góc mặt, kiểu dáng.",
                        "Riêng tư: Không đăng ảnh \"dìm hàng\" hoặc ảnh chưa chỉnh sửa của khách lên MXH cá nhân khi chưa được phép.",
                        "Đúng giờ: Có mặt trước giờ chụp 15p để setup."
                    ],
                    studio: [
                        "Thiết bị: Bảo quản máy móc, đèn đóm cẩn thận. Báo cáo hỏng hóc ngay lập tức.",
                        "Dữ liệu: Upload file gốc lên Drive đúng hạn (trong 24h). Đặt tên thư mục đúng quy chuẩn.",
                        "App: Bấm \"Xác nhận xong\" ngay sau buổi chụp để tính lương.",
                        "Teamwork: Phối hợp nhịp nhàng với Makeup và Lễ Tân."
                    ]
                },
                salaryMode: "Lương cứng + Lương sản phẩm (Show)",
                specificRules: [
                    "File gốc: Trả file chậm quá 24h phạt 500.000đ/lần.",
                    "Thẻ nhớ: Format thẻ nhớ sau khi đã backup xong lên Server và Drive (giữ thẻ tối thiểu 3 ngày).",
                    "Trang phục: Mặc áo tối màu, lịch sự khi đi chụp."
                ],
                kpiBonus: [
                    "Thưởng Feedback: 50.000đ/review 5 sao khen ngợi photographer.",
                    "Thưởng Upsale: Nhận hoa hồng khi bán thêm sản phẩm/dịch vụ (Váy, Ảnh)."
                ]
            },
            'Makeup': {
                mission: [],
                responsibilities: {
                    customer: [
                        "Tập trung khách hàng: Trọng tâm mọi câu chuyện luôn hướng về cô dâu, khách hàng để tạo không khí thoải mái, tích cực.",
                        "Văn hóa nói chuyện: Tuyệt đối không bàn tán chuyện đời tư, không thảo luận về các vấn đề tiêu cực hoặc nói xấu đồng nghiệp.",
                        "Đạo đức nghề nghiệp: Tuyệt đối không chê bai hoặc nhắc đến đối thủ cạnh tranh trước mặt khách hàng.",
                        "Thân thiện: Luôn giữ thái độ niềm nở, lắng nghe mong muốn để tư vấn layout phù hợp nhất."
                    ],
                    studio: [
                        "Đúng giờ: Luôn có mặt sớm để chuẩn bị cốp đồ, không bao giờ trễ giờ dẹp của khách.",
                        "Vệ sinh dụng cụ: Cốp đồ, cọ, bông mút phải luôn sạch sẽ. Dọn dẹp bàn trang điểm ngay sau khi xong việc.",
                        "Vận hành App: Bấm 'Xác nhận xong' sau mỗi ca làm việc để hệ thống ghi nhận lương sản phẩm.",
                        "Phối hợp: Nếu làm tại nhà khách, phải take care khách cùng Photo trong suốt buổi chụp và hỗ trợ tẩy trang cuối buổi."
                    ]
                },
                salaryMode: "Lương sản phẩm (Theo Show)",
                specificRules: [
                    "Dụng cụ: Tự trang bị cốp đồ cơ bản. Studio hỗ trợ màu mắt/son hot trend.",
                    "Tác phong: Ăn mặc lịch sự, gọn gàng khi đi show."
                ],
                kpiBonus: [
                    "Thưởng Show: Theo makeup look và thời gian (Ăn hỏi, Cưới, Tiệc).",
                    "Thưởng Feedback: 50.000đ/review 5 sao (Chỉ áp dụng Cưới Studio)."
                ]
            }
        }
    }
};

// Default Configs for each service page to avoid empty states
const defaultServicePages: ServicePageConfig[] = COMBO_CATEGORIES.map(category => {
    let heroImage = 'https://images.unsplash.com/photo-1511285560982-1351cdeb9821?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80';
    let slogan = 'Lưu giữ khoảnh khắc thanh xuân';
    let description = 'Dịch vụ chụp ảnh chuyên nghiệp, tận tâm.';
    let eduContent = '';

    if (category === 'Cưới Studio') {
        heroImage = 'https://images.unsplash.com/photo-1519741497674-611481863552?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80';
        slogan = 'Đơn Giản • Tinh Tế • Vượt Thời Gian';
        description = 'Tôn vinh vẻ đẹp tự nhiên và những cảm xúc chân thật nhất. Chúng tôi theo đuổi phong cách nhiếp ảnh nhẹ nhàng, không phô trương, để câu chuyện tình yêu của bạn được kể lại một cách thuần khiết và mãi vẹn nguyên giá trị theo năm tháng.';
        eduContent = 'Phong cách Minimalist: Tập trung tuyệt đối vào cảm xúc của cô dâu chú rể.';
    } else if (category === 'Baby') {
        heroImage = 'https://images.unsplash.com/photo-1519689680058-324335c77eba?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80';
        slogan = 'Thiên thần nhỏ của ba mẹ';
        description = 'Chụp ảnh cho bé yêu với các concept ngộ nghĩnh, đáng yêu.';
        eduContent = 'Lưu ý khi chụp cho bé: Chọn giờ bé tỉnh táo, mang theo đồ chơi yêu thích và đồ ăn nhẹ...';
    }

    return {
        category,
        heroImage,
        slogan,
        description,
        eduContent,
        heroVideoUrl: '' // Default empty
    };
});

export const initialCustomerViewConfig: CustomerViewConfig = {
    imageUrl: 'https://images.unsplash.com/photo-1511285560982-1351cdeb9821?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80',
    position: { x: 50, y: 50 },
    zoom: 100,
    aboutImageUrl: 'https://images.unsplash.com/photo-1554048612-387768052bf7?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
    serviceCardConfig: {
        imageUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80',
        position: { x: 50, y: 50 },
        zoom: 100
    },
    enableSnowEffect: false,
    servicePages: defaultServicePages
};
