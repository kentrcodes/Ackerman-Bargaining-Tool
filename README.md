# THE NEGOTIATOR — Interactive Ackerman Bargaining Tool

A self-contained, client-side negotiation planner built on the **Ackerman bargaining model**
from *Never Split the Difference* by Chris Voss with Tahl Raz. Enter a target number, pick
your side, and get a complete battle plan: your opening anchor, a concession ladder with
halving increments, a psychologically weighted non-round final figure, and the exact scripts
to use at every step — coached by a calm, tactical negotiator persona (toggleable to a plain
professional mode).

Everything runs in the browser. No backend, no login, no tracking. Saved plans live in
`localStorage` on your device.

## Run it

One command:

```sh
python3 -m http.server 8080
```

Then open <http://localhost:8080>. (Or simply double-click `index.html` — the app is fully
offline-capable with zero dependencies.)

## What's inside

- **The Ackerman engine** — Buyer/Payer mode (the book's original: 65% → 85% → 95% → ~100%
  of target) and Seller/Asker mode (an adapted mirror: 135% → 115% → 105% → ~100%).
  Increments halve at each step and are visualized as shrinking bars.
- **The "weird number" rule** — the final figure is auto-generated to be precise and
  non-round (never trailing zeros), editable, with a "Make it weirder" reshuffle.
- **Guided 6-step walkthrough** — set the target, empathy + anchor, hold for their counter,
  concede in shrinking steps, land the weird number, add the non-cash throw-in. Each step
  surfaces the right number and the right scripts, ending in a full plan summary.
- **Script library** — one-tap-copy bank of the method's toolkit: accusation audits, labels,
  mirrors, calibrated How/What questions, ways to say "no" without saying no, "that's right"
  prompts, reciprocity cues, and the late-night FM DJ voice reminder.
- **Coach ↔ Plain toggle** — the calm-negotiator persona, or stripped professional copy for
  real, high-stakes use.
- **Presets** — cut my rent, negotiate my salary, buy a used car, set my freelance rate,
  free-form — each with scenario-aware throw-in suggestions.
- **Advanced settings** — anchor-aggressiveness slider (live ladder recompute), currency
  selector ($ € £ ¥ or custom) with proper formatting.
- **Save / export / share** — name and reload plans ("My Cases"), copy the plan as text,
  or copy a share link that encodes the plan in the URL.

## Worked examples (sanity checks)

- **Buyer, target $10,000** → $6,500 / $8,500 / $9,500 / final ≈ $9,911
  (increments +$2,000 → +$1,000 → +$500).
- **Seller, target $120,000** → $162,000 / $138,000 / $126,000 / final ≈ $121,743
  (steps −$24,000 → −$12,000 → −$6,000).

## Attribution

All negotiation method and math comes from the Ackerman model and techniques described in
*Never Split the Difference* (Chris Voss with Tahl Raz). The in-app coaching voice is an
original persona that teaches the method — no quotes are attributed to Chris Voss himself.
Seller/Asker mode is explicitly labeled as an adaptation of the book's buyer-side system.
