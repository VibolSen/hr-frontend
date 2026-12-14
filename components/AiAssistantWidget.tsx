"use client";

import { useState } from "react";
import { FiMessageSquare, FiSend, FiX } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

export function AiAssistantWidget() {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setSending(true);
    try {
      const res = await apiRequest<{ reply: string }>("/v1/ai/assistant", {
        method: "POST",
        body: JSON.stringify({ message: trimmed }),
      });
      setMessages((prev) => [...prev, { role: "assistant", text: res.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "Unable to reach AI Assistant right now." },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div
          role="dialog"
          aria-label={t.ai.title}
          className="w-80 sm:w-96 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="px-4 py-3 bg-blue-600 text-white flex items-center justify-between">
            <span className="font-bold text-sm flex items-center gap-2">
              <FiMessageSquare className="w-4 h-4" />
              {t.ai.title}
            </span>
            <button onClick={() => setOpen(false)} aria-label="Close AI Assistant" className="p-1 rounded hover:bg-blue-700">
              <FiX className="w-4 h-4" />
            </button>
          </div>
          <div className="h-72 p-4 overflow-y-auto space-y-2.5 text-xs">
            {messages.length === 0 && (
              <p className="text-slate-400">{t.ai.placeholder}</p>
            )}
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-2.5 rounded-xl whitespace-pre-line ${
                  m.role === "user"
                    ? "bg-blue-600 text-white ml-8"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 mr-8"
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>
          <form onSubmit={sendMessage} className="p-2.5 border-t border-slate-200 dark:border-slate-800 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.ai.placeholder}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            <button
              type="submit"
              disabled={sending}
              aria-label={t.ai.send}
              className="p-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
            >
              <FiSend className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          aria-label={t.ai.title}
          className="h-12 w-12 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105"
        >
          <FiMessageSquare className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
