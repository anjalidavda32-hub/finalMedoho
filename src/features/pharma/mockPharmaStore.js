import { syncInventoryFromMedicines } from './mockInventoryStore';

const STORE_KEY = 'medoho_pharma_store';

const initialData = {
  medicines: [
    { id: 1, name: 'Amoxicillin 250mg', brand: 'Mox - Sun Pharma', sku: 'MDH-AM250', category: 'Antibiotic', purchasePrice: 8.00, sellingPrice: 11.00, purchasedQty: 100, soldQty: 72, availableStock: 28, minStock: 15, rack: 'A2-05', expiry: '2026-06-26' },
    { id: 2, name: 'Atorvastatin 10mg', brand: 'Lipitor - Pfizer', sku: 'MDH-AT10', category: 'Cardiac', purchasePrice: 6.00, sellingPrice: 9.00, purchasedQty: 50, soldQty: 46, availableStock: 4, minStock: 30, rack: 'C2-01', expiry: '2026-05-12' },
    { id: 3, name: 'Azithromycin 500mg', brand: 'Azee - Cipla', sku: 'MDH-AZ500', category: 'Antibiotic', purchasePrice: 20.00, sellingPrice: 28.00, purchasedQty: 100, soldQty: 61, availableStock: 39, minStock: 20, rack: 'A2-04', expiry: '2026-08-25' },
    { id: 4, name: 'Cetirizine 10mg', brand: "Zyrtec - Dr. Reddy's", sku: 'MDH-CT10', category: 'Antihistamine', purchasePrice: 0.80, sellingPrice: 1.50, purchasedQty: 2000, soldQty: 825, availableStock: 1175, minStock: 100, rack: 'B1-02', expiry: '2027-02-21' },
    { id: 5, name: 'Ibuprofen 400mg', brand: 'Brufen - Abbott', sku: 'MDH-IB400', category: 'Analgesic', purchasePrice: 1.50, sellingPrice: 3.00, purchasedQty: 500, soldQty: 500, availableStock: 0, minStock: 25, rack: 'A1-02', expiry: '2027-04-27' },
    { id: 6, name: 'Insulin Glargine', brand: 'Lantus - Sanofi', sku: 'MDH-INS-G', category: 'Diabetes', purchasePrice: 300.00, sellingPrice: 380.00, purchasedQty: 50, soldQty: 28, availableStock: 22, minStock: 10, rack: 'FRIDGE-1', expiry: '2026-07-26' },
    { id: 7, name: 'Telmisartan 40mg', brand: 'Telma - Glenmark', sku: 'MDH-TL40', category: 'Cardiac', purchasePrice: 3.00, sellingPrice: 5.00, purchasedQty: 200, soldQty: 50, availableStock: 150, minStock: 20, rack: 'A2-06', expiry: '2026-12-01' },
    { id: 8, name: 'Multivitamin', brand: 'Polybion - Merck', sku: 'MDH-MVIT', category: 'Supplement', purchasePrice: 2.00, sellingPrice: 4.50, purchasedQty: 100, soldQty: 20, availableStock: 80, minStock: 10, rack: 'D2-01', expiry: '2027-01-15' },
  ],
  purchases: [
    { id: 'PO-0001', supplier: 'PharmaCorp Distributors', date: '2024-03-15', totalItems: 3, totalAmount: 1800.00, items: [
      { medicineId: 1, name: 'Amoxicillin 250mg', qty: 100, purchasePrice: 8.00 },
      { medicineId: 2, name: 'Atorvastatin 10mg', qty: 50, purchasePrice: 6.00 },
      { medicineId: 3, name: 'Azithromycin 500mg', qty: 100, purchasePrice: 20.00 },
    ]},
    { id: 'PO-0002', supplier: 'MediSupply Co.', date: '2024-04-02', totalItems: 2, totalAmount: 16600.00, items: [
      { medicineId: 4, name: 'Cetirizine 10mg', qty: 2000, purchasePrice: 0.80 },
      { medicineId: 6, name: 'Insulin Glargine', qty: 50, purchasePrice: 300.00 },
    ]}
  ],
  sales: [
    { id: 'INV-0001', date: '2024-04-10', totalItems: 2, totalAmount: 49.50, items: [
      { medicineId: 1, name: 'Amoxicillin 250mg', qty: 3, sellingPrice: 11.00 },
      { medicineId: 4, name: 'Cetirizine 10mg', qty: 11, sellingPrice: 1.50 }
    ]}
  ],
  movements: [
    { id: 'M-1', date: '2024-03-15', type: 'Purchase', qty: 100, source: 'PharmaCorp Distributors', medicineName: 'Amoxicillin 250mg' },
    { id: 'M-2', date: '2024-03-15', type: 'Purchase', qty: 50, source: 'PharmaCorp Distributors', medicineName: 'Atorvastatin 10mg' },
    { id: 'M-3', date: '2024-03-15', type: 'Purchase', qty: 100, source: 'PharmaCorp Distributors', medicineName: 'Azithromycin 500mg' },
    { id: 'M-4', date: '2024-04-02', type: 'Purchase', qty: 2000, source: 'MediSupply Co.', medicineName: 'Cetirizine 10mg' },
    { id: 'M-5', date: '2024-04-02', type: 'Purchase', qty: 50, source: 'MediSupply Co.', medicineName: 'Insulin Glargine' },
    { id: 'M-6', date: '2024-04-10', type: 'Sale', qty: -3, source: 'INV-0001 (POS)', medicineName: 'Amoxicillin 250mg' },
    { id: 'M-7', date: '2024-04-10', type: 'Sale', qty: -11, source: 'INV-0001 (POS)', medicineName: 'Cetirizine 10mg' },
  ]
};

function getStore() {
  try {
    const data = localStorage.getItem(STORE_KEY);
    return data ? JSON.parse(data) : initialData;
  } catch {
    return initialData;
  }
}

function saveStore(data) {
  localStorage.setItem(STORE_KEY, JSON.stringify(data));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('medoho-pharma-store-changed'));
  }
}

export function getMedicines() {
  return getStore().medicines;
}

/** Out if no stock; Low if stock > 0 but at or below minimum; In Stock if above minimum. */
export function deriveInventoryStatus(med) {
  const stock = Number(med?.availableStock ?? med?.stock ?? 0);
  const min = Number(med?.minStock ?? 0);
  if (!Number.isFinite(stock) || stock <= 0) return 'Out';
  if (min > 0 && stock <= min) return 'Low';
  return 'In Stock';
}

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/**
 * One category per medicine, same priority as Alerts Center:
 * expired → expiring within 30 days → out of stock → low stock.
 */
export function classifyMedicineAlert(med) {
  if (!med) return null;
  const today = startOfDay(new Date());
  const in30 = new Date(today);
  in30.setDate(in30.getDate() + 30);

  let expDate = null;
  if (med.expiry) {
    const t = new Date(med.expiry);
    if (!Number.isNaN(t.getTime())) expDate = startOfDay(t);
  }

  const inv = deriveInventoryStatus(med);

  if (expDate && expDate < today) return 'expired';
  if (expDate && expDate >= today && expDate <= in30) return 'expiring-soon';
  if (inv === 'Out') return 'out-of-stock';
  if (inv === 'Low') return 'low-stock';
  return null;
}

export function saveMedicine(medicine) {
  const store = getStore();
  const index = store.medicines.findIndex(m => m.id === medicine.id);
  if (index >= 0) {
    store.medicines[index] = medicine;
  } else {
    store.medicines.push({
      ...medicine,
      id: Math.max(0, ...store.medicines.map(m => m.id)) + 1,
      purchasedQty: 0,
      soldQty: 0,
      availableStock: medicine.stock || 0
    });
  }
  saveStore(store);
}

export function getPurchases() {
  return getStore().purchases;
}

function purchaseLineQty(item) {
  const q = Number(item?.qty ?? item?.quantity ?? 0);
  return Number.isFinite(q) ? q : 0;
}

function applyPurchaseItemsToInventory(store, items, direction = 1) {
  (items || []).forEach((item) => {
    const qty = purchaseLineQty(item) * (direction >= 0 ? 1 : -1);
    if (!item?.name || qty === 0) return;

    const medIndex = store.medicines.findIndex(
      (m) => m.id === item.medicineId || m.name === item.name
    );
    if (medIndex < 0) return;

    const med = store.medicines[medIndex];
    if (direction >= 0) {
      med.purchasedQty = (med.purchasedQty || 0) + qty;
      med.availableStock = (med.availableStock || 0) + qty;
      if (item.purchasePrice) med.purchasePrice = Number(item.purchasePrice);
      if (item.sellingPrice) med.sellingPrice = Number(item.sellingPrice);
      const exp = item.expiryDate || item.expiry;
      if (exp) med.expiry = exp;
    } else {
      med.purchasedQty = Math.max(0, (med.purchasedQty || 0) + qty);
      med.availableStock = Math.max(0, (med.availableStock || 0) + qty);
    }
  });
}

function appendPurchaseMovements(store, po, items, qtySign = 1) {
  const date = po.date || new Date().toISOString().split('T')[0];
  (items || []).forEach((item) => {
    const q = purchaseLineQty(item);
    if (!item?.name || q === 0) return;
    store.movements.unshift({
      id: `M-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      date,
      type: 'Purchase',
      qty: qtySign * q,
      source: po.supplier,
      medicineName: item.name,
    });
  });
}

export function addPurchase(purchaseData) {
  const store = getStore();

  const items = purchaseData.items || [];
  const po = {
    id: `PO-${String(store.purchases.length + 1).padStart(4, '0')}`,
    supplier: purchaseData.supplier,
    invoiceNo: purchaseData.invoiceNo || '',
    date: purchaseData.date || new Date().toISOString().split('T')[0],
    totalItems: items.length,
    totalAmount: items.reduce(
      (sum, item) => sum + purchaseLineQty(item) * Number(item.purchasePrice || 0),
      0
    ),
    invoiceAttachmentName: purchaseData.invoiceAttachmentName || '',
    invoiceAttachmentData: purchaseData.invoiceAttachmentData || '',
    items,
  };

  store.purchases.unshift(po);

  applyPurchaseItemsToInventory(store, items, 1);
  appendPurchaseMovements(store, po, items, 1);

  saveStore(store);
  return po;
}

/**
 * Replace a purchase order: reverses old line quantities, then applies the new payload.
 */
export const updatePurchase = (poId, purchaseData) => {
  const store = getStore();
  const idx = store.purchases.findIndex((p) => p.id === poId);
  if (idx < 0) return null;

  const oldPo = store.purchases[idx];
  const oldItems = oldPo.items || [];

  applyPurchaseItemsToInventory(store, oldItems, -1);
  appendPurchaseMovements(store, oldPo, oldItems, -1);

  const items = purchaseData.items || [];
  const next = {
    ...oldPo,
    supplier: purchaseData.supplier,
    invoiceNo: purchaseData.invoiceNo || '',
    date: purchaseData.date || oldPo.date,
    invoiceAttachmentName: purchaseData.invoiceAttachmentName || '',
    invoiceAttachmentData: purchaseData.invoiceAttachmentData || '',
    totalItems: items.length,
    totalAmount: items.reduce(
      (sum, item) => sum + purchaseLineQty(item) * Number(item.purchasePrice || 0),
      0
    ),
    items,
  };

  store.purchases[idx] = next;

  applyPurchaseItemsToInventory(store, items, 1);
  appendPurchaseMovements(store, next, items, 1);

  saveStore(store);
  return next;
};

/** Remove a PO and reverse its inventory effect. Returns true if found. */
export const deletePurchase = (poId) => {
  const store = getStore();
  const idx = store.purchases.findIndex((p) => p.id === poId);
  if (idx < 0) return false;

  const po = store.purchases[idx];
  const items = po.items || [];

  applyPurchaseItemsToInventory(store, items, -1);
  appendPurchaseMovements(store, po, items, -1);

  store.purchases.splice(idx, 1);
  saveStore(store);
  return true;
};

export function getSales() {
  return getStore().sales;
}

export function addSale(saleData) {
  const store = getStore();
  
  // Record Sale
  const sale = {
    id: saleData.id, // usually generated by Billing
    date: new Date().toISOString().split('T')[0],
    totalItems: saleData.items.length,
    totalAmount: saleData.totalAmount,
    items: saleData.items
  };
  
  store.sales.unshift(sale);

  // Process items: medicines only (consumables handled in POS via consumables store)
  saleData.items.forEach(item => {
    if (item.type === 'consumable') return;

    const medIndex = store.medicines.findIndex(
      (m) => m.id === item.medicineId || m.name === item.name
    );

    if (medIndex < 0) return;

    const med = store.medicines[medIndex];
    med.soldQty = (med.soldQty || 0) + Number(item.qty);
    med.availableStock = Math.max(0, (med.availableStock || 0) - Number(item.qty));

    store.movements.unshift({
      id: `M-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      date: sale.date,
      type: 'Sale',
      qty: -Math.abs(Number(item.qty)),
      source: `${sale.id} (POS)`,
      medicineName: item.name
    });
  });

  saveStore(store);
  syncInventoryFromMedicines(store.medicines);
  return sale;
}

export function getStockMovements() {
  return getStore().movements;
}

// Helper to get stock easily
export function getAvailableStockByName(name) {
  const med = getMedicines().find(m => m.name.toLowerCase() === String(name).trim().toLowerCase());
  return med ? med.availableStock : 0;
}
