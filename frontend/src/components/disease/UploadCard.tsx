import { FiUploadCloud } from "react-icons/fi";
import { motion } from "framer-motion";

type Props = {
  setImage: (file: File) => void;
  setPreview: (url: string) => void;
};

export default function UploadCard({
  setImage,
  setPreview,
}: Props) {

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {

    const file = e.target.files?.[0];

    if (!file) return;

    setImage(file);

    setPreview(URL.createObjectURL(file));

  };

  return (

    <motion.label

      whileHover={{ scale: 1.02 }}

      className="
      cursor-pointer
      block
      rounded-3xl
      border-2
      border-dashed
      border-orange-300
      bg-white/70
      backdrop-blur-xl
      shadow-xl
      p-12
      text-center
      transition
      hover:border-orange-500
      hover:bg-orange-50
      "

    >

      <FiUploadCloud
        size={70}
        className="mx-auto text-orange-500"
      />

      <h2 className="mt-6 text-3xl font-bold text-gray-800">
        Upload Leaf Image
      </h2>

      <p className="mt-3 text-gray-500">
        Drag & Drop or Click to Browse
      </p>

      <div className="mt-6">

        <span
          className="
          inline-block
          rounded-full
          bg-gradient-to-r
          from-orange-500
          to-red-500
          px-6
          py-3
          font-semibold
          text-white
          "
        >
          Browse Files
        </span>

      </div>

      <input
        hidden
        type="file"
        accept="image/*"
        onChange={handleChange}
      />

    </motion.label>

  );
}