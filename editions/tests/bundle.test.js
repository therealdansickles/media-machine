import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { serve } from "../dist/server/index.js";
import { readerPage } from "../src/public-pages.js";
import { example } from "../src/example.js";
import {
  freshSession,
  loadSession,
  settlePeriod,
  validLineup,
} from "../bundle/session.js";
import { curatorPicks } from "../bundle/catalog.js";
import { statement } from "../scripts/bundle-settlement.mjs";
const fixture = () =>
  JSON.parse(
    readFileSync(new URL("../pilot/example-month.json", import.meta.url)),
  );
const demo = () => ({ ...freshSession(), next: [...curatorPicks] });

test("the desk links to the builder, which serves every module with its correct content type", async () => {
  assert.match(readerPage(example), /independent-film-desk\/bundle\//);
  assert.doesNotMatch(
    readerPage({ ...example, slug: "music" }),
    /bundle preview/i,
  );
  const root = "https://example.org/f/independent-film-desk/bundle";
  const redirect = await serve(new Request(root), {}, {});
  assert.equal(redirect.status, 303);
  for (const [file, type] of [
    ["", "text/html"],
    ["reader.js", "application/javascript"],
    ["catalog.js", "application/javascript"],
    ["session.js", "application/javascript"],
    ["ledger.js", "application/javascript"],
    ["bundle.css", "text/css"],
  ]) {
    const result = await serve(new Request(root + "/" + file), {}, {});
    assert.equal(result.status, 200);
    assert.ok(result.headers.get("content-type").startsWith(type));
    assert.ok((await result.text()).length > 0);
  }
});
test("a paid month requires three distinct rostered writers; corrupt local sessions recover", () => {
  for (const picks of [
    [],
    ["sales", "sales", "budgets"],
    ["sales", "budgets", "unknown"],
  ]) {
    assert.equal(validLineup(picks), false);
    const s = demo();
    s.next = picks;
    assert.equal(settlePeriod(s, 1, true), false);
  }
  assert.deepEqual(loadSession("{"), freshSession());
  const s = demo();
  settlePeriod(s, 1, true);
  assert.deepEqual(loadSession(JSON.stringify(s)), s);
  s.receipts[0].picks = ["unknown"];
  assert.deepEqual(loadSession(JSON.stringify(s)), freshSession());
});
test("a swap only affects the next successful period; replay, pause, and failure do not earn shares", () => {
  const s = demo();
  assert.equal(settlePeriod(s, 1, true), true);
  s.next[0] = "budgets";
  assert.deepEqual(s.receipts[0].picks, curatorPicks);
  assert.equal(settlePeriod(s, 1, true), false);
  assert.equal(settlePeriod(s, 2, false), false);
  assert.equal(s.receipts.length, 1);
  s.paused = true;
  assert.equal(settlePeriod(s, 2, true), false);
  s.paused = false;
  assert.equal(settlePeriod(s, 2, true), true);
  assert.equal(s.receipts[1].picks[0], "budgets");
  assert.equal(settlePeriod(s, 3, true), true);
  assert.equal(settlePeriod(s, 4, true), false);
});
test("month-end settlement reconciles a full refund, real fees and existing transfers; repeats are stable", () => {
  const b = fixture(),
    result = statement(b);
  assert.equal(result.invoiceCount, 3);
  assert.deepEqual(result.totals, {
    collected: 3000,
    fees: 225,
    deskNet: 375,
    writerEarnings: 2400,
  });
  assert.equal(result.writers.find((w) => w.writer === "sales").balance, 400);
  b.invoices.push({
    ...b.invoices[0],
    picks: [...b.invoices[0].picks].reverse(),
  });
  b.transfers.push({ ...b.transfers[0] });
  assert.deepEqual(statement(b), result);
  const failed = fixture();
  failed.invoices[0] = {
    ...failed.invoices[0],
    status: "failed",
    receivedSubtotalCents: 0,
    feeCents: 0,
  };
  assert.equal(
    statement(failed).writers.find((w) => w.writer === "nonfiction").balance,
    0,
  );
});
test("late full refund shows any overpayment as a negative balance for review", () => {
  const b = fixture();
  b.invoices[0] = {
    ...b.invoices[0],
    status: "refunded",
    refundedSubtotalCents: 1500,
  };
  b.transfers.push({
    reference: "sent_2",
    month: b.month,
    writer: "nonfiction",
    cents: 400,
  });
  assert.equal(
    statement(b).writers.find((w) => w.writer === "nonfiction").balance,
    -400,
  );
});
test("partial, disputed, wrong-currency and conflicting invoices stop a statement", () => {
  for (const changes of [
    { refundedSubtotalCents: 22 },
    { status: "disputed" },
    { currency: "EUR" },
    { subtotalCents: 1300 },
    { feeCents: -12 },
    { month: "2027-02" },
    { picks: ["a", "b", "c"] },
  ]) {
    const b = fixture();
    Object.assign(b.invoices[0], changes);
    assert.throws(() => statement(b));
  }
  const b = fixture();
  b.invoices.push({ ...b.invoices[0], feeCents: 22 });
  assert.throws(() => statement(b), /Conflicting snapshots/);
  const c = fixture();
  c.invoices[1].subscription = c.invoices[0].subscription;
  assert.throws(() => statement(c), /multiple invoices/);
  const d = fixture();
  d.transfers.push({ ...d.transfers[0], cents: 17 });
  assert.throws(() => statement(d), /Conflicting transfer/);
});

test("legacy sessions and price scenarios preserve the three writer shares", async () => {
  const { invoiceSplit } = await import("../bundle/session.js");
  const historical = { status: "paid", picks: [...curatorPicks], period: 1 };
  assert.equal(invoiceSplit(historical).fees, 75);
  const current = demo();
  settlePeriod(current, 1, true);
  assert.equal(invoiceSplit(current.receipts[0]).fees, 234);
  const { pilotEconomics } = await import("../bundle/ledger.js");
  const old = demo();
  delete old.direct;
  delete old.reason;
  assert.deepEqual(loadSession(JSON.stringify(old)).direct, []);
  for (const [price, expected] of [[1500, 3300], [1800, 16250]]) {
    const model = pilotEconomics(price, 50, 4);
    assert.equal(model.writerTotal, 60000);
    assert.equal(model.contribution, expected);
    assert.equal(model.afterLabor, expected - 12000);
  }
  assert.equal(pilotEconomics(1500, -1, 4), null);
});
