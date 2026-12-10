# SEIskolar Interactive Prototype (React + Vite + shadcn/ui)

Interactive React + Vite prototype built with Tailwind CSS v4 and `shadcn/ui` (Radix UI primitives, `shadcn-admin` collapsible sidebar shell, `⌘K` command menu, and Light/Dark mode) from the 29 screens on the `04 High-fidelity` page of `SEIskolar – current design (Asph)` and the HTML specifications in `../04-high-fidelity/`, plus a public landing page (`#/home`).

This directory is self-contained so the design chain (`01-srs/` through `06-software-design-document/`) and `tools/figma/` stay untouched.

## Supabase backend setup

The prototype runs on a real **Supabase** backend (Authentication, Postgres with Row-Level Security, and private Storage for document uploads). Migrations live in `prototype/supabase/migrations/`:

1. `001_initial_schema_and_rls.sql`: 15 relational tables (`regions`, `schools`, `profiles`, `requirement_names`, `terms`, `scholars`, `filings`, `release_batches`, `remittances`, `benefits`, `benefit_rules`, `scholar_benefit_overrides`, `proposals`, `transfers`, `audit_logs`), non-recursive `SECURITY DEFINER` role helpers, an immutability trigger on `audit_logs`, per-role RLS policies, private `submissions` Storage bucket policies, and the `public.provision_user_account(...)` RPC.
2. `002_seed_baseline_data_and_accounts.sql`: baseline regions, schools, terms (current + historical `2nd Semester, AY 2025–2026`), filings, batches, remittances, benefits, audit records, and 12 real Supabase Auth accounts (`@example.test`, password `Seiskolar2026!`).

Create `prototype/.env.local` (gitignored) with your project URL and publishable key:

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
```

Without `.env.local`, the prototype falls back gracefully to in-browser state.

### Seeded Supabase Auth accounts (password: `Seiskolar2026!`)

- **Scholar:** `bea.santiago@example.test` (CIT-U)
- **School Coordinator:** `ruel.mendoza@example.test` (CIT-U) — plus `dina.flores@example.test`, `ramil.ortega@example.test`, `gina.sison@example.test`
- **DOST Regional Office:** `ana.villareal@example.test` (DOST-VII) — plus `leo.bautista@example.test`, `grace.lim@example.test`
- **DOST Central Office:** `paolo.reyes@example.test` — plus `mia.cortez@example.test`
- **System Administrator:** `lara.domingo@example.test`
- **Unassigned (No access flow):** `unassigned@example.test`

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

- **Shell & `⌘K` Command Menu:** On a desktop the sidebar is a slim rail of icons that opens over the page while the pointer is on it (or keyboard focus is inside it), with the Workspace/Role Switcher at its top; on phones and tablets it is a slide-over menu. Includes a live Supabase connection indicator with a `"Sync latest data"` button, a global `⌘K` (`Ctrl+K`) screen & role search palette, a Light/Dark mode toggle, and `sonner` toast notifications with optimistic updates and automatic rollback on database errors. Switching between light and dark spreads the new theme over the page in a circle from the button pressed (a cross-fade with reduced motion; an instant switch in browsers without View Transitions).
- **Portal look (8 December 2026):** The signed-in screens follow the layout of the free Vision UI Dashboard (Creative Tim, in the Figma Community): a floating sidebar panel whose links each have an icon in a small rounded square (filled blue for the page you are on), statistic cards with the figure, a comparison line and an icon square, and a blue feature card leading the Scholar dashboard. They are the same for every school and in both themes: the team asked for the school's colours to stop painting the buttons, the sidebar and dark mode. Each theme sets six colours in `src/index.css` (text, secondary text, page, card, hairline and one blue), and every other colour is derived from them; light mode uses the homepage's pale blue page and DOST blue, and dark mode uses the homepage's deep navy. The type is the homepage's: Raleway Bold for page, card and dialog titles, Montserrat for figures and Hanken Grotesk for everything else. Buttons and fields have 10px corners and cards 16px. A table or list inside a card shows each row as a pale rounded tile (the `card-flush` class), after the scholar's "Your benefits" card. Pages change with a short transition, cards come in one after another and figures count up; with reduced motion they appear at once. Earlier tries on the same day, after the Spark admin dashboard and two dashboard reels, were set aside; parts of an [unslop](https://github.com/heydamir/unslop) pass (unslop by @heydamir, CC BY 4.0) stay: sentence-case labels, shorter copy, quiet count badges and one line of context above each title.
- **Public Landing Page & Sign in:** Opens on the `#/home` landing page (light/dark toggle) with direct links to `#/sign-in`. On 10 December 2026 the landing page was streamlined to align with Philippine and international government portal standards (DICT GWTS, ARTA Citizen's Charter, Data Privacy Act RA 10173, GOV.UK Start Page, USWDS, and OWASP/NIST public-portal disclosure guidelines): internal staff/admin role breakdowns ("Who uses SEIskolar" and the DOST console card), the footer quick role switcher, past operational history ("Replacing the shared folders"), live database counts ("Offices and schools"), and SRS-style out-of-scope framing were removed from the public homepage. The landing page now stays strictly scholar-facing: an official `Republic of the Philippines · DOST-SEI` hero with a Sign in CTA; **Before you sign in** (account issuance, documents to prepare, and a redirect to `science-scholarships.ph` for new applicants); **How it works** (three plain-language filing-to-benefits steps); **Document status** (the five filing statuses `not_started`, `submitted`, `under_review`, `verified`, `returned`, the eight `FR-CHK-004` return reasons behind a progressive disclosure, and late-filing reassurance); and **Help and guidelines** (Regional Office support, bank disbursement note, Return Service Obligation note, and a Data Privacy Act RA 10173 summary). On the sign-in page all five roles sign in with real Supabase Auth credentials on one unified card (no school branding before sign-in), with `"Demo accounts"` (one-click real sign-in shortcuts and `"Preview error"`) collapsed by default in a quiet footer disclosure, plus `no-access` / `signed-out` flows.
- **Cross-Role Live State (Supabase Auth + Postgres + Storage):**
  - **Scholar:** Switch between current and prior academic terms on Home, view dynamic term countdown/alerts, inspect/resubmit filings with real file uploads to Supabase Storage (`submissions` bucket) and signed-URL viewing, live 4-decimal weighted average & §VII.A threshold calculation, live stipend/tuition steppers, and manage own contact details & password on the **Account** screen (`scholar-account`).
  - **School Coordinator:** Add academic terms, browse and filter the school-scoped **Scholar roster** (`coordinator-scholars`, search by name/number/programme and filter by All / Outstanding / Returned / Cleared), customize requirement names/instructions, match/dispute (with `AlertDialog` guardrail)/credit tuition remittances, and live-customize School Portal primary/secondary colors and grading scale. Since 8 December 2026 the school's colours show only in its crest at the top of the sidebar: the portal screens look the same for every school (see **Portal look**).
  - **DOST Regional Office:** Configure term checklists/deadlines, search/filter queue with `"Claimed by me"` filter and overdue SLA urgency badges, claim/verify/return filings (all 8 `FR-CHK-004` reasons) with signed-URL document viewer, inspect immutable `Before`/`After` audit history diffs, manage release batches, record/correct remittances with scholar picker dialog, submit benefit proposals, create schools and real Supabase Auth accounts for scholars/coordinators, and record transfers.
  - **DOST Central Office:** Start on the national **Overview** (`central-home`) with nationwide scholar/clearance/queue/batch KPIs and regional breakdown table, review/approve/return/release batches, edit benefits/rules/scholar overrides, decide regional proposals, update school §VII.A thresholds, and inspect the read-only **Audit log** (`admin-audit-log`).
  - **System Administrator:** Provision real DOST staff accounts with email/password, deactivate or reactivate accounts (`ConfirmAction`), reassign regional staff offices, add and edit regions, and inspect/filter/export the immutable global **Audit log** (`admin-audit-log`).
