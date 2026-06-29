import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function ChatHeader() {
  const navigate = useNavigate();

  return (
    <header className="flex items-center justify-between border-b border-green-100 bg-white px-6 py-4 shadow-sm">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate("/")}
          className="rounded-xl p-2 transition hover:bg-green-100"
        >
          <ArrowLeft size={22} />
        </button>

        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            HarvestIQ AI
          </h1>

          <p className="text-sm text-green-600">
            Your AI Farming Companion
          </p>
        </div>
      </div>

      <div className="h-3 w-3 rounded-full bg-green-500"></div>
    </header>
  );
}