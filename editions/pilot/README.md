# Independent Film Desk bundle pilot

## The offer to test

A reader buys one month of paid access to three participating film publications for $15 before applicable tax. A curator recommends one piece from each in a Friday reading list. The reader can start with a financing, festival, or release lineup, build their own three, or copy a lineup from another reader. Picks may change at the next paid renewal. Each selected writer earns $4 per settled month; the desk receives $3 before fees. These are pilot terms to agree with writers.

The private rehearsal has six fictional bylines, six original sample pieces, one reusable Friday issue, and three simulated billing cycles. Its local state and two downloads are for observed reader sessions. The payout CSV is labeled as simulated. Use the separate operator statement below for actual reconciled invoices.

## What already exists

| Part | Existing implementation | How to use it |
| --- | --- | --- |
| Independent Film Desk | The Editions Worker seeds a public edition, three sourced briefs and a Sundance link feed in src/example.js. The public reader and RSS preserve publisher attribution. | Use the desk as the front door. Link each Friday recommendation to the original publisher. |
| Curator editing | Editions has source import, a publishing studio, article approval and sponsor placement. The separate open PR #4 adds mobile capture, a private newsletter inbox and member-only briefs. | The bundle patch works against main and does not depend on PR #4. Use a curator-controlled edition or publisher-approved email for editorial production; the seeded desk is reserved to an editorial identity. |
| Membership | src/commerce.js verifies the buyer, an edition-specific Stripe Payment Link and an active subscription. Existing database rows associate one email with one edition. | Reuse only for the desk’s own membership. Publisher access requires a separate grant with each selected writer. |
| New pilot | The bundle route serves a small browser app. scripts/bundle-settlement.mjs shares its invoice-split logic. | Try reshuffling the writers, failing a renewal and refunding a month. Then run the synthetic month through the operator script. |

Code in this PR adds a bundle link to the Independent Film Desk reader. The live reader and the private preview are deployed separately. The older Next.js entertainment site and its Supabase database are independent of Editions.

## Run five observed reader sessions

Recruit two readers who already pay for film writing, two who follow several film writers for free, and one who recently cancelled. A 15-minute call and screen share is enough to use the owner-private preview. An unmoderated test would need preview access for each invited tester.

1. Before sharing the screen, ask what they paid for film writing last month, which newsletters they read, and which they let lapse. Record only what they volunteer.
2. Ask them to pick three writers for the next festival month and explain what the $15 buys. Give no walkthrough. Note whether they chose, copied, or changed the editor’s selection and what made the third writer worth a slot.
3. Have them read two pieces, switch one writer, and say who should earn the next payment. Open Writer payments to compare.
4. Ask “If these were the three writers you named, would you pay $15 today? What would this replace?” Record the price objection or missing writer in the observer’s notes. In Pilot notes the reader can record yes, no or unsure. Export the anonymous session before starting another.
5. Proposed gate: at least four of five can assemble and change the lineup unaided and correctly explain access and timing. Treat purchase intent as directional. A paid renewal is the demand test.

## Run the first paid cohort by hand

Start with a single joining window and one shared monthly service period. Cap the cohort at 50 and run three billing cycles. Test the full process with one reader and three publishers before opening the cohort. One operator can handle writer grants and month-end payment approvals at this scale if fulfillment time stays manageable.

- **Agree with six writers.** Obtain written participation for a named paid tier, its included and excluded benefits, $4 per selected settled month, referral credit if any, reasonable removal time, monthly statement and payout date, and handling of refunds or departure. Get standing permission for a title, byline, original URL and a Desk-written introduction. The Desk chooses from public metadata and the publisher’s existing archive. Writers have no weekly nomination, approval or promotional obligation. A quiet week can use a clearly dated archive piece or fewer links. Keep the original paywall, guest rights, and paid downloads at the publisher. Keep curator compensation within the desk’s share. Start with open-platform publishers who can grant expiring access. Substack discovery links can lead to a writer’s native checkout; selling full Substack subscription access in the single bill requires a permitted billing arrangement. [Ghost grants](https://ghost.org/help/complimentary-plans/) · [Substack publisher agreement](https://substack.com/pa)
- **Capture the order.** Replace the fictional catalog with participating titles and accepted tiers. Obtain the reader’s email, their three choices, permission to pass that email to those publishers for access, and their direct-subscription status for each. Record their choices in a private operator roster before issuing the single $15 recurring checkout. If they already pay a selected publisher directly, offer a different pick or begin at direct-plan expiry. Never cancel their direct plan. Confirm what they can read, when renewal occurs and how to change picks or cancel. Explicitly end the three-cycle test or get consent to continue.
- **Verify and fulfill.** Match the checkout to the roster. Verify the correct product, currency, paid invoice, service dates and pre-tax $15 subtotal in the merchant dashboard. Freeze those three IDs against that invoice. For each grant record publisher, subscriber, source=bundle, start/end, and a confirmation that the reader can open a premium piece. Retry the same grant when it fails. If access cannot be delivered, offer a reader-approved substitute or refund and record the original failure.
- **Each Friday.** The Desk editor independently selects an eligible original or archive link under standing permission and writes the note. If the publisher would need to send picks, take calls, manage seats or approve issues every week, pause their paid listing until the operator or an authorized integration can handle it. Group the recipients by their paid lineup (at most 20 combinations for six writers). Send each reader only the three links they chose. Ask which pieces they read using a consented check-in. The browser rehearsal counts sample opens, which are only a proxy for reading.
- **Renew or cancel.** Record changes with a timestamp and proposed effective period. A paid renewal creates a new immutable lineup snapshot. Stop grants at their paid-through date when a renewal fails, the reader cancels, or a writer leaves the selection. Remove only the bundle-granted entitlement. If payment recovers, verify the invoice first. A failed attempt alone earns no writer share.
- **Close the month.** Match the snapshots to verified processor records, exclude tax, use actual fees, and reconcile refunds or disputes. Run the statement. Send each writer only their own totals and adjustments, then make one approved transfer per writer for the outstanding positive balance. Log the provider reference immediately. Use one operator for the transfer run and check transfer history before retrying any uncertain transfer. Negative balances need an agreed recovery or carryforward. There is no automatic bank transfer.

## Produce the operator statement

From editions, run:

```sh
node scripts/bundle-settlement.mjs pilot/example-month.json
```

For a real close, use a private copy of the JSON format outside source control. Enter the service month, USD currency, roster writer IDs, latest invoice snapshot for every subscription in the batch, frozen picks, actual pre-tax collections and refunds, actual net processing fees, and completed transfers for that same period. Amounts are integer cents. The browser’s anonymous export cannot establish a paid invoice.

The output shows earned, transferred and remaining amounts per writer, invoice-level detail, collection, fees and desk contribution. Identical invoice or transfer copies count once. Conflicting records, partial payments or refunds, unresolved disputes and wrong currencies require operator review before paying. Reopen the original service month for a late adjustment and include all completed transfers for that month.

## Decide whether to continue

For 50 fully paid months at $15, gross receipts are $750 and writer earnings total $600. At an assumed 13.6% plus $0.30 per charge, the desk has $33 before labor or other overhead. Actual bundle fees require an approved arrangement. Older preview receipts and the settlement fixture retain their recorded fees. A writer selected by ten readers earns $40. These economics favor licensing writing the writer already produces.

Proposed decision criteria for this small cohort: at least 35 of 50 renew for month two, at least half of responding readers report reading two or more writers in a typical week, at least four of six writers want another cycle, and net writer revenue remains positive after displaced direct subscriptions. Track each metric with its denominator and count nonresponses separately. Compare the subgroup who swapped a writer with the subgroup who kept the same three; the result is descriptive at this size. Record acquisition source, fulfilled access, time spent per reader, renewals, refunds and cancellations. Before expanding, cost that staff time against the actual desk contribution.

## Draft writer invitation

I’m testing an idea with the Independent Film Desk. A reader picks three film publications, gets paid access to each, and receives one Friday email pointing to the existing pieces our Desk editor selects. We’re looking at $15 a month, with $4 going to each writer that reader picks. At ten readers choosing your publication, that would be $40 for the month.

Would you be open to talking through whether this would bring you readers you aren’t already reaching? I’d like to hear which tier you’d include, how you’d want existing subscribers handled, and what would make a three-month test worthwhile for you. You would keep your publishing schedule. We would handle discovery, the Friday email, reader support, and payment statements. The single-bill pilot is conditional on a supported billing route. We’d agree on those details before listing your publication.
