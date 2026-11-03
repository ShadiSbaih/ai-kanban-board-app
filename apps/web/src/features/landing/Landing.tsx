import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Features from "./components/Features";
import HowItWorks from "./components/HowItWorks";
import AISpotlight from "./components/AISpotlight";
import FinalCTA from "./components/FinalCTA";
import Footer from "./components/Footer";

const Landing = () => (
  <div className="min-h-screen overflow-x-clip bg-white">
    <Navbar />
    {/* Hero variation A — centered headline + overlapping cards (original) */}
    <Hero />
    {/* Hero variation B — copy left, animated kanban board right */}
    <Features />
    <HowItWorks />
    <AISpotlight />
    <FinalCTA />
    <Footer />
  </div>
);

export default Landing;
