import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Medoho from '../assets/Medoho.png';
import { getAppLanguage, tCommon } from '../utils/appLanguage';

const Navbar = () => {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [lang, setLang] = useState(getAppLanguage());

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
  const tx = useMemo(() => (key, fallback) => tCommon(lang, key, fallback), [lang]);

  useEffect(() => {
    const refresh = () => setLang(getAppLanguage());
    window.addEventListener('storage', refresh);
    window.addEventListener('medoho-language-changed', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('medoho-language-changed', refresh);
    };
  }, []);

  return (
    <nav className="sticky top-0 z-50 w-full bg-white border-b border-slate-100 shadow-sm transition-all duration-300">
      <div className="max-w-[1440px] mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          {/* Logo Section */}
          <div className="flex items-center cursor-pointer" onClick={() => navigate('/')}>
            <img
              src={Medoho}
              alt="Medoho Logo"
              className="h-25 w-28 object-contain transition-transform duration-300 hover:scale-105"
            />
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-10">
            <span
              onClick={() => navigate('/login')}
              className="text-[#1E293B] hover:text-brand-start font-bold text-sm transition-colors cursor-pointer"
            >
              {tx('login', 'Login')}
            </span>
            <button
              onClick={() => navigate('/login')}
              className="btn-brand px-6 py-2.5 rounded-full font-bold text-sm cursor-pointer shadow-lg shadow-brand-start/20 hover:scale-105 active:scale-95 transition-all"
            >
              {tx('getStarted', 'Get Started')} &rarr;
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={toggleMenu}
              className="text-[#1E293B] p-2 hover:bg-slate-50 rounded-2xl transition-all active:scale-90"
              aria-label="Toggle menu"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Menu */}
      {isMenuOpen && (
        <div className="md:hidden bg-white border-b border-slate-100 animate-in slide-in-from-top duration-300 overflow-hidden">
          <div className="px-6 pt-2 pb-6 space-y-4">
            <div
              onClick={() => {
                navigate('/login');
                setIsMenuOpen(false);
              }}
              className="block px-4 py-3 text-[#1E293B] font-bold text-lg hover:bg-slate-50 rounded-2xl transition-colors border-l-4 border-transparent hover:border-brand-start cursor-pointer"
            >
              {tx('login', 'Login')}
            </div>
            <div className="px-4">
              <button
                onClick={() => {
                  navigate('/login');
                  setIsMenuOpen(false);
                }}
                className="w-full btn-brand py-3.5 rounded-2xl font-bold text-lg shadow-xl shadow-brand-start/25 active:scale-[0.98] transition-all"
              >
                {tx('getStarted', 'Get Started')} &rarr;
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;


