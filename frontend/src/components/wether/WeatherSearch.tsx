import { useState } from "react";
import { motion } from "framer-motion";
import { FiSearch, FiMapPin } from "react-icons/fi";

interface Props {
  onSearch: (city: string) => void;
}

export default function WeatherSearch({ onSearch }: Props) {
  const [city, setCity] = useState("");

  const handleSearch = () => {
    const value = city.trim();

    if (!value) return;

    onSearch(value);
    setCity("");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -15 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full"
    >
      <div className="relative">

        <FiSearch
          className="absolute left-5 top-1/2 -translate-y-1/2 text-white/70"
          size={20}
        />

        <input
          type="text"
          placeholder="Search city..."
          value={city}
          onChange={(e) => setCity(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              handleSearch();
            }
          }}
          className="
            w-full
            rounded-full
            bg-white/15
            backdrop-blur-xl
            border
            border-white/20
            py-4
            pl-14
            pr-32
            text-white
            placeholder:text-white/60
            outline-none
            focus:border-white/40
            transition
          "
        />

        <motion.button
          whileTap={{ scale: 0.95 }}
          whileHover={{ scale: 1.05 }}
          onClick={handleSearch}
          className="
            absolute
            right-2
            top-1/2
            -translate-y-1/2
            flex
            items-center
            gap-2
            rounded-full
            bg-white/20
            hover:bg-white/30
            px-5
            py-2.5
            text-white
            transition
          "
        >
          <FiMapPin />
          Search
        </motion.button>

      </div>
    </motion.div>
  );
}