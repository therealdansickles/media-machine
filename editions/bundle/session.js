import { writerById } from "./catalog.js";
import { completePicks, splitInvoice, PRICE } from "./ledger.js";

export const DEMO_FEE = 75;
export function validLineup(ids, full = true) {
  return (
    Array.isArray(ids) &&
    ids.length <= 3 &&
    new Set(ids).size === ids.length &&
    ids.every((id) => writerById.has(id)) &&
    (!full || completePicks(ids))
  );
}
export function freshSession() {
  return {
    draft: [],
    next: [],
    receipts: [],
    reads: [],
    sampleIds: [],
    intent: "",
    failed: false,
    paused: false,
  };
}
export function loadSession(raw) {
  const blank = freshSession();
  try {
    const s = JSON.parse(raw);
    if (
      !s ||
      !validLineup(s.draft, false) ||
      !validLineup(s.next, false) ||
      !Array.isArray(s.receipts) ||
      s.receipts.length > 3 ||
      !s.receipts.every(
        (r, i) =>
          r.period === i + 1 &&
          validLineup(r.picks) &&
          ["paid", "refunded"].includes(r.status),
      ) ||
      !Array.isArray(s.reads) ||
      !s.reads.every((r) => s.receipts[r.period - 1]?.picks.includes(r.id)) ||
      !Array.isArray(s.sampleIds) ||
      !validSampleIds(s.sampleIds) ||
      !["", "yes", "no", "unsure"].includes(s.intent) ||
      typeof s.paused !== "boolean" ||
      typeof s.failed !== "boolean" ||
      (s.receipts.length && !validLineup(s.next))
    )
      return blank;
    return s;
  } catch {
    return blank;
  }
}
function validSampleIds(ids) {
  return (
    ids.length <= writerById.size &&
    new Set(ids).size === ids.length &&
    ids.every((id) => writerById.has(id))
  );
}
export function settlePeriod(s, expectedPeriod, success) {
  if (
    s.paused ||
    expectedPeriod !== s.receipts.length + 1 ||
    expectedPeriod > 3 ||
    !validLineup(s.next)
  )
    return false;
  if (!success) {
    s.failed = true;
    return false;
  }
  s.receipts.push({
    period: expectedPeriod,
    picks: [...s.next],
    status: "paid",
  });
  s.failed = false;
  s.draft = [...s.next];
  return true;
}
export function invoiceSplit(receipt) {
  return splitInvoice({ ...receipt, subtotalCents: PRICE, feeCents: DEMO_FEE });
}
