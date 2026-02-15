
import { initialContracts } from '../data/contractsData';

// Placeholder for OpenAI/Gemini API Client
// import OpenAI from 'openai';

interface AIResponse {
    text: string;
    action?: 'none' | 'send_pricing' | 'collect_deposit_info' | 'create_contract';
    data?: any;
}

// Simulating a Knowledge Base with Empathetic Persona
const KNOWLEDGE_BASE = [
    {
        keywords: ['giá', 'chi phí', 'bao nhiêu', 'bảng giá'],
        answer: "Dạ, vấn đề chi phí luôn là điều dâu rể quan tâm nhất phải không ạ? ❤️ Bên em hiểu điều đó nên đã thiết kế các gói chụp rất linh hoạt, chỉ từ 5.000.000 VNĐ thôi ạ. Không biết mình đang dự định ngân sách khoảng bao nhiêu để em tư vấn gói phù hợp nhất, tiết kiệm nhất cho mình nhé?",
        action: 'send_pricing'
    },
    {
        keywords: ['địa điểm', 'chụp ở đâu', 'phim trường'],
        answer: "Chụp ảnh cưới là kỷ niệm để đời nên chọn địa điểm cũng đau đầu lắm đúng không ạ? 😊 Bên em có Studio style Hàn Quốc nhẹ nhàng, hoặc nếu anh chị thích tự nhiên thì Hồ Tây hay Phố Cổ mùa này đẹp mê ly luôn. Mình thích phong cách lãng mạn hay hiện đại để em gửi mẫu ảnh cho mình dễ hình dung nha?",
        action: 'none'
    },
    {
        keywords: ['váy', 'trang phục', 'áo cưới', 'xấu', 'lo'],
        answer: "Ôi mình đừng lo lắng quá nha! 🌸 Mỗi cô dâu đều có nét đẹp riêng, và nhiệm vụ của bên em là tôn lên nét đẹp đó ạ. Studio có hơn 200 mẫu váy từ nhẹ nhàng đến lộng lẫy, các bạn stylist bên em sẽ tư vấn và hỗ trợ mình thử đến khi nào ưng ý thì thôi ạ. Hôm nào rảnh mình ghé em thử váy nhé?",
        action: 'none'
    },
    {
        keywords: ['mệt', 'sợ', 'ngại', 'không biết diễn'],
        answer: "Em hiểu tâm lý này lắm ạ, ai đi chụp lần đầu cũng ngại hết á! 😊 Nhưng anh chị yên tâm, Ekip bên em siêu vui tính, sẽ hướng dẫn mình từng dáng tay, ánh mắt luôn. Mình cứ coi như đi chơi, đi hẹn hò thôi, ảnh đẹp cứ để bên em lo ạ! ❤️",
        action: 'none'
    },
    {
        keywords: ['đặt cọc', 'chốt', 'ký hợp đồng', 'stk', 'số tài khoản'],
        answer: "Dạ tuyệt vời quá ạ! Em cảm ơn anh chị đã tin tưởng Studio. ❤️ Để em giữ lịch đẹp nhất cho mình, anh chị cọc giúp em 30% nhé. Em sẽ tạo Hợp đồng và gửi lại ngay để mình yên tâm ạ. Anh chị cho em xin: Họ tên, SĐT và Ngày dự định chụp nha!",
        action: 'collect_deposit_info'
    }
];

class AIService {
    private apiKey: string;

    constructor(apiKey?: string) {
        this.apiKey = apiKey || ''; // In future, use this for OpenAI
    }

    /**
     * MAIN FUNCTION: Analyze customer message and return response
     * @param message User's message string
     * @param context (Optional) Previous conversation history
     */
    async processMessage(message: string, context: any[] = []): Promise<AIResponse> {
        console.log(`[AI Service] Processing: "${message}"`);

        const lowerMsg = message.toLowerCase();

        // 1. Check for specific intents based on keywords
        for (const entry of KNOWLEDGE_BASE) {
            if (entry.keywords.some(k => lowerMsg.includes(k))) {
                return {
                    text: entry.answer,
                    action: entry.action as any
                };
            }
        }

        // 2. Mock Contract Creation Parsing
        if (lowerMsg.includes('tên:') && lowerMsg.includes('sđt:')) {
            const nameMatch = message.match(/Tên:\s*([^,.\n]+)/i);
            const phoneMatch = message.match(/SĐT:\s*(\d+)/i);

            if (nameMatch && phoneMatch) {
                return {
                    text: `Dạ em đã nhận thông tin của anh/chị ${nameMatch[1]} rồi ạ! ❤️ Em đang tạo hợp đồng ngay đây, anh/chị đợi em một xíu xiu nhé...`,
                    action: 'create_contract',
                    data: {
                        name: nameMatch[1].trim(),
                        phone: phoneMatch[1].trim()
                    }
                };
            }
        }

        // Default Empathetic Fallback
        return {
            text: "Dạ em đây ạ! ❤️ Em luôn ở đây lắng nghe mình. Anh/chị đang băn khoăn hay cần tâm sự về kế hoạch cưới cứ chia sẻ với em nhé, em sẵn sàng hỗ trợ hết mình ạ! (Đây là tin nhắn tự động nhưng chứa đầy tình cảm đó nha 😊)",
            action: 'none'
        };
    }

    /**
     * AUTO CONTRACT CREATION (Mock)
     */
    async createContractFromChat(data: { name: string, phone: string, packageId?: string }) {
        console.log("[AI Service] Auto-creating contract for:", data);
        // This would import 'contractService' and call the real create function.
        // For now, we return a success signal.
        return {
            success: true,
            contractId: `HD-${new Date().getTime().toString().slice(-6)}`,
            message: "Hợp đồng đã được tạo thành công! Anh/chị check Zalo/SMS để xem nhé."
        };
    }
}

// Singleton export
export const aiService = new AIService('');
