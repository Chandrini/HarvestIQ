import { useEffect, useRef, useState } from "react";
import ChatHeader from "../components/chat/ChatHeader";
import ChatInput from "../components/chat/ChatInput";
import EmptyState from "../components/chat/EmptyState";
import ChatMessage from "../components/chat/ChatMessage";
import { sendMessageToGemini } from "../services/gemini";

type Message = {
  role: "user" | "assistant";
  content: string;
};

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);

  // -----------------------------
  // Load saved chat
  // -----------------------------
  useEffect(() => {
    const saved = localStorage.getItem("harvestiq-chat");

    if (saved) {
      try {
        setMessages(JSON.parse(saved));
      } catch (err) {
        console.error("Failed to load chat:", err);
      }
    }
  }, []);

  // -----------------------------
  // Save chat
  // -----------------------------
  useEffect(() => {
    localStorage.setItem(
      "harvestiq-chat",
      JSON.stringify(messages)
    );
  }, [messages]);

  // -----------------------------
  // Auto Scroll
  // -----------------------------
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  // -----------------------------
  // Clear Chat
  // -----------------------------
  const clearChat = () => {
    setMessages([]);
    localStorage.removeItem("harvestiq-chat");
  };

  // -----------------------------
  // Send Message
  // -----------------------------
  const handleSend = async (text: string) => {
    if (loading) return;

    const trimmed = text.trim();

    if (!trimmed) return;

    const userMessage: Message = {
      role: "user",
      content: trimmed,
    };

    const conversation = [...messages, userMessage];

    setMessages(conversation);
    setLoading(true);

    try {
      const safeConversation = conversation.filter(
        (m) => m.content.trim() !== ""
      );

      const reply = await sendMessageToGemini(
        safeConversation
      );

      setMessages([
        ...safeConversation,
        {
          role: "assistant",
          content: reply,
        },
      ]);
    } catch (err) {
      console.error(err);

      setMessages([
        ...conversation,
        {
          role: "assistant",
          content:
            "Sorry, something went wrong. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <ChatHeader onClear={clearChat} />

      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <EmptyState />
        ) : (
          messages.map((message, index) => (
            <ChatMessage
              key={index}
              role={message.role}
              content={message.content}
            />
          ))
        )}

        {loading && (
          <div className="px-4 py-2 text-sm italic text-gray-500">
            HarvestIQ is thinking...
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <ChatInput
        onSend={handleSend}
        disabled={loading}
      />
    </div>
  );
}