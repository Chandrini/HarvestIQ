import type { SkyTheme } from "./WeatherTheme";
import Rain from "./Rain";
import Clouds from "./Clouds";
import Fog from "./Fog";
import Lightning from "./Lightning";
import Stars from "./Stars.tsx";

type Props = {
  theme: SkyTheme;
};

export default function WeatherEffects({ theme }: Props) {
  return (
    <>
      {theme.orb === "moon" && <Stars />}

      {(theme.key === "clouds" ||
        theme.key === "rain" ||
        theme.key === "storm") && <Clouds />}

      {(theme.key === "clouds" ||
        theme.key === "rain") && <Fog />}

      {(theme.key === "rain" ||
        theme.key === "storm") && <Rain />}

      {theme.key === "storm" && <Lightning />}
    </>
  );
}