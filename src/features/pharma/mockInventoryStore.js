const INVENTORY_KEY = 'medoho_pharma_inventory';

const defaultInventory = [
  { name: 'Amoxicillin 250mg', stock: 28, rack: 'A2-05' },
  { name: 'Atorvastatin 10mg', stock: 4, rack: 'C2-01' },
  { name: 'Azithromycin 500mg', stock: 39, rack: 'A2-04' },
  { name: 'Cetirizine 10mg', stock: 1175, rack: 'B1-02' },
  { name: 'Ibuprofen 400mg', stock: 0, rack: 'A1-02' },
  { name: 'Insulin Glargine', stock: 22, rack: 'FRIDGE-1' },
  { name: 'Metformin 500mg', stock: 800, rack: 'C1-03' },
  { name: 'Omeprazole 20mg', stock: 250, rack: 'D1-02' },
  { name: 'Telmisartan 40mg', stock: 12, rack: 'A2-06' },
  { name: 'Multivitamin', stock: 6, rack: 'D2-01' },
];

function emitInventoryChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('medoho-inventory-changed'));
  }
}

export function getInventoryList() {
  try {
    const raw = localStorage.getItem(INVENTORY_KEY);
    if (!raw) {
      localStorage.setItem(INVENTORY_KEY, JSON.stringify(defaultInventory));
      return defaultInventory;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return defaultInventory;
    return parsed;
  } catch {
    return defaultInventory;
  }
}

export function getInventoryMetaByName(name) {
  const n = String(name || '').trim().toLowerCase();
  if (!n) return { stock: 0, rack: '' };
  const inventory = getInventoryList();
  const item = inventory.find((it) => String(it.name || '').trim().toLowerCase() === n);
  const fallback = defaultInventory.find((it) => String(it.name || '').trim().toLowerCase() === n);
  return {
    stock: Number(item?.stock ?? fallback?.stock ?? 0),
    rack: String(item?.rack ?? fallback?.rack ?? '').trim()
  };
}

export function getAvailableStockByName(name) {
  return getInventoryMetaByName(name).stock;
}

export function deductInventoryByItems(items) {
  const inventory = getInventoryList();
  const updated = [...inventory];

  for (const it of items || []) {
    const reqName = String(it?.name || '').trim().toLowerCase();
    const qty = Number(it?.qty || 0);
    if (!reqName || qty <= 0) continue;
    const idx = updated.findIndex((x) => String(x.name || '').trim().toLowerCase() === reqName);
    if (idx < 0) {
      return { ok: false, reason: `Not found in inventory: ${it.name}` };
    }
    if (Number(updated[idx].stock || 0) < qty) {
      return { ok: false, reason: `Insufficient stock for ${it.name}` };
    }
  }

  for (const it of items || []) {
    const reqName = String(it?.name || '').trim().toLowerCase();
    const qty = Number(it?.qty || 0);
    if (!reqName || qty <= 0) continue;
    const idx = updated.findIndex((x) => String(x.name || '').trim().toLowerCase() === reqName);
    updated[idx] = { ...updated[idx], stock: Number(updated[idx].stock || 0) - qty };
  }

  localStorage.setItem(INVENTORY_KEY, JSON.stringify(updated));
  emitInventoryChanged();
  return { ok: true };
}

export function syncInventoryFromMedicines(medicines) {
  const next = (Array.isArray(medicines) ? medicines : []).map((m) => ({
    name: String(m?.name || '').trim(),
    stock: Number(m?.availableStock ?? m?.stock ?? 0),
    rack: String(m?.rack || '').trim()
  }));
  localStorage.setItem(INVENTORY_KEY, JSON.stringify(next));
  emitInventoryChanged();
}

