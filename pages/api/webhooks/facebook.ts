
import type { NextApiRequest, NextApiResponse } from 'next';
import { aiService } from '../../../../services/aiService';

// Facebook Webhook Verification Token (This should be in env vars)
const VERIFY_TOKEN = 'studio_pro_fb_verify_token';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method === 'GET') {
        // --- WEBHOOK VERIFICATION ---
        // Facebook sends a GET request to verify the webhook URL
        const mode = req.query['hub.mode'];
        const token = req.query['hub.verify_token'];
        const challenge = req.query['hub.challenge'];

        if (mode && token) {
            if (mode === 'subscribe' && token === VERIFY_TOKEN) {
                console.log('[Facebook Webhook] Verified!');
                return res.status(200).send(challenge);
            } else {
                return res.status(403).send('Forbidden');
            }
        }
    } else if (req.method === 'POST') {
        // --- RECEIVE MESSAGES ---
        const body = req.body;

        if (body.object === 'page') {
            // Iterate over each entry
            for (const entry of body.entry) {
                const webhook_event = entry.messaging[0];
                const sender_psid = webhook_event.sender.id; // Page Scoped ID of the user

                if (webhook_event.message) {
                    const receivedText = webhook_event.message.text;
                    console.log(`[Facebook Webhook] Received from ${sender_psid}: ${receivedText}`);

                    // 1. Process via AI Service
                    const aiResponse = await aiService.processMessage(receivedText);

                    // 2. Mock Sending Reply (In real app, call Graph API here)
                    console.log(`[Facebook Webhook] AI Response to ${sender_psid}: "${aiResponse.text}"`);

                    // IF ACTION = CREATE CONTRACT
                    if (aiResponse.action === 'create_contract' && aiResponse.data) {
                        await aiService.createContractFromChat(aiResponse.data);
                    }
                }
            }
            return res.status(200).send('EVENT_RECEIVED');
        } else {
            return res.status(404).send('Not Found');
        }
    }

    return res.status(405).end(); // Method Not Allowed
}
