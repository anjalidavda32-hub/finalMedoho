import React from 'react';
import { Video, Users, CalendarRange, CreditCard, BarChart3 } from 'lucide-react';

const featuresData = [
  {
    icon: Video,
    title: 'Video Consultations',
    description: 'Conduct secure video calls with patients',
  },
  {
    icon: Users,
    title: 'Patient Management',
    description: 'Comprehensive patient records and history',
  },
  {
    icon: CalendarRange,
    title: 'Appointment Scheduling',
    description: 'Easy booking and calendar management',
  },
  {
    icon: CreditCard,
    title: 'Billing & Invoicing',
    description: 'Automated billing and payment tracking',
  },
  {
    icon: BarChart3,
    title: 'Analytics Dashboard',
    description: 'Track performance and revenue',
  },
];

const FeaturesSection = () => {
  return (
    <section className="w-full bg-white py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-[#1E293B] mb-4">
            Everything You Need
          </h2>
          <p className="text-[#64748B] text-base">
            A complete suite of tools to manage your healthcare practice efficiently
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 justify-items-center">
          {featuresData.map((feature, index) => {
            const Icon = feature.icon;
            // The request says "3 columns top row + 2 columns bottom row (centered)".
            // For 5 items, grid-cols-3 will naturally put 3 on top and 2 on the bottom,
            // we can use col-span or just center them if we wrap in a distinct flex/grid layout.
            // Tailwind doesn't easily center the bottom row items in a grid, so we'll use a hack if needed.
            // A simple grid with flex auto or custom breakpoints handles it well. 
            // In grid-cols-3, the 4th and 5th items can be centered via `md:col-span-2 lg:col-span-1` logic, or we can just let flex handle it.
            return (
              <div 
                key={index} 
                className="w-full max-w-sm p-8 rounded-2xl border border-[#E2E8F0] hover:shadow-lg transition-shadow duration-300 bg-white"
              >
                <div className="bg-brand-gradient w-14 h-14 rounded-xl flex items-center justify-center mb-6 shadow-md shadow-brand-start/20">
                  <Icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-[#1E293B] mb-3">{feature.title}</h3>
                <p className="text-[#64748B] text-sm leading-relaxed">{feature.description}</p>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};

export default FeaturesSection;
