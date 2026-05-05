/** Name on a prescription/invoice line */
export function formatAttendingDoctorName(recordDoctorName, patientDoctorName) {
  const a = (recordDoctorName ?? '').trim();
  if (a) return a;
  const b = (patientDoctorName ?? '').trim();
  return b || '—';
}

/** Maps a bill row from Patient profile (`patient.bills[]`) → central Billing store invoice shape. */
export function patientBillToInvoice(patient, bill) {
  const payModeRaw = String(bill?.paymentMode || '').toLowerCase();
  const payMode =
    payModeRaw === 'split' ? 'split' : payModeRaw === 'upi' ? 'upi' : payModeRaw === 'card' ? 'card' : 'cash';

  const payLabel =
    payMode === 'cash'
      ? 'Cash'
      : payMode === 'card'
        ? 'Card / Debit / Credit'
        : payMode === 'upi'
          ? 'UPI / Online'
          : 'Split Payment';

  const paySplits =
    payMode === 'split' && Array.isArray(bill?.splitPayments)
      ? bill.splitPayments.reduce(
          (acc, s) => {
            const mode = String(s?.mode || '').toLowerCase();
            const amt = Number(s?.amount) || 0;
            if (mode.includes('cash')) acc.cash += amt;
            else if (mode.includes('upi')) acc.upi += amt;
            else if (mode.includes('card')) acc.card += amt;
            return acc;
          },
          { cash: 0, upi: 0, card: 0 }
        )
      : null;

  const fees = (bill?.items || []).map((i) => ({
    t: i?.type || 'Other Charges',
    d: i?.desc || '',
    a: Number(i?.price) || 0
  }));

  const labLikeItems = (bill?.items || []).filter((i) =>
    /lab test|imaging|x-ray|report/i.test(String(i?.type || ''))
  );
  const reportLineItemsFromBill = Array.isArray(bill?.reportLineItems)
    ? bill.reportLineItems
    : labLikeItems.length > 0
      ? labLikeItems.map((i) => ({
          name: String(i?.desc || i?.type || 'Report').trim() || 'Report',
          fee: Number(i?.price) || 0
        }))
      : null;

  return {
    id: bill?.id,
    name: patient?.name || bill?.patientName || 'Patient',
    date: bill?.date || new Date().toISOString().split('T')[0],
    amount: Number(bill?.total) || fees.reduce((s, f) => s + (Number(f.a) || 0), 0),
    status: String(bill?.status || '').toLowerCase() === 'paid' ? 'paid' : 'pending',
    docName: formatAttendingDoctorName(bill?.doctorName, patient?.doctorName),
    hospName: bill?.hospitalName || patient?.hospitalName || 'Medoho Health Clinic',
    hospAddr: bill?.address || bill?.hospitalAddress || patient?.hospitalAddress || '—',
    patientAddr: bill?.patientAddress || patient?.address || '—',
    hospPhone: bill?.phone || patient?.phone || '—',
    patientId: patient?.id || '—',
    patientAge: patient?.age ?? '—',
    patientGender: patient?.gender ?? '—',
    patientPhone: patient?.phone ?? '—',
    dept: patient?.dept || patient?.department || 'General',
    fees,
    ...(reportLineItemsFromBill?.length ? { reportLineItems: reportLineItemsFromBill } : {}),
    payMode,
    payLabel,
    paySplits
  };
}
