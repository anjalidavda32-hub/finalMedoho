import React from 'react';
import { CheckCircle2 } from 'lucide-react';

const HeroSection = () => {
  return (
    <section className="w-full bg-[#F8FAFC] py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-12">

          {/* LEFT SIDE */}
          <div className="w-full md:w-[60%] flex flex-col space-y-6">
            <h1 className="text-4xl md:text-5xl lg:text-7xl font-bold text-[#1E293B] leading-tight tracking-tight">
              Digital Power <br className="hidden md:block" />
              <span className="text-brand-gradient">for Doctors</span>
            </h1>

            <p className="text-[#64748B] text-lg max-w-lg leading-relaxed">
              The complete healthcare SaaS platform for doctors, clinics, and hospitals.
              Manage patients, conduct video consultations, and grow your practice.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
              <button className="w-full sm:w-auto btn-brand px-4 py-2 rounded-full font-bold transition-all shadow-lg hover:shadow-xl cursor-pointer text-lg">
                Start Free Trial &rarr;
              </button>
              <button className="w-full sm:w-auto bg-transparent border border-[#E2E8F0] text-[#1E293B] hover:bg-slate-50 px-8 py-3 rounded-full font-medium transition-colors cursor-pointer">
                Watch Demo
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-8 pt-4">
              <div className="flex items-center text-[#64748B] text-sm font-medium">
                <CheckCircle2 className="w-5 h-5 text-primary mr-2" />
                Free video consultations
              </div>
              <div className="flex items-center text-[#64748B] text-sm font-medium">
                <CheckCircle2 className="w-5 h-5 text-[#0ABAB5] mr-2" />
                No credit card required
              </div>
            </div>
          </div>

          {/* RIGHT SIDE */}
          <div className="w-full md:w-[40%] relative mt-8 md:mt-0">
            <div className="relative rounded-2xl overflow-hidden shadow-xl border-4 border-white">
              <img
                src="https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=400"
                alt="Doctor working on platform"
                className="w-full h-auto object-cover"
              />
            </div>

            {/* Floating Badge */}
            <div className="absolute -bottom-6 -left-6 bg-white p-4 rounded-xl shadow-lg border border-[#E2E8F0] flex items-center gap-3 animate-bounce" style={{ animationDuration: '3s' }}>
              <div className="bg-[#F0FDF4] p-2 rounded-full">
                <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
              </div>
              <div>
                <p className="text-xs text-[#64748B] font-medium uppercase tracking-wider">Trusted by</p>
                <p className="text-sm font-bold text-[#1E293B]">10,000+ Active Doctors</p>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};

export default HeroSection;
