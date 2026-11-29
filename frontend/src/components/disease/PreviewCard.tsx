import { motion } from "framer-motion";
import { FiTrash2, FiZap } from "react-icons/fi";

type Props = {
  preview: string;
  image: File | null;
  onAnalyze: () => void;
  onRemove: () => void;
};

export default function PreviewCard({
  preview,
  image,
  onAnalyze,
  onRemove,
}: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 25 }}
      animate={{ opacity: 1, y: 0 }}
      className="
        mt-8
        rounded-3xl
        bg-white/70
        backdrop-blur-xl
        border border-white/30
        shadow-2xl
        overflow-hidden
      "
    >
      <div className="grid md:grid-cols-2 gap-8 p-8">

        {/* Image */}

        <div className="flex justify-center">
          <img
            src={preview}
            alt="Leaf Preview"
            className="
              w-full
              max-w-md
              rounded-2xl
              object-cover
              shadow-lg
              border
            "
          />
        </div>

        {/* Details */}

        <div className="flex flex-col justify-center">

          <h2 className="text-3xl font-bold text-gray-800">
            Image Ready
          </h2>

          <p className="mt-2 text-gray-500">
            {image?.name}
          </p>

          <p className="mt-5 text-gray-600 leading-7">
            Our AI will analyze the uploaded leaf image and detect
            possible crop diseases along with treatment and prevention
            recommendations.
          </p>

          <div className="flex gap-4 mt-8">

            <button
              onClick={onRemove}
              className="
                flex items-center gap-2
                rounded-xl
                border
                border-red-300
                px-5
                py-3
                text-red-600
                hover:bg-red-50
                transition
              "
            >
              <FiTrash2 />
              Remove
            </button>

            <button
              onClick={onAnalyze}
              className="
                flex items-center gap-2
                rounded-xl
                bg-gradient-to-r
                from-orange-500
                to-red-500
                px-6
                py-3
                font-semibold
                text-white
                shadow-lg
                hover:scale-105
                transition
              "
            >
              <FiZap />
              Analyze Disease
            </button>

          </div>

        </div>

      </div>
    </motion.div>
  );
}