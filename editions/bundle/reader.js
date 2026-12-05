import { writers, writerById, projects } from "./catalog.js";
import { SLOTS, PRICE, WRITER_SHARE, pilotEconomics } from "./ledger.js";
import {
  freshSession,
  loadSession,
  validLineup,
  settlePeriod,
  invoiceSplit,
  DEMO_FEE,
} from "./session.js";

const practice = new URL(location.href).searchParams.get("practice") === "1";
const key = "media-machine.film-desk.bundle.v1";
let state = freshSession();
let privateStorage = false;
try {
  if (!practice) state = loadSession(localStorage.getItem(key));
} catch {
  privateStorage = true;
}
let stage = "choose";
let editing = false;
const sharedIds = (
  new URL(location.href).searchParams.get("picks") || ""
).split(",");
const sharedLineup = validLineup(sharedIds) ? sharedIds : null;
const panel = document.getElementById("panel");
const notice = document.getElementById("notice");
const last = () => state.receipts.at(-1);
const currentView = () =>
  ["payments", "pilot", "sample"].includes(location.hash.slice(1))
    ? location.hash.slice(1)
    : "reader";
const cash = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    n / 100,
  );
const names = (ids) => ids.map((id) => writerById.get(id).name).join(", ");
const status = (text) => {
  notice.textContent = text;
};
function persist() {
  if (practice) return;
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    privateStorage = true;
  }
}
function rerender(message, focusId) {
  persist();
  render();
  status(
    message ||
      (privateStorage
        ? "Browser storage is unavailable. Export before closing."
        : ""),
  );
  if (focusId) document.getElementById(focusId)?.focus();
}
function heading(title, description) {
  return (
    '<div class="section-head"><h2 tabindex="-1" id="view-heading">' +
    title +
    '</h2><p class="desc">' +
    description +
    "</p></div>"
  );
}
function button(label, action, cls = "outline", attrs = "") {
  return (
    '<button type="button" class="' +
    cls +
    '" data-action="' +
    action +
    '" ' +
    attrs +
    ">" +
    label +
    "</button>"
  );
}
function totals() {
  return (
    '<div class="pair"><span>Monthly price</span><strong class="price">' +
    cash(PRICE) +
    "</strong></div>" +
    '<div class="pair"><span>Three writer shares</span><strong>' +
    cash(SLOTS * WRITER_SHARE) +
    "</strong></div>" +
    '<div class="pair"><span>Desk before fees</span><strong>' +
    cash(PRICE - SLOTS * WRITER_SHARE) +
    "</strong></div>"
  );
}
function list(ids) {
  return (
    "<ul>" +
    Array.from(
      { length: SLOTS },
      (_, i) =>
        '<li class="' +
        (ids[i] ? "" : "inactive") +
        '">' +
        (ids[i] ? writerById.get(ids[i]).name : "Choose a writer") +
        "</li>",
    ).join("") +
    "</ul>"
  );
}
function roster() {
  return writers.map((w) => {
    const chosen = state.draft.includes(w.id);
    const existing = state.direct.includes(w.id);
    return `<article class="card${chosen ? " selected" : ""}">
      <div class="row"><div><span class="beat">${w.beat}</span><h3>${w.title}</h3></div>
      ${button(chosen ? "Remove" : "Add", "pick", "pick", `id="pick-${w.id}" data-id="${w.id}" aria-pressed="${chosen}" aria-label="${chosen ? "Remove" : "Add"} ${w.name}" ${existing ? "disabled" : ""}`)}
      </div><p class="byline">By ${w.name}</p>
      <p class="benefit"><strong>Paid access</strong> · ${w.benefit}</p>
      <details data-sample="${w.id}"><summary>Read free sample</summary><p>${w.sample}</p></details>
      ${existing ? '<small class="existing-mark">Already in your direct subscriptions</small>' : ""}
      </article>`;
  }).join("");
}
function directCheck() {
  return `<details class="direct" id="direct-check"><summary>Already pay for one of these?</summary>
    <p>Mark publications you pay for directly. We’ll leave those out of your bundle. Your original subscriptions and bills stay as they are.</p>
    <div class="direct-list">${writers.map(w => `<label><input id="direct-${w.id}" type="checkbox" data-id="${w.id}" data-direct ${state.direct.includes(w.id) ? "checked" : ""}> ${w.name} · ${w.beat}</label>`).join("")}</div>
    </details>`;
}
function builder() {
  const renewal = Boolean(last());
  const complete = validLineup(state.draft);
  const needed = SLOTS - state.draft.length;
  return `<div class="spread"><section>
    ${heading(renewal ? "Choose next month’s writers" : "Build your reading bundle",
      "Pick any three below, or start with a project and change the writers. These six publications and their benefits are fictional examples.")}
    ${sharedLineup ? button("Use shared lineup: " + names(sharedLineup), "shared", "outline") : ""}
    <div class="projects" role="group" aria-label="Project starting points">${projects.map(proj =>
      button(proj.label, "project", "outline", `id="project-${proj.id}" data-id="${proj.id}" aria-pressed="${proj.picks.every(id => state.draft.includes(id))}"`)).join("")}</div>
    ${directCheck()}
    <div class="roster">${roster()}</div></section>
    <aside class="sheet" id="lineup" tabindex="-1">
      <span class="cap">Your bundle · ${state.draft.length} of 3</span><h2>Monthly selection</h2>${list(state.draft)}
      <div class="pair"><span>Monthly total before tax</span><strong class="price">$15</strong></div>
      ${button(renewal ? "Save next lineup" : "Review my bundle", "review", "primary", complete ? "" : "disabled")}
      <p class="fine">${needed ? "Choose " + needed + " more to continue." : renewal ? "Changes start with the next successful renewal." : "Preview only. No card or payment."}</p>
      ${complete ? button("Copy lineup link", "share", "linkbtn") : ""}
      ${renewal ? button("Keep previous lineup", "discard", "linkbtn") : ""}
      <details><summary>Where does my $15 go?</summary><p>$4 goes to each writer you select for a paid month. The other $3 covers the Desk and fees.</p></details>
      <details><summary>What arrives in my inbox?</summary><p>The Desk sends one Friday email. A publisher may also send its regular emails according to your settings there. Paid access would start when your subscription is activated.</p></details>
    </aside>
    <div class="mobile-lineup"><span>${state.draft.length} of 3 selected · $15/mo</span>
      ${complete ? button(renewal ? "Save next lineup" : "Review my bundle","review","primary") : button("View my picks","jump","outline")}</div></div>`;
}
function sampleIssue() {
  return `<section class="reading sample-sheet">${heading("A Friday at the Film Desk","A sample issue for a producer planning a release. Each link would open the writer’s original publication. These examples are free to read here.")}
    ${["budgets","festivals","sales"].map(id => {
      const w = writerById.get(id);
      return `<article><span class="beat">${w.beat} · ${w.name}</span><h3>${w.title}</h3><p class="desc">${w.intro}</p><details data-sample="${id}"><summary>Read free sample</summary><p>${w.sample}</p></details></article>`;
    }).join("")}<p><a class="cta" href="${last() ? "#reader" : "#build"}">${last() ? "Back to my bundle" : "Build my bundle"}</a></p></section>`;
}
function confirmation() {
  return `<div class="spread"><section>${heading("Review your bundle","One month of the paid tiers below. The proposed subscription would give you access at the publishers’ sites once activated, plus a Friday email.")}
    ${state.draft.map(id => {
      const w = writerById.get(id);
      return `<article class="card"><span class="beat">${w.beat}</span><h3>${w.name}</h3><p>${w.benefit}</p></article>`;
    }).join("")}
    ${button("Edit my picks or flag a direct subscription","edit-first","linkbtn")}
    </section><aside class="sheet"><span class="cap">First month · preview</span><h2>Your monthly total</h2>${totals()}
    <p>$4 to each selected writer. Swap picks or pause before your next renewal. Your direct subscriptions have their own billing.</p>
    ${button("Preview my first month", "start", "primary", 'data-period="1"')}
    <p class="fine">Records a simulated $15 payment on this device. No card required.</p></aside></div>`;
}
function digest(r) {
  if (r.status !== "paid")
    return '<p class="desc">The sample reading list is closed for this refunded period.</p>';
  return (
    '<div class="reading"><span class="cap">Sample Friday issue · Month ' +
    r.period +
    '</span><h2 id="reading-title" tabindex="-1">Your Friday reading list</h2>' +
    r.picks
      .map((id) => {
        const w = writerById.get(id);
        return (
          '<article><p class="beat">' +
          w.name +
          " / " +
          w.beat +
          "</p><h3>" +
          w.title +
          '</h3><details data-read="' +
          id +
          '"><summary>Read sample piece</summary><p>' +
          w.sample +
          "</p></details></article>"
        );
      })
      .join("") +
    "</div>"
  );
}
function member() {
  const r = last();
  const end = r.period >= 3;
  const upcoming = r.period + 1;
  const overlap = state.next.some(id => state.direct.includes(id));
  return (
    '<div class="spread"><section>' +
    digest(r) +
    '<p class="fine">The proposed subscription includes the listed paid benefits at each publication. This preview repeats sample writing across billing cycles.</p></section>' +
    '<aside class="sheet"><span class="cap">Month ' +
    r.period +
    " · " +
    (r.status === "paid" ? "Test receipt" : "Refunded") +
    "</span><h2>" +
    (end ? "Pilot complete" : "Next renewal") +
    "</h2>" +
    (end
      ? "<p>You reached the third preview month. You can review the writer statement or record your decision in Pilot notes.</p>"
      : state.paused
        ? "<p>Renewal is paused. Your current paid issue remains available.</p>" +
          button("Resume renewal", "resume", "primary")
        : "<p>Month " +
          upcoming +
          " lineup</p>" +
          list(state.next) +
          button("Change next month’s picks", "change", "linkbtn") +
          (overlap ? "<p>One of these writers is marked as a direct subscription. Change your next picks before renewing.</p>" : "") +
          (state.failed
            ? "<p><strong>Test renewal failed.</strong> The writer ledger has no new entry. Retry with the same lineup.</p>"
            : "") +
          button(
            state.failed ? "Retry simulated renewal" : "Simulate renewal · $15",
            "renew",
            "primary",
            'data-period="' + upcoming + '"' + (overlap ? ' disabled' : ''),
          ) +
          '<div class="controls">' +
          button(
            "Try failed renewal",
            "fail",
            "linkbtn",
            'data-period="' + upcoming + '"' + (overlap ? ' disabled' : ''),
          ) +
          button("Pause renewal", "pause", "linkbtn") +
          "</div>") +
    '<p><a href="#payments">View writer payments</a></p></aside></div>'
  );
}
function modelPanel() {
  return `<section class="model" aria-labelledby="model-title"><h3 id="model-title">Can the Desk cover its costs?</h3>
    <p>Try a monthly scenario with three $4 writer shares. This illustration uses 10% for the platform, 2.9% plus 30¢ for a US card, 0.7% for recurring billing, and $30 per hour for Desk work. Actual bundle terms are pending.</p>
    <div class="model-inputs">
      <label>Monthly price (USD)<select id="model-price"><option value="1500">$15</option><option value="1800">$18</option><option value="2000">$20</option></select></label>
      <label>Paying readers<input id="model-readers" type="number" min="0" max="100000" value="50"></label>
      <label>Desk hours per month<input id="model-hours" type="number" min="0" max="10000" step="0.25" value="4"></label>
    </div><div id="model-result" aria-live="polite"></div>
    <p class="fine">Illustrative amounts before acquisition, taxes, refunds and other overhead. <a href="https://support.substack.com/hc/en-us/articles/360037607131-How-much-does-Substack-cost">Published fee assumptions</a></p></section>`;
}
function updateModel() {
  const result = document.getElementById("model-result");
  if (!result) return;
  const controls = ["model-price", "model-readers", "model-hours"].map(id => document.getElementById(id));
  if (controls.some(el => el.value.trim() === "" || !el.validity.valid)) {
    result.textContent = "Enter a valid price, reader count and number of hours.";
    return;
  }
  const model = pilotEconomics(...controls.map(el => Number(el.value)));
  if (!model) return;
  result.innerHTML = [["Reader payments", model.gross], ["Writer payouts", model.writerTotal],
    ["Desk after fees", model.contribution], ["Desk after labor", model.afterLabor]].map(([label, amount]) =>
    `<div class="pair"><span>${label}</span><strong>${cash(amount)}</strong></div>`).join("");
}
function payments() {
  const amounts = new Map(writers.map((w) => [w.id, 0]));
  let net = 0,
    fees = 0,
    collected = 0;
  for (const r of state.receipts) {
    const a = invoiceSplit(r);
    net += a.deskNet;
    fees += a.fees;
    collected += a.collected;
    for (const w of a.writers) amounts.set(w.id, amounts.get(w.id) + w.cents);
  }
  const rows = writers
    .map(
      (w) =>
        '<div class="pair"><span>' +
        w.name +
        "</span><strong>" +
        cash(amounts.get(w.id)) +
        "</strong></div>",
    )
    .join("");
  return (
    '<div class="spread"><section>' +
    heading(
      "Writer payments",
      "Each successful $15 month allocates $4 to each of the three writers the reader chose. Reading more pieces does not change the split.",
    ) +
    '<div class="writerlines">' +
    rows +
    '</div><p class="fine">Cumulative simulated amounts due for this reader. Transfers are manual in the proposed pilot.</p>' +
    '<section class="history"><h3>Monthly receipts</h3>' +
    (state.receipts.length
      ? state.receipts
          .map(
            (r) =>
              '<article><span class="cap">Month ' +
              r.period +
              " · " +
              r.status +
              "</span><p>" +
              names(r.picks) +
              "</p><p>" +
              cash(r.status === "paid" ? WRITER_SHARE : 0) +
              " per writer · " +
              cash(invoiceSplit(r).deskNet) +
              " to the desk after assumed fees.</p>" +
              (r.status === "paid"
                ? button(
                    "Simulate full refund",
                    "refund",
                    "linkbtn",
                    'data-period="' + r.period + '"',
                  )
                : "") +
              "</article>",
          )
          .join("")
      : '<p>Build a bundle and simulate its first payment to generate the first statement.</p><a href="#reader">Open bundle builder</a>') +
    "</section>" + modelPanel() + "</section>" +
    '<aside class="sheet"><span class="cap">Pilot ledger · USD</span><h2>Reconciliation</h2>' +
    '<div class="pair"><span>Collected after refunds</span><strong>' +
    cash(collected) +
    '</strong></div><div class="pair"><span>Writers due</span><strong>' +
    cash([...amounts.values()].reduce((a, b) => a + b, 0)) +
    "</strong></div>" +
    '<div class="pair"><span>Assumed fees</span><strong>' +
    cash(fees) +
    '</strong></div><div class="pair"><span>Desk after fees</span><strong>' +
    cash(net) +
    "</strong></div>" +
    '<p class="fine">New preview receipts assume ' +
    cash(DEMO_FEE) +
    " in platform and payment fees per successful charge, retained in this refund example. Older receipts keep their original fee assumption. Use actual fees at settlement. Tax is outside the $15 split.</p>" +
    (state.receipts.length
      ? button("Download payment CSV", "csv", "primary")
      : "") +
    "</aside></div>"
  );
}
function notes() {
  return (
    '<div class="notes">' +
    heading(
      "Run the pilot",
      "Start with five observed reader sessions. A paid three-month cohort of up to 50 readers depends on written publisher terms and a working, permitted checkout.",
    ) +
    "<section><h3>Reader test</h3><ol><li>Choose three writers without help. Ask what the $15 buys and who gets paid.</li><li>Read two pieces. Swap one writer for next month, then find out when the change takes effect.</li><li>Check both months in Writer payments. Ask if the reader would actually buy this bundle.</li></ol>" +
    '<label for="reason">At $15 a month, what would you actually do, and why?</label><textarea id="reason" rows="3" maxlength="500" aria-describedby="reason-help"></textarea><p class="fine" id="reason-help">Optional. Included in the local session export. Leave out contact details.</p><p>Would you buy the lineup you chose at that price?</p><div class="controls">' +
    [
      ["yes", "Yes"],
      ["no", "No"],
      ["unsure", "Unsure"],
    ]
      .map(([v, l]) =>
        button(
          l,
          "intent",
          "pick",
          'aria-pressed="' + (state.intent === v) + '" data-value="' + v + '"',
        ),
      )
      .join("") +
    "</div></section>" +
    "<section><h3>Session record</h3><p>" +
    state.sampleIds.length +
    " writer samples opened · " +
    state.reads.length +
    " distinct issue pieces opened · " +
    state.receipts.length +
    " simulated months.</p>" +
    '<p class="fine">Export the anonymous record after the interview. <a href="?practice=1">Open a fresh practice run</a> to try the flow without changing saved choices. Practice runs clear on reload.</p><div class="controls">' +
    button("Download session record", "session") +
    button("Start a new session", "reset", "linkbtn") +
    "</div></section>" +
    '<section><h3>Writer FAQ</h3>' +
    '<details><summary>What would I publish for the Desk?</summary><p>Keep your normal schedule. The Desk selects a piece you already published or an archive favorite, writes its own short introduction, credits you, and links to your original. A quiet week can stay quiet.</p></details>' +
    '<details><summary>What would I have to do?</summary><p>Once, confirm your publication, the existing tier and benefits, permissions, and proposed payment terms. The Desk handles selection, the Friday email, reader support, and reconciliation. No weekly submissions, approvals, promotions, or subscriber spreadsheet.</p></details>' +
    '<details><summary>How would the money work?</summary><p>The proposed single-bill pilot is $15 for three publications, with $4 per selected publication per settled reader-month. The remaining $3 covers the Desk and fees. The prototype simulates payments. A purchase through a writer’s own checkout uses that publication’s price, benefits and payout terms.</p></details>' +
    '<details><summary>What about Substack and existing subscribers?</summary><p>Discovery links can go to your original posts and native checkout. Selling cross-publication paid access through one bill requires a permitted arrangement and tested access. Direct subscribers keep their existing plans. We only enroll eligible, consenting readers.</p></details>' +
    '<details><summary>Can I exclude a post or leave?</summary><p>Yes. Set standing exclusions up front or ask the Desk to remove a selection. The Desk links to your publication; paywalled text, data files and guest work stay at the source. On withdrawal, the Desk stops new sales and arranges remaining access, substitutions or refunds for affected readers.</p></details></section></div>'
  );
}
function render() {
  const view = currentView();
  for (const a of document.querySelectorAll("[data-view]")) {
    if (a.dataset.view === view) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  const offer = document.getElementById("offer");
  offer.classList.toggle("compact-mast", Boolean(last()) || view !== "reader" || stage === "review");
  panel.innerHTML =
    view === "sample"
      ? sampleIssue()
      : view === "payments"
      ? payments()
      : view === "pilot"
        ? notes()
        : editing
          ? builder()
          : last()
            ? member()
            : stage === "review"
              ? confirmation()
              : builder();
  updateModel();
  const reason = document.getElementById("reason");
  if (reason) reason.value = state.reason;
  if (privateStorage)
    status(
      "Browser storage is unavailable. Export the session before closing this page.",
    );
}
function download(name, contents, type) {
  const href = URL.createObjectURL(new Blob([contents], { type }));
  const link = document.createElement("a");
  link.href = href;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
function csv() {
  const header = [
    "demo_period",
    "status",
    "writer_id",
    "writer_name",
    "writer_due_usd",
    "collected_usd",
    "fees_usd",
    "desk_net_usd",
  ];
  // Invoice totals appear once so all numeric columns can be summed.
  const rows = state.receipts.flatMap((r) => {
    const a = invoiceSplit(r);
    return a.writers.map((w, i) => [
      r.period,
      r.status,
      w.id,
      writerById.get(w.id).name,
      (w.cents / 100).toFixed(2),
      ...["collected", "fees", "deskNet"].map((k) =>
        i === 0 ? (a[k] / 100).toFixed(2) : "",
      ),
    ]);
  });
  download(
    "film-desk-simulated-payments.csv",
    [header, ...rows].map((r) => r.join(",")).join("\r\n"),
    "text/csv",
  );
}
panel.addEventListener(
  "toggle",
  (e) => {
    const d = e.target;
    if (!d.open) return;
    const sample = d.dataset.sample,
      id = d.dataset.read,
      r = last();
    if (sample && !state.sampleIds.includes(sample))
      state.sampleIds.push(sample);
    if (
      id &&
      r?.status === "paid" &&
      !state.reads.some((x) => x.period === r.period && x.id === id)
    )
      state.reads.push({ period: r.period, id });
    persist();
  },
  true,
);
panel.addEventListener("click", (e) => {
  const target = e.target.closest("[data-action]");
  if (!target) return;
  const action = target.dataset.action,
    id = target.dataset.id,
    period = Number(target.dataset.period);
  let message = "",
    focus;
  if (action === "jump") {
    e.preventDefault();
    document.getElementById("lineup").focus();
    return;
  }
  if (action === "pick") {
    if (state.direct.includes(id)) return;
    if (state.draft.includes(id))
      state.draft = state.draft.filter((x) => x !== id);
    else if (state.draft.length < SLOTS) state.draft.push(id);
    else {
      status("Your three slots are full. Remove one writer to add another.");
      return;
    }
    message = state.draft.length + " of 3 selected.";
    focus = "pick-" + id;
  }
  if (action === "shared" && sharedLineup) {
    state.draft = sharedLineup.filter(pick => !state.direct.includes(pick));
    message = "Shared lineup loaded. Your choices are editable.";
    focus = "lineup";
  }
  if (action === "share" && validLineup(state.draft)) {
    const link = new URL(location.pathname, location.origin);
    link.searchParams.set("picks", state.draft.join(","));
    const copyFallback = () => {
      const box = document.createElement("input");
      box.type = "url";
      box.readOnly = true;
      box.value = link.href;
      box.setAttribute("aria-label", "Lineup link to copy");
      target.after(box);
      box.focus();
      box.select();
      status("Copy the selected lineup link.");
    };
    if (navigator.clipboard?.writeText)
      navigator.clipboard
        .writeText(link.href)
        .then(
          () =>
            status(
              "Lineup link copied. Only the three writer choices are shared.",
            ),
          copyFallback,
        );
    else copyFallback();
    return;
  }
  if (action === "project") {
    const project = projects.find(p => p.id === id);
    if (!project) return;
    state.draft = project.picks.filter(pick => !state.direct.includes(pick));
    message = project.label + " selected. " + state.draft.length + " of 3 writers. You can change any pick.";
    focus = "project-" + id;
  }
  if (action === "review" && validLineup(state.draft) && !state.draft.some(id => state.direct.includes(id))) {
    if (last()) {
      state.next = [...state.draft];
      editing = false;
      message =
        "Saved for month " +
        (last().period + 1) +
        ". The current statement is unchanged.";
    } else {
      stage = "review";
      focus = "view-heading";
    }
  }
  if (action === "edit-first") {
    stage = "choose";
    focus = "view-heading";
  }
  if (action === "start" && !last() && validLineup(state.draft) && !state.draft.some(id => state.direct.includes(id))) {
    state.next = [...state.draft];
    settlePeriod(state, period, true);
    message = "Your sample Friday issue is ready. No charge was made.";
    focus = "reading-title";
  }
  if (action === "change") {
    state.draft = state.next.filter(id => !state.direct.includes(id));
    editing = true;
    focus = "view-heading";
  }
  if (action === "discard") {
    state.draft = state.next.filter(id => !state.direct.includes(id));
    editing = false;
  }
  if (action === "renew" || action === "fail") {
    if (state.next.some(id => state.direct.includes(id))) return;
    const ok = settlePeriod(state, period, action === "renew");
    message = ok
      ? "Month " + period + " is recorded."
      : "Test renewal failed. No new money was allocated.";
  }
  if (action === "pause") {
    state.paused = true;
    message = "Renewal paused.";
  }
  if (action === "resume") {
    state.paused = false;
    message = "Renewal resumed.";
  }
  if (action === "refund") {
    const r = state.receipts.find((x) => x.period === period);
    if (r?.status === "paid") {
      r.status = "refunded";
      message = "Month " + period + " reversed in the test ledger.";
    }
  }
  if (action === "intent") {
    state.intent = target.dataset.value;
    message = "Purchase decision saved on this device.";
  }
  if (action === "csv") {
    csv();
    return;
  }
  if (action === "session") {
    download(
      "film-desk-reader-session.json",
      JSON.stringify({ version: 1, simulation: true, ...state }, null, 2),
      "application/json",
    );
    return;
  }
  if (action === "reset") {
    if (
      !confirm(
        "Clear this local pilot session? Download it first if you want to keep it.",
      )
    )
      return;
    state = freshSession();
    stage = "choose";
    editing = false;
    persist();
    location.hash = "reader";
    message = "New reader session started.";
  }
  rerender(message, focus);
});
panel.addEventListener("input", (event) => {
  if (event.target.closest(".model-inputs")) { updateModel(); return; }
  if (event.target.id !== "reason") return;
  state.reason = event.target.value.slice(0, 500);
  persist();
});
panel.addEventListener("change", (event) => {
  const input = event.target;
  if (!input.matches("[data-direct]")) return;
  const id = input.dataset.id;
  // Direct subscriptions are an enrollment check. A renewal changes only when saved.
  state.direct = input.checked ? [...new Set([...state.direct, id])] : state.direct.filter(x => x !== id);
  if (input.checked) state.draft = state.draft.filter(x => x !== id);
  persist();
  render();
  document.getElementById("direct-check").open = true;
  document.getElementById("direct-" + id).focus();
  status("Direct subscriptions updated. " + state.draft.length + " of 3 selected.");
});
function navigate() {
  status("");
  render();
  document.getElementById("view-heading")?.focus();
}
document.getElementById("build-link").addEventListener("click", (event) => {
  if (location.hash === "#build") {
    event.preventDefault();
    document.getElementById("view-heading")?.focus();
  }
});
window.addEventListener("hashchange", navigate);
render();
