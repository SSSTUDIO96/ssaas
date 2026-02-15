
import React, { useState, useEffect, useRef } from 'react';
import { aiService } from '../services/aiService';

const AiSimulatorPage = () => {
    const [messages, setMessages] = useState<{ role: 'user' | 'ai'; text: string; time: string }[]>([
        { role: 'ai', text: 'Chào anh/chị ạ! Em là trợ lý ảo của Studio. Em có thể giúp gì cho mình hôm nay ạ? ❤️', time: new Date().toLocaleTimeString() }
    ]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isTyping]);

    const handleSend = async () => {
        if (!input.trim()) return;

        const userMsg = input;
        setInput('');

        // Add User Message
        setMessages(prev => [...prev, { role: 'user', text: userMsg, time: new Date().toLocaleTimeString() }]);

        setIsTyping(true);

        // Simulate Network Delay
        setTimeout(async () => {
            try {
                const response = await aiService.processMessage(userMsg);

                setMessages(prev => [...prev, {
                    role: 'ai',
                    text: response.text,
                    time: new Date().toLocaleTimeString()
                }]);

                // Handle Actions (Mock)
                if (response.action === 'create_contract' && response.data) {
                    const contractRes = await aiService.createContractFromChat(response.data);
                    setMessages(prev => [...prev, {
                        role: 'ai',
                        text: `[SYSTEM]: ${contractRes.message} (ID: ${contractRes.contractId})`,
                        time: new Date().toLocaleTimeString()
                    }]);
                }

            } catch (error) {
                setMessages(prev => [...prev, { role: 'ai', text: 'Hic, em bị lỗi kết nối rồi ạ. Anh/chị thử lại sau giúp em nhé!', time: new Date().toLocaleTimeString() }]);
            } finally {
                setIsTyping(false);
            }
        }, 1000);
    };

    return (
        <div className="flex flex-col h-screen bg-gray-100 dark:bg-gray-900">
            {/* Header */}
            <header className="bg-white dark:bg-gray-800 shadow-sm p-4 flex justify-between items-center z-10">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-xl">
                        AI
                    </div>
                    <div>
                        <h1 className="font-bold text-gray-800 dark:text-white">Trợ lý ảo Studio (Mô phỏng)</h1>
                        <p className="text-xs text-green-500 flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                            Đang hoạt động - Sẵn sàng lắng nghe
                        </p>
                    </div>
                </div>
                <div className="text-xs text-gray-400">
                    Phiên bản thử nghiệm v1.0
                </div>
            </header>

            {/* Chat Area */}
            <main className="flex-1 overflow-y-auto p-4 md:px-20 lg:px-60">
                <div className="space-y-4">
                    {messages.map((msg, idx) => (
                        <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in-up`}>
                            <div className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm relative ${msg.role === 'user'
                                ? 'bg-blue-600 text-white rounded-br-none'
                                : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-bl-none border border-gray-100 dark:border-gray-700'
                                }`}>
                                <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                                <span className={`text-[10px] absolute bottom-1 right-2 opacity-70 ${msg.role === 'user' ? 'text-blue-100' : 'text-gray-400'}`}>
                                    {msg.time}
                                </span>
                            </div>
                        </div>
                    ))}

                    {isTyping && (
                        <div className="flex justify-start">
                            <div className="bg-white dark:bg-gray-800 text-gray-500 rounded-2xl rounded-bl-none px-4 py-3 shadow-sm border border-gray-100 flex items-center gap-1">
                                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-75"></span>
                                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-150"></span>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </main>

            {/* Input Area */}
            <footer className="bg-white dark:bg-gray-800 p-4 border-t border-gray-200 dark:border-gray-700">
                <div className="max-w-4xl mx-auto flex gap-2">
                    <input
                        type="text"
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleSend()}
                        placeholder="Nhập tin nhắn để nói chuyện với em..."
                        className="flex-1 border border-gray-300 dark:border-gray-600 rounded-full px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white transition-all shadow-sm"
                        autoFocus
                    />
                    <button
                        onClick={handleSend}
                        disabled={!input.trim()}
                        className="bg-purple-600 hover:bg-purple-700 text-white rounded-full w-12 h-12 flex items-center justify-center shadow-lg transition-transform hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 ml-0.5">
                            <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                        </svg>
                    </button>
                </div>
                <div className="text-center mt-2 text-xs text-gray-400">
                    Mẹo: Thử hỏi "Giá bao nhiêu", "Em buồn quá", "Chụp ở đâu đẹp" hoặc "Chốt cọc"
                </div>
            </footer>
        </div>
    );
};

export default AiSimulatorPage;
