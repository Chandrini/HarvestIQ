import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import SearchBar from "../components/SearchBar";
import QuickActions from "../components/QuickActions";
import FarmSnapshot from "../components/FarmSnap";
import SectionHeading from "../components/SectionHeading";
import MouseGlow from "../components/MouseGlow";


export default function Dashboard() {
  return (
<div className="min-h-screen bg-[#ECFDF5] overflow-hidden relative">

  <MouseGlow />

  <div className="relative z-10">
    <Navbar />
    <Hero />
    <SearchBar />
    <QuickActions />

    <SectionHeading
      title="Today's Farm Snapshot"
      subtitle="Real-time weather, market prices and AI insights."
    />

    <FarmSnapshot />
  </div>

</div>
  );
}