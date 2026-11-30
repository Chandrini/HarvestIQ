import { CloudSun, House, Leaf, Store } from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";

const NAV = [
  { to: "/", label: "Today", mobile: "Today", icon: House },
  { to: "/market", label: "Mandi prices", mobile: "Mandi", icon: Store },
  { to: "/disease", label: "Crop Doctor", mobile: "Crop Doctor", icon: Leaf },
  { to: "/weather", label: "Weather", mobile: "Weather", icon: CloudSun },
];

export default function Shell() {
  const { pathname } = useLocation();
  const theme = pathname === "/" || pathname === "/weather" ? "home" : "farm";
  const width = pathname === "/market" ? "max-w-6xl" : "max-w-3xl";

  return (
    <div data-theme={theme} className="almanac min-h-screen pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-12">
      <header className="border-b border-forest bg-forest text-white">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <NavLink to="/" className="flex min-h-11 items-center gap-2 text-2xl font-semibold tracking-tight">
            <Leaf size={20} aria-hidden="true" /> HarvestIQ
          </NavLink>
          <nav aria-label="Main navigation" className="hidden gap-6 md:flex">
            {NAV.map(({ to, label }) => (
              <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) =>
                `flex min-h-16 items-center border-b-2 px-1 text-sm ${isActive ? "border-white font-semibold" : "border-transparent text-white/80 hover:text-white"}`
              }>
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className={`mx-auto ${width} px-4 sm:px-6 lg:px-8`}><Outlet /></main>
      <nav aria-label="Main navigation" className="fixed inset-x-0 bottom-0 z-[1000] border-t border-rule bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-4">
          {NAV.map(({ to, mobile, icon: Icon }) => (
            <li key={to}>
              <NavLink to={to} end={to === "/"} className={({ isActive }) =>
                `flex min-h-15 flex-col items-center justify-center gap-1 border-t-2 text-xs ${isActive ? "border-forest font-semibold text-forest" : "border-transparent text-muted"}`
              }>
                <Icon size={19} strokeWidth={1.7} aria-hidden="true" />
                {mobile}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
