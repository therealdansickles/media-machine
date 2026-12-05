// All amounts are in USD cents. The operator supplies observed fees for real invoices.
export const PRICE = 1500;
export const WRITER_SHARE = 400;
export const SLOTS = 3;
export const completePicks = (picks) =>
  Array.isArray(picks) &&
  picks.length === SLOTS &&
  new Set(picks).size === SLOTS &&
  picks.every(
    (id) => typeof id === "string" && /^[a-z][a-z0-9-]{0,63}$/.test(id),
  );

export function splitInvoice({ status, subtotalCents, feeCents, picks }) {
  if (!completePicks(picks))
    throw new Error("Each invoice needs three distinct writer IDs.");
  if (!Number.isSafeInteger(feeCents) || feeCents < 0)
    throw new Error("Enter the actual nonnegative fee in cents.");
  if (!Number.isSafeInteger(subtotalCents) || subtotalCents !== PRICE)
    throw new Error(
      "Review the invoice manually. Expected a $15 pre-tax bundle.",
    );
  if (!["paid", "failed", "refunded", "disputed"].includes(status))
    throw new Error("Unrecognized invoice status.");
  const hold = status === "disputed";
  const collected = status === "paid" ? PRICE : 0;
  const perWriter = collected ? WRITER_SHARE : 0;
  return {
    hold,
    collected,
    fees: feeCents,
    writers: picks.map((id) => ({ id, cents: perWriter })),
    deskNet: collected - feeCents - SLOTS * perWriter,
  };
}
