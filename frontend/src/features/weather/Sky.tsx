import { Sun, Moon, CloudSun, CloudMoon, Cloud, CloudFog, CloudDrizzle, CloudRain, CloudLightning, Snowflake, CircleHelp } from "lucide-react";
import { describe } from "../../services/forecast";

export default function Sky({ code, day = true, size = 28 }: { code: number; day?: boolean; size?: number }) {
  const condition = describe(code);
  const icons = {
    Clear: day ? Sun : Moon, "Partly cloudy": day ? CloudSun : CloudMoon,
    Overcast: Cloud, Fog: CloudFog, Drizzle: CloudDrizzle, Rain: CloudRain,
    Showers: CloudRain, Thunderstorm: CloudLightning, Snow: Snowflake, Unknown: CircleHelp,
  };
  const Icon = icons[condition];
  const color = condition === "Clear" && day ? "#b67511" : condition === "Thunderstorm" ? "#795595" : "#42718a";
  return <Icon aria-hidden="true" size={size} color={color} strokeWidth={1.65} className="shrink-0"/>;
}
