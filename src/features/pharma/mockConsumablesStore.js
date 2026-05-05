import { addConsumableBillItem } from '../billing/mockBillingStore';

const CONSUMABLES_KEY = 'medoho_consumables_v1';
const CONSUMABLE_USAGE_KEY = 'medoho_consumable_usage_v1';
const CONSUMABLE_PURCHASES_KEY = 'medoho_consumable_purchases_v1';
const CONSUMABLES_CHANGED_EVENT = 'medoho-consumables-changed';

const defaultConsumables = [
  {
    id: 1,
    name: 'Cotton Roll 500g',
    brand: 'Datt - Datt Mediproducts',
    sku: 'MDH-CT-500',
    category: 'Cotton',
    stock: 40,
    minStock: 20,
    price: 80,
    expiry: '2028-04-16',
    rack: 'CON-3',
  },
  {
    id: 2,
    name: 'Surgical Gloves (M)',
    brand: 'MediSafe - MediSafe',
    sku: 'MDH-GLV-M',
    category: 'Gloves',
    stock: 2000,
    minStock: 200,
    price: 3.5,
    expiry: '2028-04-16',
    rack: 'CON-1',
  },
  {
    id: 3,
    name: 'Surgical Mask',
    brand: 'Medline - Medline',
    sku: 'MDH-MSK',
    category: 'Surgical',
    stock: 5000,
    minStock: 500,
    price: 2,
    expiry: '2027-10-19',
    rack: 'CON-4',
  },
  {
    id: 4,
    name: 'Syringe 5ml',
    brand: 'BD - BD',
    sku: 'MDH-SY5',
    category: 'Syringe',
    stock: 1500,
    minStock: 100,
    price: 5,
    expiry: '2027-04-27',
    rack: 'CON-2',
  }
];

const safeParse = (raw, fallback) => {
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

function deriveStatus(item) {
  const stock = Number(item?.stock || 0);
  const minStock = Number(item?.minStock || 0);
  if (stock <= 0) return 'Out';
  if (minStock > 0 && stock <= minStock) return 'Low';
  return 'In Stock';
}

function normalizeConsumable(item) {
  return {
    ...item,
    stock: Number(item?.stock || 0),
    minStock: Number(item?.minStock || 0),
    price: Number(item?.price || 0),
    status: deriveStatus(item),
  };
}

function notifyChanged() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CONSUMABLES_CHANGED_EVENT));
  window.dispatchEvent(new CustomEvent('medoho-pharma-store-changed'));
}

function loadConsumables() {
  if (typeof window === 'undefined') return defaultConsumables.map(normalizeConsumable);
  const raw = window.localStorage.getItem(CONSUMABLES_KEY);
  if (!raw) {
    const seeded = defaultConsumables.map(normalizeConsumable);
    window.localStorage.setItem(CONSUMABLES_KEY, JSON.stringify(seeded));
    return seeded;
  }
  const parsed = safeParse(raw, defaultConsumables);
  const list = Array.isArray(parsed) ? parsed : defaultConsumables;
  return list.map(normalizeConsumable);
}

function persistConsumables(list) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(CONSUMABLES_KEY, JSON.stringify(list.map(normalizeConsumable)));
}

function loadUsage() {
  if (typeof window === 'undefined') return [];
  const raw = window.localStorage.getItem(CONSUMABLE_USAGE_KEY);
  if (!raw) return [];
  const parsed = safeParse(raw, []);
  return Array.isArray(parsed) ? parsed : [];
}

function persistUsage(rows) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(CONSUMABLE_USAGE_KEY, JSON.stringify(rows));
}

function loadConsumablePurchases() {
  if (typeof window === 'undefined') return [];
  const raw = window.localStorage.getItem(CONSUMABLE_PURCHASES_KEY);
  if (!raw) return [];
  const parsed = safeParse(raw, []);
  return Array.isArray(parsed) ? parsed : [];
}

function persistConsumablePurchases(list) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(CONSUMABLE_PURCHASES_KEY, JSON.stringify(list));
}

export function getConsumablePurchases() {
  return loadConsumablePurchases();
}

/**
 * Persist a consumable PO and apply each line to inventory (stock + optional price/expiry/rack).
 */
export function addConsumablePurchase(purchaseData) {
  const list = loadConsumablePurchases();
  const maxN = list.reduce((m, p) => {
    const match = String(p?.id || '').match(/^CPO-(\d+)$/i);
    return match ? Math.max(m, Number(match[1])) : m;
  }, 0);
  const itemsIn = purchaseData.items || [];
  const normalizedItems = itemsIn.map((it) => {
    const qty = Number(it.quantity ?? it.qty ?? 0);
    return {
      consumableId: Number(it.consumableId ?? it.medicineId ?? 0),
      name: it.name,
      brand: it.brand || '',
      sku: it.sku || '',
      category: it.category || '',
      quantity: qty,
      purchasePrice: Number(it.purchasePrice || 0),
      sellingPrice: Number(it.sellingPrice ?? it.price ?? 0),
      expiryDate: it.expiryDate || it.expiry || '',
      rack: it.rack || '',
      batchNo: it.batchNo || '',
    };
  });
  const totalQty = normalizedItems.reduce((s, it) => s + Number(it.quantity || 0), 0);
  const po = {
    id: `CPO-${String(maxN + 1).padStart(4, '0')}`,
    kind: 'consumable',
    supplier: purchaseData.supplier,
    invoiceNo: purchaseData.invoiceNo || '',
    date: purchaseData.date || new Date().toISOString().split('T')[0],
    totalItems: normalizedItems.length,
    totalQuantity: totalQty,
    totalAmount: normalizedItems.reduce(
      (sum, it) => sum + Number(it.quantity || 0) * Number(it.purchasePrice || 0),
      0
    ),
    invoiceAttachmentName: purchaseData.invoiceAttachmentName || '',
    invoiceAttachmentData: purchaseData.invoiceAttachmentData || '',
    items: normalizedItems,
  };
  list.unshift(po);
  persistConsumablePurchases(list);

  normalizedItems.forEach((item) => {
    const qty = Number(item.quantity || 0);
    if (qty <= 0 || !String(item.name || '').trim()) return;
    const all = loadConsumables();
    let existing = null;
    if (Number(item.consumableId) > 0) {
      existing = all.find((c) => Number(c.id) === Number(item.consumableId));
    }
    if (!existing) {
      existing = all.find(
        (c) =>
          String(c.name || '').trim().toLowerCase() === String(item.name || '').trim().toLowerCase()
      );
    }
    if (existing) {
      addConsumableStock({ consumableId: existing.id, quantity: qty });
      const patch = {};
      if (item.sellingPrice != null && Number(item.sellingPrice) >= 0) patch.price = Number(item.sellingPrice);
      if (item.expiryDate) patch.expiry = item.expiryDate;
      if (item.rack) patch.rack = String(item.rack);
      if (item.sku) patch.sku = String(item.sku);
      if (item.brand) patch.brand = String(item.brand);
      if (Object.keys(patch).length) updateConsumable(existing.id, patch);
    } else {
      addConsumable({
        name: String(item.name).trim(),
        brand: item.brand || '',
        sku: item.sku || `CON-${Date.now()}`,
        category: item.category || 'General',
        stock: qty,
        minStock: 0,
        price: Number(item.sellingPrice || 0),
        expiry: item.expiryDate || '',
        rack: item.rack || '',
      });
    }
  });

  notifyChanged();
  return po;
}

/** Remove a consumable PO record only (does not reverse stock). */
export function deleteConsumablePurchase(poId) {
  const list = loadConsumablePurchases();
  const idx = list.findIndex((p) => p.id === poId);
  if (idx < 0) return false;
  list.splice(idx, 1);
  persistConsumablePurchases(list);
  notifyChanged();
  return true;
}

export function getConsumables() {
  return loadConsumables();
}

export function getConsumableUsage() {
  return loadUsage();
}

export function addConsumable(payload) {
  const current = loadConsumables();
  const nextId = Math.max(0, ...current.map((x) => Number(x.id || 0))) + 1;
  const row = normalizeConsumable({ ...payload, id: nextId });
  const next = [row, ...current];
  persistConsumables(next);
  notifyChanged();
  return row;
}

export function updateConsumable(consumableId, patch) {
  const current = loadConsumables();
  const idNum = Number(consumableId);
  const idx = current.findIndex((x) => Number(x.id) === idNum);
  if (idx < 0) return null;
  const updated = normalizeConsumable({ ...current[idx], ...patch });
  current[idx] = updated;
  persistConsumables(current);
  notifyChanged();
  return updated;
}

export function addConsumableStock({ consumableId, quantity }) {
  const qty = Number(quantity || 0);
  if (!Number.isFinite(qty) || qty <= 0) return { ok: false, message: 'Quantity must be greater than 0.' };
  const current = loadConsumables();
  const idNum = Number(consumableId);
  const idx = current.findIndex((x) => Number(x.id) === idNum);
  if (idx < 0) return { ok: false, message: 'Consumable not found.' };
  current[idx] = normalizeConsumable({ ...current[idx], stock: Number(current[idx].stock || 0) + qty });
  persistConsumables(current);
  notifyChanged();
  return { ok: true, consumable: current[idx] };
}

/**
 * Endpoint-like function for POST /consumables/use
 * - validate quantity and stock
 * - deduct stock
 * - create usage row
 * - push item into billing (type=consumable)
 */
export function postUseConsumable({
  patient_id,
  patient_name,
  patient_phone,
  consumable_id,
  quantity,
  used_for = ''
}) {
  const qty = Number(quantity || 0);
  if (!patient_id) return { ok: false, message: 'Patient is required.' };
  if (!consumable_id) return { ok: false, message: 'Consumable is required.' };
  if (!Number.isFinite(qty) || qty <= 0) return { ok: false, message: 'Quantity must be greater than 0.' };

  const consumables = loadConsumables();
  const idx = consumables.findIndex((c) => Number(c.id) === Number(consumable_id));
  if (idx < 0) return { ok: false, message: 'Consumable not found.' };

  const selected = consumables[idx];
  const available = Number(selected.stock || 0);
  if (qty > available) {
    return { ok: false, message: `Insufficient stock. Available: ${available}` };
  }

  const updated = normalizeConsumable({ ...selected, stock: available - qty });
  consumables[idx] = updated;
  persistConsumables(consumables);

  const usageRows = loadUsage();
  const usage = {
    _id: `CU-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    patient_id,
    consumable_id: Number(consumable_id),
    quantity: qty,
    used_for: String(used_for || '').trim(),
    date: new Date().toISOString(),
    item_name: selected.name,
    price: Number(selected.price || 0),
    total: qty * Number(selected.price || 0),
  };
  usageRows.unshift(usage);
  persistUsage(usageRows);

  const bill = addConsumableBillItem({
    patientId: patient_id,
    patientName: patient_name || 'Walk-in',
    patientPhone: patient_phone || '—',
    itemName: selected.name,
    quantity: qty,
    price: Number(selected.price || 0),
    usedFor: usage.used_for,
    dateIso: usage.date,
  });

  notifyChanged();
  return {
    ok: true,
    usage,
    consumable: updated,
    bill,
  };
}

/**
 * Deduct consumable stock for a unified pharmacy POS invoice (no separate consumable bill).
 * @param {Array<{ consumableId: number, name?: string, qty: number }>} lines
 * @param {{ patientId?: string, invoiceId?: string }} meta
 */
export function applyPosConsumableDeductions(lines, meta = {}) {
  const patientId = String(meta.patientId || '—').trim() || '—';
  const invoiceId = String(meta.invoiceId || '').trim();

  const consumables = loadConsumables();
  const normalized = (lines || []).filter((l) => Number(l?.qty || 0) > 0);

  for (const line of normalized) {
    const qty = Number(line.qty || 0);
    const idNum = Number(line.consumableId);
    const idx = consumables.findIndex((c) => Number(c.id) === idNum);
    if (idx < 0) {
      return { ok: false, message: `Consumable not found: ${line.name || line.consumableId}` };
    }
    const avail = Number(consumables[idx].stock || 0);
    if (qty > avail) {
      return {
        ok: false,
        message: `Insufficient stock for ${consumables[idx].name}. Available: ${avail}, requested: ${qty}.`,
      };
    }
  }

  for (const line of normalized) {
    const qty = Number(line.qty || 0);
    const idNum = Number(line.consumableId);
    const idx = consumables.findIndex((c) => Number(c.id) === idNum);
    const selected = consumables[idx];
    const avail = Number(selected.stock || 0);
    consumables[idx] = normalizeConsumable({ ...selected, stock: avail - qty });
  }
  persistConsumables(consumables);

  const usageRows = loadUsage();
  const usedFor = invoiceId ? `POS invoice ${invoiceId}` : 'POS sale';
  for (const line of normalized) {
    const idNum = Number(line.consumableId);
    const selected = consumables.find((c) => Number(c.id) === idNum);
    if (!selected) continue;
    const qty = Number(line.qty || 0);
    const unit = Number(selected.price || 0);
    usageRows.unshift({
      _id: `CU-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      patient_id: patientId,
      consumable_id: idNum,
      quantity: qty,
      used_for: usedFor,
      date: new Date().toISOString(),
      item_name: selected.name,
      price: unit,
      total: Math.round(qty * unit * 100) / 100,
    });
  }
  persistUsage(usageRows);
  notifyChanged();
  return { ok: true };
}

export const consumablesStoreEvents = {
  changed: CONSUMABLES_CHANGED_EVENT,
};

