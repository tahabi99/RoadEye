/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';

interface EngineerChatModalProps {
  onClose?: () => void;
  isInline?: boolean;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export const EngineerChatModal: React.FC<EngineerChatModalProps> = ({ isInline = false }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        'Welcome to RoadEye AI Engineering Advisory. I can help with RHD Standard Specifications, Asphalt Mix Design (ACWC vs DBM), Bitumen Penetration Grades (60/70, 80/100, PMB), Monsoon drainage design, and ASTM D6433 PCI deduction calculations. How can I assist your highway project today?',
      timestamp: '10:00 AM',
    },
  ]);
  const [inputVal, setInputVal] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll when new messages arrive or when sending state changes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const sampleQuestions = [
    'Why is Bitumen 60/70 preferred over 80/100 in Bangladesh?',
    'What causes deep alligator cracks on N1 highway?',
    'What is the standard RHD rate for 40mm wearing course?',
    'How does monsoon waterlogging accelerate pothole formation?',
  ];

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputVal).trim();
    if (!text || isSending) return;

    const userMsg: Message = {
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputVal('');
    setIsSending(true);

    try {
      const response = await fetch('/api/chat-consult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          context: { role: 'Chief Pavement Engineer', location: 'Bangladesh RHD' },
        }),
      });

      const res = await response.json();
      const aiMsg: Message = {
        role: 'assistant',
        content: res.reply || 'Unable to retrieve engineering response.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      console.error('Chat error:', err);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Connection to AI advisor interrupted. Please check local connectivity.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-bold text-white">
            AI Highway Engineering & RHD Specification Advisor
          </h3>
          <p className="text-xs text-slate-400">
            Real-time consultation grounded in Bangladesh Roads and Highways Department pavement standards
          </p>
        </div>
        <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-md">
          Gemini 3.8 Flash Engine
        </span>
      </div>

      {/* Suggested Questions */}
      <div className="flex flex-wrap gap-1.5">
        {sampleQuestions.map((q, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(q)}
            className="text-[11px] text-slate-300 bg-slate-950 border border-slate-800 hover:border-emerald-500/50 hover:bg-slate-800 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Message History */}
      <div className="h-[380px] overflow-y-auto space-y-3 p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex flex-col ${
              m.role === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div
              className={`max-w-[85%] rounded-xl p-3.5 leading-relaxed ${
                m.role === 'user'
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40'
                  : 'bg-slate-900 text-slate-200 border border-slate-800'
              }`}
            >
              <div className="font-semibold text-[10px] text-slate-400 mb-1 font-mono uppercase">
                {m.role === 'user' ? 'Inspector / Engineer' : 'RoadEye Senior AI Engineer'} · {m.timestamp}
              </div>
              <p className="whitespace-pre-line">{m.content}</p>
            </div>
          </div>
        ))}

        {isSending && (
          <div className="flex items-center gap-2 text-slate-400 text-xs p-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Consulting RHD Pavement Design Manual...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input row */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          placeholder="Ask about bitumen grades, asphalt mix design, or monsoon drainage standards..."
          className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          disabled={!inputVal.trim() || isSending}
          className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
        >
          Send
        </button>
      </form>
    </div>
  );
};
