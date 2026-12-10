import FarmOverview from "../features/home/FarmOverview";
import PageTitle from "../components/ui/PageTitle";
import { Link } from "react-router-dom";
import PricesToday from "../features/home/PricesToday";
import Today from "../features/home/Today";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? { en: "Good morning", ta: "காலை வணக்கம்" }
    : h < 17 ? { en: "Good afternoon", ta: "மதிய வணக்கம்" }
    : { en: "Good evening", ta: "மாலை வணக்கம்" };
}

export default function Dashboard() {
  const token = sessionStorage.getItem("farmToken");
  const g = greeting();
  const date = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="field-page field-today">
      <PageTitle en={g.en} ta={g.ta} note={date} />

      {token ? <FarmOverview key={token} token={token} /> : <>
      <Link to="/" className="underline">Sign in for your farm overview</Link>
      <section className="pt-7">
        <h2 className="font-display text-2xl font-medium">Weather</h2>
        <Today />
      </section>

      <section className="pt-9">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-2xl font-medium">Prices today</h2>
          <span className="font-tamil text-xs text-muted">இன்றைய விலை</span>
        </div>
        <PricesToday />
      </section>

      </>}

      <section className="pt-9">
        <Link to="/disease" className="block border border-ink p-5 hover:bg-paper-2">
          <p className="font-tamil text-sm text-muted">நோய் கண்டறிதல்</p>
          <p className="font-display text-3xl leading-tight font-medium">Something wrong with a leaf?</p>
          <p className="mt-1 text-[15px] text-muted">Take a photo and get the likely problem, treatment and prevention.</p>
          <span className="mt-4 inline-block bg-ink px-5 py-3 text-[15px] font-medium text-paper">Open crop doctor</span>
        </Link>
      </section>
    </div>
  );
}
