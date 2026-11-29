import { motion } from "framer-motion";
import { FiSun, FiCloudRain, FiCloud, FiWind } from "react-icons/fi";

interface Props {
  weather: any;
}

export default function FarmingTip({ weather }: Props) {
  const condition = weather.weather[0].main.toLowerCase();

  let icon = <FiSun size={24} />;
  let title = "Good Farming Weather";
  let tip =
    "Weather conditions are favourable for most farming activities today.";

  if (condition.includes("rain")) {
    icon = <FiCloudRain size={24} />;
    title = "Rain Expected";
    tip =
      "Avoid irrigation today. Rain may provide enough water naturally. Protect harvested crops from excess moisture.";
  } else if (condition.includes("cloud")) {
    icon = <FiCloud size={24} />;
    title = "Cloudy Conditions";
    tip =
      "Good time for transplanting and spraying. Monitor humidity to prevent fungal diseases.";
  } else if (condition.includes("wind")) {
    icon = <FiWind size={24} />;
    title = "Wind Advisory";
    tip =
      "Delay pesticide spraying if winds become strong to reduce chemical drift.";
  } else if (weather.main.temp >= 35) {
    title = "High Temperature";
    tip =
      "Water crops early morning or evening. Livestock should have continuous access to shade and fresh water.";
  }

  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 20,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      className="
        rounded-3xl
        bg-green-500/15
        border
        border-green-300/30
        backdrop-blur-xl
        p-6
      "
    >
      <div className="flex items-center gap-3">

        <div className="text-green-300">
          {icon}
        </div>

        <h2 className="text-2xl font-semibold text-white">
          {title}
        </h2>

      </div>

      <p className="mt-4 text-white/80 leading-7">
        {tip}
      </p>
    </motion.div>
  );
}