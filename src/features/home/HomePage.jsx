import HeroSection from '../../components/HeroSection';
import FeaturesSection from '../../components/FeaturesSection';
import PricingSection from '../../components/PricingSection';

const HomePage = () => {
  return (
    <div className="min-h-screen bg-white font-sans text-[#1E293B]">
      <main>
        <HeroSection />
        <FeaturesSection />
        <PricingSection />
      </main>
    </div>
  );
};


export default HomePage;
