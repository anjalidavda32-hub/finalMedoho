import React from 'react';

const pricingPlans = [
  {
    name: 'Solo',
    price: '₹499',
    period: '/mo',
    details: '1 Doctor + 2 Staff',
    highlighted: false,
  },
  {
    name: 'Clinic',
    price: '₹999',
    period: '/mo',
    details: '3 Doctors + 7 Staff',
    highlighted: true,
  },
  {
    name: 'Hospital',
    price: '₹2,499',
    period: '/mo',
    details: '10 Doctors + 20 Staff',
    highlighted: false,
  },
  {
    name: 'Enterprise',
    price: '₹4,999',
    period: '/mo',
    details: 'Up to 50 Doctors',
    highlighted: false,
  },
];

const PricingSection = () => {
  return (
    <section className="w-full bg-[#F8FAFC] py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-[#1E293B] mb-4">
            Simple, Transparent Pricing
          </h2>
          <p className="text-[#64748B] text-base">
            Start free with video consultations. Upgrade anytime for full features.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {pricingPlans.map((plan, index) => (
            <div
              key={index}
              className={`relative bg-white rounded-2xl p-8 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1 ${plan.highlighted
                ? 'border-2 border-primary shadow-xl ring-4 ring-brand-start/5'
                : 'border border-[#E2E8F0] shadow-sm hover:shadow-md'
                }`}
            >
              {plan.highlighted && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-brand-gradient text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest shadow-lg">
                  Most Popular
                </div>
              )}

              <div className="text-center mb-6">
                <h3 className="text-xl font-bold text-[#1E293B] mb-2">{plan.name}</h3>
                <div className="flex items-end justify-center gap-1">
                  <span className="text-4xl font-bold text-[#1E293B]">{plan.price}</span>
                  <span className="text-[#64748B] font-medium mb-1">{plan.period}</span>
                </div>
              </div>

              <div className="bg-[#F8FAFC] py-3 px-4 rounded-xl text-center mb-8">
                <p className="text-[#1E293B] font-medium text-sm">{plan.details}</p>
              </div>

              <button
                className={`w-full py-3 rounded-full font-bold transition-all text-sm cursor-pointer ${plan.highlighted
                  ? 'btn-brand shadow-lg hover:shadow-brand-start/40'
                  : 'bg-white border border-[#E2E8F0] text-[#1E293B] hover:border-primary hover:text-primary'
                  }`}
              >
                {plan.highlighted ? 'Get Started' : 'Choose Plan'}
              </button>
            </div>
          ))}
        </div>

        <div className="text-center mt-12">
          <button className="inline-flex items-center justify-center bg-transparent border-2 border-primary text-primary hover:bg-brand-gradient hover:text-white hover:border-transparent px-8 py-3 rounded-full font-bold transition-all cursor-pointer text-sm">
            View All Plans
          </button>
        </div>

      </div>
    </section>
  );
};

export default PricingSection;
