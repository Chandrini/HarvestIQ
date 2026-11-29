import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type ChatMessageProps = {
  role: "user" | "assistant";
  content: string;
};

export default function ChatMessage({ role, content }: ChatMessageProps) {
  const isUser = role === "user";

  return (
    <div
      className={`w-full flex ${
        isUser ? "justify-end" : "justify-start"
      } px-4 py-2`}
    >
      <div
        className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
          isUser
            ? "bg-green-600 text-white"
            : "bg-gray-100 text-gray-800"
        }`}
      >
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
  {content}
</ReactMarkdown>
      </div>
    </div>
  );
}