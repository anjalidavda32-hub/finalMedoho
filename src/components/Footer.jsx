import React from 'react';
import { Globe, MessageCircle, Share2, Mail, Phone, MapPin } from 'lucide-react';
import MedohoLogo from '../assets/Medoho.png';
import { getAppLanguage, tCommon } from '../utils/appLanguage';

const Footer = () => {
  const lang = getAppLanguage();
  const tx = (key, fallback) => tCommon(lang, key, fallback);
  const footerLinks = [
    {
      title: tx('product', 'Product'),
      links: ['Features', 'Pricing', 'Doctor App', 'Patient Portal', 'Telehealth']
    },
    {
      title: tx('company', 'Company'),
      links: [tx('aboutUs', 'About Us'), tx('careers', 'Careers'), 'Blog', 'Press Kit', tx('contact', 'Contact')]
    },
    {
      title: tx('support', 'Support'),
      links: ['Help Center', 'API Docs', 'Community', 'Status', 'Partners']
    },
    {
      title: tx('legal', 'Legal'),
      links: [tx('privacyPolicy', 'Privacy Policy'), tx('termsOfService', 'Terms of Service'), 'Cookie Policy', 'GDPR', tx('security', 'Security')]
    }
  ];

  return (
    <footer className="bg-[#0F172A] pt-10 pb-8 text-slate-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-12 mb-10">

          {/* Brand Column */}
          <div className="lg:col-span-2 flex flex-col space-y-2">
            <div className="flex items-center gap-3 shadow-sm  mb-2">
              {/* <div className="bg-white p-1 rounded-xl shadow-sm border border-[#F1F5F9] flex items-center justify-center">

                </div>
              <span className="text-2xl font-black text-brand-gradient tracking-tighter">Medoho</span> */}
              <img src={MedohoLogo} alt="Medoho Logo" className="h-25 w-auto object-contain" />
            </div>

            <p className="text-sm leading-relaxed max-w-xs">
              Digital Power for Doctors. The all-in-one healthcare OS to manage clinical workflows and grow your private practice.
            </p>
            <div className="flex space-x-4">
              {[Globe, MessageCircle, Share2].map((Icon, i) => (
                <a key={i} href="#" className="hover:text-primary transition-colors duration-300">
                  <Icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Links Columns */}
          {footerLinks.map((section, idx) => (
            <div key={idx} className="flex flex-col space-y-4">
              <h4 className="text-white font-bold uppercase tracking-widest text-xs">{section.title}</h4>
              <ul className="flex flex-col space-y-2">
                {section.links.map((link, i) => (
                  <li key={i}>
                    <a href="#" className="text-sm hover:text-white transition-colors duration-200">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}

        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex flex-col md:flex-row items-center gap-6 text-xs">
            <div className="flex items-center gap-2">
              <Phone className="w-3 h-3 text-primary" />
              <span>+91 1234 567 890</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-3 h-3 text-primary" />
              <span>info@gmail.com</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-3 h-3 text-primary" />
              <span>Gandhinagar , India</span>
            </div>
          </div>

          <div className="text-xs">
            © {new Date().getFullYear()} Medoho Digital Health. {tx('rightsReserved', 'All rights reserved.')}
          </div>
        </div>

      </div>
    </footer>
  );
};

export default Footer;
