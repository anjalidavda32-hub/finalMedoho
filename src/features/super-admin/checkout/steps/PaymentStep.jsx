import React, { useState } from 'react';
import { CreditCard, Wallet, ShieldCheck, ArrowLeft, CheckCircle2, Zap } from 'lucide-react';

const PaymentStep = ({ onNext }) => {
    const [paymentMethod, setPaymentMethod] = useState('card');

    return (
        <div className="animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="mb-10">
                <h2 className="text-2xl font-black text-[#1E293B] mb-2 tracking-tight">Payment Method</h2>
                <p className="text-[#64748B] font-medium text-sm">Select your preferred way to pay.</p>
            </div>

            <div className="space-y-8">
                {/* Payment Methods Selector */}
                <div className="grid grid-cols-1 gap-4">
                    <button 
                        onClick={() => setPaymentMethod('card')}
                        className={`flex items-center justify-between p-5 rounded-2xl border-2 transition-all group ${paymentMethod === 'card' ? 'border-brand-start bg-brand-start/[0.02] shadow-lg shadow-brand-start/5' : 'border-[#F1F5F9] bg-white hover:border-[#E2E8F0] hover:bg-slate-50'}`}
                    >
                        <div className="flex items-center gap-4">
                            <div className={`p-3 rounded-xl ${paymentMethod === 'card' ? 'bg-brand-start text-white shadow-lg shadow-brand-start/20' : 'bg-slate-100 text-[#94A3B8]'}`}>
                                <CreditCard size={20} />
                            </div>
                            <div className="text-left">
                                <span className={`block text-sm font-black ${paymentMethod === 'card' ? 'text-[#1E293B]' : 'text-[#64748B]'}`}>Credit / Debit Card</span>
                                <span className="block text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">Visa, Mastercard, RuPay</span>
                            </div>
                        </div>
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${paymentMethod === 'card' ? 'border-brand-start bg-brand-start' : 'border-slate-200'}`}>
                            {paymentMethod === 'card' && <div className="w-2 h-2 bg-white rounded-full"></div>}
                        </div>
                    </button>

                    <button 
                        onClick={() => setPaymentMethod('upi')}
                        className={`flex items-center justify-between p-5 rounded-2xl border-2 transition-all group ${paymentMethod === 'upi' ? 'border-brand-start bg-brand-start/[0.02] shadow-lg shadow-brand-start/5' : 'border-[#F1F5F9] bg-white hover:border-[#E2E8F0] hover:bg-slate-50'}`}
                    >
                        <div className="flex items-center gap-4">
                            <div className={`p-3 rounded-xl ${paymentMethod === 'upi' ? 'bg-brand-start text-white shadow-lg shadow-brand-start/20' : 'bg-slate-100 text-[#94A3B8]'}`}>
                                <Wallet size={20} />
                            </div>
                            <div className="text-left">
                                <span className={`block text-sm font-black ${paymentMethod === 'upi' ? 'text-[#1E293B]' : 'text-[#64748B]'}`}>UPI (Instant Pay)</span>
                                <span className="block text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">GPay, PhonePe, BHIM</span>
                            </div>
                        </div>
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${paymentMethod === 'upi' ? 'border-brand-start bg-brand-start' : 'border-slate-200'}`}>
                            {paymentMethod === 'upi' && <div className="w-2 h-2 bg-white rounded-full"></div>}
                        </div>
                    </button>
                </div>

                {/* Conditional Inputs */}
                <div className="min-h-[160px]">
                    {paymentMethod === 'card' ? (
                        <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                            <div className="relative">
                                <label className="block text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-2 ml-1">Card Number</label>
                                <input 
                                    type="text" 
                                    className="w-full px-5 py-3.5 rounded-2xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all placeholder:text-[#CBD5E1] bg-[#F8FAFC]/50 hover:bg-white"
                                    placeholder="0000 0000 0000 0000"
                                />
                                <div className="absolute right-4 bottom-3.5 opacity-20">
                                    <CreditCard size={20} />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-2 ml-1">Expiry Date</label>
                                    <input 
                                        type="text" 
                                        className="w-full px-5 py-3.5 rounded-2xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all placeholder:text-[#CBD5E1] bg-[#F8FAFC]/50 hover:bg-white"
                                        placeholder="MM / YY"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-2 ml-1">CVV / CVC</label>
                                    <input 
                                        type="password" 
                                        className="w-full px-5 py-3.5 rounded-2xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all placeholder:text-[#CBD5E1] bg-[#F8FAFC]/50 hover:bg-white"
                                        placeholder="•••"
                                    />
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="p-8 rounded-[32px] bg-slate-50 border border-slate-100 flex flex-col items-center justify-center text-center animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <div className="w-16 h-16 bg-white rounded-2xl shadow-sm flex items-center justify-center mb-4">
                                <Zap className="text-amber-400" size={32} />
                            </div>
                            <h4 className="text-sm font-black text-[#1E293B] mb-2 uppercase tracking-widest">Instant Activation</h4>
                            <p className="text-xs font-medium text-[#64748B] max-w-[200px]">You will be redirected to complete your UPI transaction.</p>
                        </div>
                    )}
                </div>
            </div>

            <div className="mt-12">
                <button 
                    onClick={onNext}
                    className="w-full btn-brand py-5 rounded-[24px] font-black text-sm tracking-[0.2em] uppercase shadow-2xl shadow-brand-start/30 transition-all active:scale-95 text-white flex items-center justify-center gap-3 group"
                >
                    Pay & Activate Account
                </button>
                <div className="mt-6 flex items-center justify-center gap-2 text-[10px] font-black text-[#94A3B8] uppercase tracking-widest opacity-60">
                    <ShieldCheck size={14} className="text-emerald-500" />
                    Encrypted via Medoho Gateway
                </div>
            </div>
        </div>
    );
};

export default PaymentStep;
