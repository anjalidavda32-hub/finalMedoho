import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { addLabCatalogTest, getLabCatalogEventName, getLabCatalogRows, isLabCatalogDuplicateName } from '../testCatalogStore';

const emptyForm = {
  name: '',
  code: '',
  department: 'Hematology',
  price: '0',
  tat: '24',
  sample: 'Blood'
};

export default function LabTestCatalogPage() {
  const [rows, setRows] = useState(() => getLabCatalogRows());
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({ name: '', amount: '', tat: '', duplicate: '' });

  useEffect(() => {
    const sync = () => setRows(getLabCatalogRows());
    window.addEventListener(getLabCatalogEventName(), sync);
    return () => window.removeEventListener(getLabCatalogEventName(), sync);
  }, []);

  const handleCreate = () => {
    const name = form.name.trim();
    const nextErrors = { name: '', amount: '', tat: '', duplicate: '' };
    if (!name) nextErrors.name = 'Name is required';
    if (isLabCatalogDuplicateName(name)) nextErrors.duplicate = 'Test name already exists in catalog.';
    if (!Number.isFinite(Number(form.price)) || Number(form.price) < 0) nextErrors.amount = 'Price must be a valid number';
    if (!Number.isFinite(Number(form.tat)) || Number(form.tat) <= 0) nextErrors.tat = 'TAT must be greater than 0';
    if (nextErrors.name || nextErrors.amount || nextErrors.tat || nextErrors.duplicate) {
      setErrors(nextErrors);
      return;
    }
    setErrors({ name: '', amount: '', tat: '', duplicate: '' });
    const code = form.code.trim() || `TEST-${Date.now().toString().slice(-6)}`;
    addLabCatalogTest({
      code,
      name: form.name.trim(),
      department: form.department.trim(),
      sample: form.sample.trim(),
      price: form.price.trim() || '0',
      tat: `${form.tat.trim() || '24'}h`
    });
    setRows(getLabCatalogRows());
    setForm(emptyForm);
    setShowModal(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-black text-brand-start uppercase tracking-[0.16em]">Catalog</p>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Test Catalog</h1>
          <p className="text-sm text-slate-600 font-semibold">The master list of diagnostics your lab performs.</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="shrink-0 px-4 py-2 rounded-xl btn-brand text-white font-black text-sm flex items-center gap-2 shadow-md shadow-brand-start/25 hover:brightness-110 active:scale-[0.98] transition-all"
        >
          <Plus size={16} /> New test
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full min-w-[920px]">
          <thead>
            <tr className="border-b border-slate-100">
              {['Code', 'Name', 'Department', 'Sample', 'Price', 'TAT'].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-[10px] uppercase tracking-widest text-slate-500 font-black">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[0]} className="border-b border-slate-100 last:border-b-0">
                <td className="px-4 py-3 text-sm font-semibold text-slate-600">{row[0]}</td>
                <td className="px-4 py-3 text-sm font-black text-slate-800">{row[1]}</td>
                <td className="px-4 py-3 text-sm text-slate-600">{row[2]}</td>
                <td className="px-4 py-3 text-sm text-slate-600">{row[3]}</td>
                <td className="px-4 py-3 text-sm font-black text-slate-800">₹{row[4]}</td>
                <td className="px-4 py-3 text-sm font-black text-slate-800">{row[5]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[120] bg-slate-900/50 flex items-center justify-center p-4">
          <div className="w-full max-w-[420px] rounded-2xl bg-white shadow-2xl border border-slate-200">
            <div className="px-5 py-4 flex items-center justify-between">
              <h3 className="text-xl font-black text-slate-900">Add new diagnostic test</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>
            <div className="px-5 pb-5 space-y-4">
              <div>
                <label className="text-sm font-semibold text-slate-700 block mb-1.5">Name</label>
                <input
                  autoFocus
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full h-11 rounded-xl border border-brand-start/40 px-3 text-sm outline-none focus:border-brand-start focus:ring-2 focus:ring-brand-start/15"
                />
                {errors.name && <p className="text-xs font-bold text-rose-600 mt-1">{errors.name}</p>}
                {errors.duplicate && <p className="text-xs font-bold text-rose-600 mt-1">{errors.duplicate}</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-semibold text-slate-700 block mb-1.5">Code</label>
                  <input
                    value={form.code}
                    onChange={(e) => setForm((prev) => ({ ...prev, code: e.target.value }))}
                    className="w-full h-11 rounded-xl border border-slate-200 px-3 text-sm outline-none"
                  />
                  {errors.amount && <p className="text-xs font-bold text-rose-600 mt-1">{errors.amount}</p>}
                </div>
                <div>
                  <label className="text-sm font-semibold text-slate-700 block mb-1.5">Department</label>
                  <input
                    value={form.department}
                    onChange={(e) => setForm((prev) => ({ ...prev, department: e.target.value }))}
                    className="w-full h-11 rounded-xl border border-slate-200 px-3 text-sm outline-none"
                  />
                  {errors.tat && <p className="text-xs font-bold text-rose-600 mt-1">{errors.tat}</p>}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-semibold text-slate-700 block mb-1.5">Price (₹)</label>
                  <input
                    value={form.price}
                    onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
                    className="w-full h-11 rounded-xl border border-slate-200 px-3 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-slate-700 block mb-1.5">TAT (hours)</label>
                  <input
                    value={form.tat}
                    onChange={(e) => setForm((prev) => ({ ...prev, tat: e.target.value }))}
                    className="w-full h-11 rounded-xl border border-slate-200 px-3 text-sm outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-700 block mb-1.5">Sample type</label>
                <input
                  value={form.sample}
                  onChange={(e) => setForm((prev) => ({ ...prev, sample: e.target.value }))}
                  className="w-full h-11 rounded-xl border border-slate-200 px-3 text-sm outline-none"
                />
              </div>
              <div className="flex justify-end pt-1">
                <button
                  onClick={handleCreate}
                  className="px-4 py-2 rounded-xl btn-brand text-white font-black text-sm shadow-md shadow-brand-start/20 hover:brightness-110 active:scale-[0.98] transition-all"
                >
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
