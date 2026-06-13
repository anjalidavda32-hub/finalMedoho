import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BedDouble, User, ChevronDown, Check } from 'lucide-react';
import { getBeds, getBedStatusCounts, updateBedStatus } from '../mockIpdStore';
import { BED_STATUS_STYLES, inr } from '../ipdUtils';

const FILTERS = [
  { key: 'all', label: 'All beds' },
  { key: 'available', label: 'Available' },
  { key: 'occupied', label: 'Occupied' },
  { key: 'reserved', label: 'Reserved' },
  { key: 'cleaning', label: 'Cleaning' },
];

function BedCard({ bed, onStatusClick, menuBedId, setMenuBedId }) {
  const style = BED_STATUS_STYLES[bed.status] || BED_STATUS_STYLES.available;
  const menuOpen = menuBedId === bed.id;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setMenuBedId(menuOpen ? null : bed.id)}
        className={`w-full text-left rounded-xl border p-3 transition-shadow hover:shadow-md ${style.card}`}
      >
        <div className="flex items-start justify-between mb-2">
          <span className={`text-sm font-black ${style.text}`}>{bed.id}</span>
          <BedDouble size={14} className={style.text} />
        </div>
        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/60 ${style.text}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
          {style.label}
        </span>
        {bed.patientName && (
          <p className={`flex items-center gap-1 mt-2 text-xs font-semibold ${style.text}`}>
            <User size={12} /> {bed.patientName}
          </p>
        )}
        <p className={`text-[10px] mt-2 ${style.text} opacity-70`}>{inr(bed.pricePerDay)}/day</p>
      </button>

      {menuOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setMenuBedId(null)} />
          <div className="absolute top-full left-0 mt-1 z-20 bg-white rounded-xl border border-slate-200 shadow-lg p-2 min-w-[140px]">
            <p className="text-xs font-black text-slate-700 px-2 py-1 mb-1">Update status</p>
            {['available', 'reserved', 'cleaning'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  if (bed.status === 'occupied' && s === 'available') {
                    updateBedStatus(bed.id, 'cleaning');
                  } else {
                    updateBedStatus(bed.id, s);
                  }
                  setMenuBedId(null);
                }}
                className="w-full text-left px-2 py-1.5 text-sm rounded-lg hover:bg-slate-50 capitalize"
              >
                {s}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function IpdBedManagementPage() {
  const [beds, setBeds] = useState([]);
  const [filter, setFilter] = useState('all');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [menuBedId, setMenuBedId] = useState(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const refresh = () => setBeds(getBeds());
    refresh();
    window.addEventListener('medoho-ipd-changed', refresh);
    return () => window.removeEventListener('medoho-ipd-changed', refresh);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const counts = getBedStatusCounts();

  const filtered = useMemo(() => {
    if (filter === 'all') return beds;
    return beds.filter((b) => b.status === filter);
  }, [beds, filter]);

  const grouped = useMemo(() => {
    const wards = {};
    filtered.forEach((bed) => {
      const key = bed.wardType;
      if (!wards[key]) {
        wards[key] = { wardType: bed.wardType, wardName: bed.wardName, rooms: {} };
      }
      if (!wards[key].rooms[bed.roomId]) {
        wards[key].rooms[bed.roomId] = { roomId: bed.roomId, roomName: bed.roomName, beds: [] };
      }
      wards[key].rooms[bed.roomId].beds.push(bed);
    });
    return Object.values(wards);
  }, [filtered]);

  const currentFilter = FILTERS.find((f) => f.key === filter);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-black text-slate-800">Bed Management</h2>
          <p className="text-sm text-slate-500 mt-1">Monitor and manage bed occupancy across wards</p>
        </div>
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-700 min-w-[160px] justify-between"
          >
            {currentFilter?.label} ({counts[filter] ?? counts.all})
            <ChevronDown size={16} />
          </button>
          {dropdownOpen && (
            <div className="absolute right-0 mt-1 w-full min-w-[180px] bg-white rounded-xl border border-slate-200 shadow-lg z-20 overflow-hidden">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => { setFilter(f.key); setDropdownOpen(false); }}
                  className={`w-full flex items-center justify-between px-4 py-2.5 text-sm font-semibold ${
                    filter === f.key ? 'bg-brand-start text-white' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {f.label} ({counts[f.key]})
                  {filter === f.key && <Check size={14} />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-8">
        {grouped.map((ward) => (
          <section key={ward.wardType}>
            <div className="flex items-center gap-2 mb-4">
              <BedDouble size={18} className="text-brand-start" />
              <div>
                <h3 className="text-base font-black text-slate-800">{ward.wardName}</h3>
                <p className="text-[10px] font-black text-slate-400 tracking-widest uppercase">{ward.wardType}</p>
              </div>
            </div>
            <div className="space-y-4">
              {Object.values(ward.rooms).map((room) => (
                <div key={room.roomId} className="bg-white rounded-2xl border border-slate-200 p-4">
                  <p className="text-sm font-bold text-slate-700 mb-3">{room.roomName}</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {room.beds.map((bed) => (
                      <BedCard
                        key={bed.id}
                        bed={bed}
                        menuBedId={menuBedId}
                        setMenuBedId={setMenuBedId}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
