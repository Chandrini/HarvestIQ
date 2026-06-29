import { useState } from "react";

type Props = {
  onSend: (text: string) => void;
};

export default function ChatInput({ onSend }: Props) {
  const [input, setInput] = useState("");

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed) return;

    onSend(trimmed);
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSend();
    }
  };

  return (
    <div className="flex items-center gap-2 border-t border-green-100 bg-white p-4">
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ask something..."
        className="flex-1 rounded-full border px-4 py-2 outline-none focus:ring-2 focus:ring-green-400"
      />

      <button
        onClick={handleSend}
        className="rounded-full bg-green-600 px-5 py-2 text-white hover:bg-green-700 active:scale-95 transition"
      >
        Send
      </button>
    </div>
  );
}