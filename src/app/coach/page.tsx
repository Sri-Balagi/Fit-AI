"use client";

import { useState, useRef, useEffect } from "react";
import { NavigationBar } from "@/components/ui/NavigationBar";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { Send, Bot, Sparkles, MessageCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useUserStore } from "@/lib/store";
import { AIService } from "@/lib/ai";
import { useTranslation } from "@/lib/i18n";

interface Message {
    id: string;
    role: 'user' | 'bot';
    text: string;
    timestamp: Date;
}

export default function CoachPage() {
    const { profile } = useUserStore();
    const { t } = useTranslation();
    const [messages, setMessages] = useState<Message[]>([
        {
            id: '1',
            role: 'bot',
            text: `Hey ${profile.name || 'there'}! 👋 I'm BuddyBot, your AI fitness coach. Ask me anything about workouts, nutrition, or your fitness journey!`,
            timestamp: new Date()
        }
    ]);
    const [input, setInput] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSend = async () => {
        if (!input.trim()) return;

        const newMessage: Message = {
            id: Date.now().toString(),
            role: 'user',
            text: input,
            timestamp: new Date()
        };

        setMessages(prev => [...prev, newMessage]);
        setInput("");
        setIsTyping(true);

        try {
            const userId = useUserStore.getState().userId;
            const effectiveId = userId || 1;
            const responseText = await AIService.generateResponse(effectiveId, input);

            const botMessage: Message = {
                id: (Date.now() + 1).toString(),
                role: 'bot',
                text: responseText,
                timestamp: new Date()
            };
            setMessages(prev => [...prev, botMessage]);
        } catch (error) {
            console.error(error);
            const errorMessage: Message = {
                id: (Date.now() + 1).toString(),
                role: 'bot',
                text: "Sorry, I encountered an error. Please try again!",
                timestamp: new Date()
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsTyping(false);
        }
    };

    const quickActions = [
        { text: "Plan my diet", icon: "🥗" },
        { text: "Fix my squat form", icon: "🏋️" },
        { text: "Today's workout", icon: "💪" },
        { text: "Motivation", icon: "🔥" }
    ];

    return (
        <div className="min-h-screen bg-transparent text-white pb-32 relative overflow-hidden">
            {/* Animated Background */}
            <div className="absolute top-20 left-10 w-64 h-64 bg-purple-500/10 rounded-full blur-[100px]" />
            <div className="absolute bottom-40 right-10 w-48 h-48 bg-ios-blue/10 rounded-full blur-[80px]" />

            {/* Header */}
            <div className="fixed top-0 left-0 right-0 z-20 bg-black/50 backdrop-blur-xl border-b border-white/10">
                <div className="p-4 flex items-center gap-3">
                    <div className="relative">
                        <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-purple-500 to-ios-blue flex items-center justify-center shadow-lg">
                            <Bot size={26} />
                        </div>
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-ios-green rounded-full border-2 border-black" />
                    </div>
                    <div>
                        <h1 className="font-bold text-lg">BuddyBot</h1>
                        <p className="text-xs text-white/50 flex items-center gap-1">
                            <Sparkles size={12} className="text-ios-green" /> AI Coach • Online
                        </p>
                    </div>
                </div>
            </div>

            {/* Chat Area */}
            <main className="pt-24 px-4 h-screen pb-48 flex flex-col">
                <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-4 no-scrollbar">
                    <AnimatePresence>
                        {messages.map((msg) => (
                            <motion.div
                                key={msg.id}
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div className={`max-w-[85%] p-4 rounded-2xl ${msg.role === 'user'
                                    ? 'bg-ios-blue text-white rounded-br-sm'
                                    : 'bg-white/10 backdrop-blur-md border border-white/10 rounded-bl-sm'
                                    }`}>
                                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                                    <p className="text-[10px] opacity-40 mt-2 text-right">
                                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>

                    {/* Typing Indicator */}
                    {isTyping && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex justify-start"
                        >
                            <div className="bg-white/10 backdrop-blur-md border border-white/10 p-4 rounded-2xl rounded-bl-sm flex items-center gap-2">
                                <div className="flex gap-1">
                                    {[0, 1, 2].map(i => (
                                        <span
                                            key={i}
                                            className="w-2 h-2 bg-white/50 rounded-full animate-bounce"
                                            style={{ animationDelay: `${i * 0.15}s` }}
                                        />
                                    ))}
                                </div>
                                <span className="text-xs text-white/40 ml-2">BuddyBot is thinking...</span>
                            </div>
                        </motion.div>
                    )}
                </div>
            </main>

            {/* Input Area */}
            <div className="fixed bottom-24 left-0 w-full px-4 z-20">
                {/* Quick Actions */}
                <div className="flex gap-2 mb-3 overflow-x-auto no-scrollbar pb-1">
                    {quickActions.map((action) => (
                        <button
                            key={action.text}
                            onClick={() => {
                                setInput(action.text);
                                setTimeout(() => handleSend(), 100);
                            }}
                            className="flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-2.5 rounded-full text-xs hover:bg-white/10 transition whitespace-nowrap backdrop-blur-md group"
                        >
                            <span className="group-hover:scale-110 transition">{action.icon}</span>
                            <span>{action.text}</span>
                        </button>
                    ))}
                </div>

                {/* Input Box */}
                <GlassCard className="flex items-center gap-2 p-2 rounded-2xl border-white/20 shadow-2xl">
                    <div className="flex-1 flex items-center gap-2 pl-2">
                        <MessageCircle size={18} className="text-white/30" />
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                            placeholder="Ask me anything..."
                            className="flex-1 bg-transparent border-none outline-none text-white placeholder-white/40 text-sm"
                        />
                    </div>
                    <button
                        onClick={handleSend}
                        disabled={!input.trim()}
                        className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 transition-all
                            ${input.trim()
                                ? 'bg-gradient-to-tr from-ios-blue to-purple-500 shadow-lg shadow-ios-blue/30'
                                : 'bg-white/10'
                            }`}
                    >
                        <Send size={18} className={input.trim() ? 'text-white' : 'text-white/30'} />
                    </button>
                </GlassCard>
            </div>

            <NavigationBar />
        </div>
    );
}
