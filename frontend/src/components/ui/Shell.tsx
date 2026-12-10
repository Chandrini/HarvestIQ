import { NavLink, Outlet, useLocation } from "react-router-dom";

const NAV = [
  { to: "/today", label: "Today", ta: "இன்று" },
  { to: "/", label: "Assistant", ta: "உதவியாளர்" },
  { to: "/market", label: "Prices", ta: "விலை" },
  { to: "/disease", label: "Diagnose", ta: "நோய்" },
  { to: "/weather", label: "Weather", ta: "வானிலை" },
];

function BottomBar() {
  return (
    <nav
      className={`fixed inset-x-0 bottom-0 z-[1000] border-t border-ink bg-paper md:hidden`}
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto grid max-w-3xl grid-cols-5">
        {NAV.map((n) => (
          <li key={n.to}>
            <NavLink
              to={n.to}
              end={n.to === "/"}
              className={({ isActive }) =>
                `-mt-px flex min-h-14 flex-col items-center justify-center border-t-2 ${isActive ? "border-accent text-ink" : "border-transparent text-muted"}`
              }
            >
              <span className="text-[13px] leading-tight font-medium">{n.label}</span>
              <span className="font-tamil text-[10px] leading-tight">{n.ta}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function Shell() {
  const { pathname } = useLocation();
  const theme = pathname === "/" || pathname === "/today" || pathname === "/weather" ? "home" : "farm"; // green pages vs brown pages
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
  });

  return (
    <div data-theme={theme} className="almanac min-h-screen pb-24 md:pb-12">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="flex items-end justify-between border-b-2 border-ink pt-5 pb-2">
          <div>
            <p className="font-display text-2xl leading-none font-semibold tracking-tight">HarvestIQ</p>
            <p className="eyebrow mt-1">RCKI Farm · Tamil Nadu</p>
          </div>
          <div className="hidden items-end gap-6 md:flex">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === "/"}
                className={({ isActive }) =>
                  `border-b-2 pb-0.5 text-sm ${isActive ? "border-accent font-medium" : "border-transparent text-muted hover:text-ink"}`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </div>
          <p className="num text-xs text-muted md:hidden">{today}</p>
        </div>
        <div className="mt-0.5 h-px bg-ink" />
        <main><Outlet /></main>
      </div>
      <BottomBar />
    </div>
  );
}
