import { useState } from "react";

type Props = {
  onSend: (text: string) => void;
  disabled?: boolean;
};

export default function ChatInput({
  onSend,
  disabled = false,
}: Props) {
  const [input, setInput] = useState("");

  const handleSend = () => {
    const trimmed = input.trim();

    if (!trimmed || disabled) return;

    onSend(trimmed);
    setInput("");
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Enter" && !disabled) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex items-center gap-2 border-t border-green-100 bg-white p-4">
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={
          disabled
            ? "HarvestIQ is thinking..."
            : "Ask HarvestIQ anything..."
        }
        disabled={disabled}
        className="flex-1 rounded-full border px-4 py-2 outline-none focus:ring-2 focus:ring-green-400 disabled:bg-gray-100 disabled:text-gray-500"
      />

      <button
        onClick={handleSend}
        disabled={disabled}
        className="rounded-full bg-green-600 px-5 py-2 text-white transition hover:bg-green-700 active:scale-95 disabled:cursor-not-allowed disabled:bg-gray-400"
      >
        {disabled ? "..." : "Send"}
      </button>
    </div>
  );
}