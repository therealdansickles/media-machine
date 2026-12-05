// Invoice snapshots come from the operator after reconciliation with the processor.
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { splitInvoice, PRICE } from "../bundle/ledger.js";

const reference = (value) =>
  typeof value === "string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,100}$/.test(value);
const cents = (value) => Number.isSafeInteger(value) && value >= 0;

export function statement(batch) {
  if (
    !batch ||
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(batch.month) ||
    batch.currency !== "USD" ||
    !Array.isArray(batch.invoices) ||
    !Array.isArray(batch.writers) ||
    !batch.writers.length ||
    new Set(batch.writers).size !== batch.writers.length ||
    !batch.writers.every(reference) ||
    !Array.isArray(batch.transfers)
  )
    throw new Error(
      "Check the month, USD currency, roster, invoices and transfers.",
    );
  const writers = new Map(
    batch.writers.map((id) => [
      id,
      { writer: id, earned: 0, transferred: 0, balance: 0 },
    ]),
  );
  const invoices = new Map(),
    subscriptions = new Set(),
    transfers = new Map(),
    detail = [];
  const totals = { collected: 0, fees: 0, deskNet: 0, writerEarnings: 0 };
  for (const i of batch.invoices) {
    if (
      !reference(i.invoice) ||
      !reference(i.subscription) ||
      i.month !== batch.month ||
      i.currency !== "USD" ||
      !cents(i.receivedSubtotalCents) ||
      !cents(i.refundedSubtotalCents)
    )
      throw new Error(
        "Invalid invoice reference, month, currency or pre-tax collection.",
      );
    const allocation = splitInvoice(i);
    if (allocation.hold)
      throw new Error(
        "Resolve disputed invoice " + i.invoice + " before settlement.",
      );
    const receipt = i.status === "failed" ? 0 : PRICE,
      refunded = i.status === "refunded" ? PRICE : 0;
    if (
      i.receivedSubtotalCents !== receipt ||
      i.refundedSubtotalCents !== refunded
    )
      throw new Error(
        "Review partial payments, refunds, or inconsistent status for " +
          i.invoice +
          ".",
      );
    if (i.picks.some((id) => !writers.has(id)))
      throw new Error("Unknown writer on " + i.invoice + ".");
    const fingerprint = JSON.stringify([
      i.subscription,
      i.status,
      i.feeCents,
      [...i.picks].sort(),
    ]);
    if (invoices.has(i.invoice)) {
      if (invoices.get(i.invoice) !== fingerprint)
        throw new Error(
          "Conflicting snapshots for " +
            i.invoice +
            ". Use the latest verified snapshot.",
        );
      continue;
    }
    if (subscriptions.has(i.subscription))
      throw new Error(
        "Review multiple invoices for a subscription in this service month.",
      );
    invoices.set(i.invoice, fingerprint);
    subscriptions.add(i.subscription);
    for (const w of allocation.writers) {
      writers.get(w.id).earned += w.cents;
      detail.push({
        invoice: i.invoice,
        writer: w.id,
        status: i.status,
        cents: w.cents,
      });
      totals.writerEarnings += w.cents;
    }
    totals.collected += allocation.collected;
    totals.fees += allocation.fees;
    totals.deskNet += allocation.deskNet;
  }
  for (const t of batch.transfers) {
    if (
      !reference(t.reference) ||
      t.month !== batch.month ||
      !writers.has(t.writer) ||
      !cents(t.cents)
    )
      throw new Error("Invalid previously completed transfer.");
    const fingerprint = JSON.stringify([t.writer, t.cents]);
    if (transfers.has(t.reference)) {
      if (transfers.get(t.reference) !== fingerprint)
        throw new Error("Conflicting transfer reference " + t.reference + ".");
      continue;
    }
    transfers.set(t.reference, fingerprint);
    writers.get(t.writer).transferred += t.cents;
  }
  for (const w of writers.values()) w.balance = w.earned - w.transferred;
  return {
    month: batch.month,
    currency: "USD",
    units: "cents",
    invoiceCount: invoices.size,
    totals,
    writers: [...writers.values()],
    detail,
  };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    if (!process.argv[2])
      throw new Error("Usage: node scripts/bundle-settlement.mjs month.json");
    const batch = JSON.parse(await readFile(process.argv[2], "utf8"));
    process.stdout.write(JSON.stringify(statement(batch), null, 2) + "\n");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
