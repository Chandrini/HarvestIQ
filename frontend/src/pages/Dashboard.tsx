import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import SearchBar from "../components/SearchBar";
import QuickActions from "../components/QuickActions";
import FarmSnapshot from "../components/FarmSnap";
import SectionHeading from "../components/SectionHeading";

export default function Dashboard() {
  return (
<div className="min-h-screen bg-[#ECFDF5]">      <Navbar />
      <Hero />
      <SearchBar />
      <QuickActions />
      <FarmSnapshot />
      <SectionHeading
    title="Today's Farm Snapshot"
    subtitle="Real-time weather, market prices and AI insights."
/>

<FarmSnapshot/>

    </div>
  );
}