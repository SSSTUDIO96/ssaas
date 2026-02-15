
import type { NextApiRequest, NextApiResponse } from 'next';
import { aiService } from '../../../../services/aiService';

// Zalo Webhook format is slightly different
// Usually verifies via logic or simple POST reception

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method === 'POST') {
        const body = req.body;
        console.log('[Zalo Webhook] Received Event:', body.event_name);

        // Zalo Message Event
        if (body.event_name === 'user_send_text' && body.message) {
            const senderId = body.sender.id;
            const text = body.message.text;

            console.log(`[Zalo Webhook] Received from ${senderId}: ${text}`);

            // 1. Process via AI Service
            // Context here might fetch previous messages from DB
            const aiResponse = await aiService.processMessage(text);

            // 2. Mock Sending Reply (Call Zalo OA API)
            console.log(`[Zalo Webhook] AI Response to ${senderId}: "${aiResponse.text}"`);

            // 3. Post-Sales Logic (Future)
            // if (aiResponse.action === 'check_status') { ... }
        }

        return res.status(200).json({ message: 'Success' });
    }

    return res.status(405).end();
}
