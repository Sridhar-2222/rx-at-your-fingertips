// Expiry credit tracking (Build 1.4): simple form to track expiry medicines sent to distributor and credit received.
// No database change — data stored temporarily on phone or in a simple local record.

const p = (en: string, te: string) => ({ en, te });

export type ExpiryCredit = {
  sent: {
    item: string;
    batch: string;
    qty: string;
    mrp: string;
    photo: string | null;
  };
  received: {
    amount: string;
    date: string;
    notes: string;
  };
};

export function blankCredit(): ExpiryCredit {
  const today = new Date().toISOString().split('T')[0] ?? '';
  return {
    sent: { item: '', batch: '', qty: '', mrp: '', photo: null },
    received: { amount: '', date: today, notes: '' },
  };
}

export function checkSentProblem(sent: ExpiryCredit['sent']): 'item' | 'batch' | 'qty' | null {
  if (!sent.item.trim()) return 'item';
  if (!sent.batch.trim()) return 'batch';
  const q = Number(sent.qty);
  if (!sent.qty.trim() || !Number.isFinite(q) || q < 1) return 'qty';
  return null;
}

export function checkReceivedProblem(received: ExpiryCredit['received']): 'amount' | 'date' | null {
  const a = Number(received.amount);
  if (!received.amount.trim() || !Number.isFinite(a) || a < 0) return 'amount';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(received.date.trim())) return 'date';
  return null;
}

export const creditUi = {
  title: p('Expiry Credit', 'ఎక్స్‌పైరీ క్రెడిట్'),
  sent: p('Stock sent', 'పంపిన స్టాక్'),
  received: p('Credit received', 'క్రెడిట్ రిసీవ్'),
  item: p('Item', 'పదార్థం'),
  batch: p('Batch', 'బ్యాచ్'),
  qty: p('Quantity', 'సంఖ్య'),
  mrp: p('MRP', 'MRP'),
  amount: p('Amount (₹)', 'మొత్తం (₹)'),
  date: p('Date received', 'రిసీవ్ చేసిన తేదీ'),
  notes: p('Notes (optional)', 'నోట్‌లు (ఐచ్ఛికం)'),
  photo: p('Photo', 'ఫోటో'),
  submit: p('Save credit record', 'క్రెడిట్ రికార్డ్‌ను సేవ్ చేయండి'),
  submitting: p('Saving…', 'సేవ్ అవుతోంది…'),
  saved: p('Credit record saved', 'క్రెడిట్ రికార్డ్ సేవ్ అయింది'),
  needItem: p('Item needed', 'పదార్థం కావాలి'),
  needBatch: p('Batch needed', 'బ్యాచ్ కావాలి'),
  needQty: p('Quantity needed', 'సంఖ్య కావాలి'),
  needAmount: p('Amount needed', 'మొత్తం కావాలి'),
  needDate: p('Date needed', 'తేదీ కావాలి'),
};
