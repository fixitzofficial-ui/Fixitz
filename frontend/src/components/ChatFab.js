import React, { useState, useEffect, useRef } from "react";
import { MessageCircle, X, Send } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";

export default function ChatFab() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [sid, setSid] = useState(() => localStorage.getItem("fixitz_chat_sid"));
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [ended, setEnded] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (!open || !sid) return;
    let timer;
    const poll = async () => {
      try {
        const { data } = await api.get(`/chat/session/${sid}`);
        setMessages(data.messages);
        setEnded(data.session.status === "ended");
      } catch {}
      timer = setTimeout(poll, 3000);
    };
    poll();
    return () => clearTimeout(timer);
  }, [open, sid]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  if (!user) return null;

  const send = async () => {
    if (!text.trim()) return;
    const { data } = await api.post("/chat/message", { session_id: sid, text });
    if (!sid) {
      setSid(data.session_id);
      localStorage.setItem("fixitz_chat_sid", data.session_id);
    }
    setMessages((m) => [...m, data.message]);
    setText("");
  };

  return (
    <>
      {!open && (
        <button
          data-testid="chat-fab"
          onClick={() => setOpen(true)}
          className="fixed bottom-28 right-4 z-30 w-14 h-14 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/40 hover:scale-105 transition-transform"
        >
          <MessageCircle size={26} />
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col" style={{ height: "80vh" }}>
            <div className="bg-gradient-to-r from-[#FF4B1F] to-[#FF6B35] text-white px-5 py-4 flex items-center justify-between">
              <div>
                <div className="font-bold">Live Support</div>
                <div className="text-xs opacity-90">{ended ? "Chat ended" : "Usually replies in a few minutes"}</div>
              </div>
              <button data-testid="chat-close" onClick={() => setOpen(false)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
                <X size={20} />
              </button>
            </div>
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F5F6FA]">
              {messages.length === 0 && (
                <div className="text-center text-sm text-gray-500 mt-8">Say hi to start a conversation</div>
              )}
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.sender_role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${m.sender_role === "user" ? "bg-gradient-to-r from-[#FF4B1F] to-[#FF6B35] text-white" : "bg-white text-[#1a1a1a] shadow"}`}>
                    <div>{m.text}</div>
                    <div className="text-[10px] opacity-70 mt-1">{new Date(m.created_at).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</div>
                  </div>
                </div>
              ))}
            </div>
            {!ended && (
              <div className="p-3 border-t bg-white flex gap-2">
                <input
                  data-testid="chat-input"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && send()}
                  placeholder="Type a message..."
                  className="flex-1 bg-[#F5F6FA] rounded-full px-4 py-3 outline-none text-sm"
                />
                <button data-testid="chat-send" onClick={send} className="w-11 h-11 rounded-full bg-gradient-to-r from-[#FF4B1F] to-[#FF6B35] text-white flex items-center justify-center">
                  <Send size={18} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
