# SEIskolar Interactive Prototype (React + Vite + shadcn/ui)

Interactive React + Vite prototype built with Tailwind CSS v4 and `shadcn/ui` (Radix UI primitives, `shadcn-admin` collapsible sidebar shell, `⌘K` command menu, and Light/Dark mode) from the 29 screens on the `04 High-fidelity` page of `SEIskolar – current design (Asph)` and the HTML specifications in `../04-high-fidelity/`, plus a public landing page (`#/home`).

This directory is self-contained so the design chain (`01-srs/` through `06-software-design-document/`) and `tools/figma/` stay untouched.

## Run locally

```bash
cd prototype
npm install
npm run dev
```

## Build

```bash
cd prototype
npm run build
```

## What is interactive

- **Shell & `⌘K` Command Menu:** Collapsible sidebar with top-left Workspace/Role Switcher, global `⌘K` (`Ctrl+K`) screen & role search palette, Light/Dark mode toggle, and `sonner` toast notifications. Dark mode keeps each portal's colour (the school's on the School portal, Ledger Navy on the DOST console) instead of turning it grey. Switching between light and dark spreads the new theme over the page in a circle from the button pressed (a cross-fade with reduced motion; an instant switch in browsers without View Transitions).
- **Public Landing Page & Sign in:** Opens on the `#/home` landing page (workflow overview, regions and schools, light/dark toggle) with direct links to `#/sign-in`, where you can switch between the School Portal and DOST Console, test `"Wrong email or password."` alert validation, test `no-access` and `nothing-found` guards, or use 1-click demo logins. Signing out lands on a `signed-out` screen that confirms it and offers to sign in again. The sign-in, signed-out and account-not-ready screens are styled after DOST-SEI's [science-scholarships.ph](https://science-scholarships.ph/) (pill header with a link back to the homepage, angled portal tabs, condensed uppercase headings in Barlow Condensed) in the project's own colours, so they differ from the blue homepage, from `04-high-fidelity/sign-in.html` and from `no-access.html`. On a desktop the sign-in card has a colour panel that slides across it to switch portal, while the page fades from one portal's colour to the other's; on phones an angled colour fill slides between the two portal tabs. Headings rise into place word by word and their lines fade in after them. With reduced motion turned on, nothing slides or rises: the colours and words only fade.
- **Cross-Role Live State (`localStorage`):**
  - **Scholar:** View dynamic term countdown/alerts, inspect/resubmit filings with drag-and-drop upload, live 4-decimal weighted average & §VII.A threshold calculation, expandable document scan modal, and live stipend/tuition steppers.
  - **School Coordinator:** Add academic terms, customize requirement names/instructions, match/dispute (with `AlertDialog` guardrail)/credit tuition remittances, and live-customize School Portal primary/secondary colors and grading scale.
  - **DOST Regional Office:** Configure term checklists/deadlines, search/filter queue, claim/verify/return filings (all 8 `FR-CHK-004` reasons), inspect immutable `Before`/`After` audit history diffs, manage release batches, record/correct remittances with scholar picker dialog, submit benefit proposals, create schools/accounts, and record transfers.
  - **DOST Central Office:** Review/approve/return/release batches, edit benefits/rules/scholar overrides, decide regional proposals, and update school §VII.A thresholds.
  - **System Administrator:** Create DOST staff accounts and add regions.
