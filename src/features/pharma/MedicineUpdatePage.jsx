import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';

const MedicineUpdatePage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const medicine = location.state?.medicine;

  const [form, setForm] = useState(() => ({
    id: medicine?.id || '',
    name: medicine?.name || '',
    brand: medicine?.brand || '',
    sku: medicine?.sku || '',
    category: medicine?.category || 'Antibiotic',
    stock: medicine?.stock ?? 0,
    minStock: medicine?.minStock ?? 0,
    price: medicine?.price ?? 0,
    expiry: medicine?.expiry || '',
    rack: medicine?.rack || '',
    status: medicine?.status || 'In Stock',
  }));

  if (!medicine) {
    return (
      <div className="bg-[#F8FAFC] min-h-full p-4 md:p-6 lg:p-7">
        <div className="max-w-[900px] mx-auto bg-white border border-[#E2E8F0] rounded-2xl p-8">
          <h1 className="text-2xl font-black text-[#0F172A]">Medicine not found</h1>
          <p className="text-sm text-[#64748B] mt-2">Please go back and open update from medicines list.</p>
          <button
            type="button"
            onClick={() => navigate('/pharma/medicines')}
            className="mt-4 px-4 py-2 rounded-xl bg-brand-gradient text-white font-bold"
          >
            Back to Medicines
          </button>
        </div>
      </div>
    );
  }

  const handleSave = () => {
    navigate('/pharma/medicines', {
      state: {
        updatedMedicine: {
          ...form,
          stock: Number(form.stock || 0),
          minStock: Number(form.minStock || 0),
          price: Number(form.price || 0),
        },
      },
    });
  };

  return (
    <div className="bg-[#F8FAFC] min-h-full p-4 md:p-6 lg:p-7">
      <div className="max-w-[1100px] mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/pharma/medicines')}
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-white"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#164264]">Update</p>
              <h1 className="text-3xl font-black text-[#0F172A]">Medicine Details</h1>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSave}
            className="bg-brand-gradient text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm inline-flex items-center gap-2"
          >
            <Save size={16} />
            Save Changes
          </button>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-[12px] font-bold uppercase tracking-widest text-[#164264]">Name</span>
              <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="mt-1 w-full border border-slate-200 rounded-xl px-4 py-2.5 text-[14px] font-bold text-[#0F172A] outline-none" />
            </label>
            <label className="block">
              <span className="text-[12px] font-bold uppercase tracking-widest text-[#164264]">Brand</span>
              <input value={form.brand} onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))} className="mt-1 w-full border border-slate-200 rounded-xl px-4 py-2.5 text-[14px] font-bold text-[#0F172A] outline-none" />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[12px] font-bold uppercase tracking-widest text-[#164264]">SKU</span>
              <input value={form.sku} onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))} className="mt-1 w-full border border-slate-200 rounded-xl px-4 py-2.5 text-[14px] font-bold text-[#0F172A] outline-none" />
            </label>
            <label className="block">
              <span className="text-[12px] font-bold uppercase tracking-widest text-[#164264]">Category</span>
              <select value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className="mt-1 w-full border border-slate-200 rounded-xl px-4 py-2.5 text-[14px] font-bold text-[#0F172A] outline-none">
                <option>Antibiotic</option><option>Cardiac</option><option>Analgesic</option><option>Antihistamine</option><option>Diabetes</option><option>Gastro</option><option>Other</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] font-bold uppercase tracking-widest text-[#164264]">Status</span>
              <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="mt-1 w-full border border-slate-200 rounded-xl px-4 py-2.5 text-[14px] font-bold text-[#0F172A] outline-none">
                <option>In Stock</option><option>Low</option><option>Out</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] font-bold uppercase tracking-widest text-[#164264]">Stock</span>
              <input type="number" value={form.stock} onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))} className="mt-1 w-full border border-slate-200 rounded-xl px-4 py-2.5 text-[14px] font-bold text-[#0F172A] outline-none" />
            </label>
            <label className="block">
              <span className="text-[12px] font-bold uppercase tracking-widest text-[#164264]">Min Stock</span>
              <input type="number" value={form.minStock} onChange={(e) => setForm((p) => ({ ...p, minStock: e.target.value }))} className="mt-1 w-full border border-slate-200 rounded-xl px-4 py-2.5 text-[14px] font-bold text-[#0F172A] outline-none" />
            </label>
            <label className="block">
              <span className="text-[12px] font-bold uppercase tracking-widest text-[#164264]">Price</span>
              <input type="number" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} className="mt-1 w-full border border-slate-200 rounded-xl px-4 py-2.5 text-[14px] font-bold text-[#0F172A] outline-none" />
            </label>
            <label className="block">
              <span className="text-[12px] font-bold uppercase tracking-widest text-[#164264]">Rack</span>
              <input value={form.rack} onChange={(e) => setForm((p) => ({ ...p, rack: e.target.value }))} className="mt-1 w-full border border-slate-200 rounded-xl px-4 py-2.5 text-[14px] font-bold text-[#0F172A] outline-none" />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[12px] font-bold uppercase tracking-widest text-[#164264]">Expiry</span>
              <input type="date" value={form.expiry || ''} onChange={(e) => setForm((p) => ({ ...p, expiry: e.target.value }))} className="mt-1 w-full border border-slate-200 rounded-xl px-4 py-2.5 text-[14px] font-bold text-[#0F172A] outline-none" />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MedicineUpdatePage;
