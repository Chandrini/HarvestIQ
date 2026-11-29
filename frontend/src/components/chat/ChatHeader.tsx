type Props = {
  onClear: () => void;
};

export default function ChatHeader({ onClear }: Props) {
  return (
    <header className="flex items-center justify-between border-b border-green-100 bg-white px-4 py-3">
      <div className="text-lg font-semibold text-green-700">
        🌾 HarvestIQ
      </div>

      <button
        onClick={onClear}
        className="rounded-lg border px-3 py-1 text-sm text-gray-700 hover:bg-gray-100 active:scale-95 transition"
      >
        Clear Chat
      </button>
    </header>
  );
}