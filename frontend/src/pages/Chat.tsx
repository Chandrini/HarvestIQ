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

  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll when messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async (text: string) => {
  if (!text.trim()) return;

  const updatedMessages: Message[] = [
    ...messages,
    { role: "user", content: text },
  ];

  setMessages(updatedMessages);
  setLoading(true);

  // create empty AI message first
  setMessages((prev) => [
    ...prev,
    { role: "assistant", content: "" },
  ]);

  try {
    await streamGeminiResponse(updatedMessages, (chunk) => {
      setMessages((prev) => {
        const copy = [...prev];
        const lastIndex = copy.length - 1;

        copy[lastIndex] = {
          role: "assistant",
          content: chunk,
        };

        return copy;
      });
    });
  } catch (err) {
    setMessages((prev) => {
      const copy = [...prev];
      copy[copy.length - 1] = {
        role: "assistant",
        content: "Error generating response.",
      };
      return copy;
    });
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <ChatHeader />

      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-4 px-2">
        {messages.length === 0 ? (
          <EmptyState />
        ) : (
          messages.map((msg, i) => (
            <ChatMessage
              key={i}
              role={msg.role}
              content={msg.content}
            />
          ))
        )}

        {/* Loading indicator (better UX) */}
        {loading && (
          <ChatMessage
            role="assistant"
            content="Thinking..."
          />
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <ChatInput onSend={handleSend} />
    </div>
  );
}