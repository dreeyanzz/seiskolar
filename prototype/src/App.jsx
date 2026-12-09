import React, { Suspense, lazy, useEffect, useRef } from 'react'
import { StoreProvider, useStore } from './context/StoreContext.jsx'
import { ALL_SCREENS } from './data/initialState.js'
import { AppShell } from './components/AppShell.tsx'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import dostLogo from './assets/dost-logo.png'
import {
  HomepageScreen,
  SignInScreen,
  SignedOutScreen,
  NoAccessScreen,
  NothingFoundScreen,
} from './screens/PublicScreens.tsx'

// Each role's screens are a separate file in the build, downloaded only when someone opens
// one of them. A scholar's phone never fetches the Regional Office, Central Office,
// coordinator or administrator screens (SRS §2.3: scholars on mobile data).
const LOAD = {
  scholar: () => import('./screens/ScholarScreens.tsx'),
  coordinator: () => import('./screens/CoordinatorScreens.tsx'),
  regionalOps: () => import('./screens/RegionalOpsScreens.tsx'),
  regionalAdmin: () => import('./screens/RegionalAdminScreens.tsx'),
  central: () => import('./screens/CentralScreens.tsx'),
  admin: () => import('./screens/AdminScreens.tsx'),
}

// The files each signed-in role needs, fetched as soon as the role is known so moving
// between that role's screens never waits. Central Office also opens record history,
// which lives with the Regional Office's screens.
const ROLE_FILES = {
  scholar: [LOAD.scholar],
  coordinator: [LOAD.coordinator],
  regional: [LOAD.regionalOps, LOAD.regionalAdmin],
  central: [LOAD.central, LOAD.regionalOps],
  admin: [LOAD.admin],
}

const screen = (load, name) => lazy(() => load().then((m) => ({ default: m[name] })))

const ScholarDashboard = screen(LOAD.scholar, 'ScholarDashboard')
const ScholarRequirement = screen(LOAD.scholar, 'ScholarRequirement')
const ScholarStatus = screen(LOAD.scholar, 'ScholarStatus')
const CoordinatorHome = screen(LOAD.coordinator, 'CoordinatorHome')
const CoordinatorTerms = screen(LOAD.coordinator, 'CoordinatorTerms')
const CoordinatorRequirementNames = screen(
  LOAD.coordinator,
  'CoordinatorRequirementNames',
)
const CoordinatorRemittances = screen(LOAD.coordinator, 'CoordinatorRemittances')
const CoordinatorPortalSettings = screen(LOAD.coordinator, 'CoordinatorPortalSettings')
const RegionalHome = screen(LOAD.regionalOps, 'RegionalHome')
const RegionalTermSetup = screen(LOAD.regionalOps, 'RegionalTermSetup')
const RegionalQueue = screen(LOAD.regionalOps, 'RegionalQueue')
const RegionalReview = screen(LOAD.regionalOps, 'RegionalReview')
const RecordHistory = screen(LOAD.regionalOps, 'RecordHistory')
const RegionalReleaseBatch = screen(LOAD.regionalAdmin, 'RegionalReleaseBatch')
const RegionalRemittance = screen(LOAD.regionalAdmin, 'RegionalRemittance')
const RegionalBenefitProposal = screen(LOAD.regionalAdmin, 'RegionalBenefitProposal')
const RegionalSchools = screen(LOAD.regionalAdmin, 'RegionalSchools')
const RegionalAccounts = screen(LOAD.regionalAdmin, 'RegionalAccounts')
const RegionalTransfer = screen(LOAD.regionalAdmin, 'RegionalTransfer')
const CentralBatches = screen(LOAD.central, 'CentralBatches')
const CentralBatch = screen(LOAD.central, 'CentralBatch')
const CentralBenefits = screen(LOAD.central, 'CentralBenefits')
const CentralProposals = screen(LOAD.central, 'CentralProposals')
const CentralThresholds = screen(LOAD.central, 'CentralThresholds')
const AdminStaffAccounts = screen(LOAD.admin, 'AdminStaffAccounts')
const AdminRegions = screen(LOAD.admin, 'AdminRegions')

// Shown inside the app shell for the moment a role's screens are still downloading.
function ScreenLoading() {
  return (
    <p role="status" className="py-10 text-sm text-muted-foreground">
      Loading this screen…
    </p>
  )
}

const SCREEN_MAP = {
  'scholar-dashboard': { comp: ScholarDashboard, nav: 'scholar-dashboard' },
  'scholar-requirement': {
    comp: ScholarRequirement,
    nav: 'scholar-dashboard',
  },
  'scholar-status': { comp: ScholarStatus, nav: 'scholar-status' },
  'coordinator-home': { comp: CoordinatorHome, nav: 'coordinator-home' },
  'coordinator-terms': { comp: CoordinatorTerms, nav: 'coordinator-terms' },
  'coordinator-requirement-names': {
    comp: CoordinatorRequirementNames,
    nav: 'coordinator-requirement-names',
  },
  'coordinator-remittances': {
    comp: CoordinatorRemittances,
    nav: 'coordinator-remittances',
  },
  'coordinator-portal-settings': {
    comp: CoordinatorPortalSettings,
    nav: 'coordinator-portal-settings',
  },
  'regional-home': { comp: RegionalHome, nav: 'regional-home' },
  'regional-term-setup': {
    comp: RegionalTermSetup,
    nav: 'regional-term-setup',
  },
  'regional-queue': { comp: RegionalQueue, nav: 'regional-queue' },
  'regional-review': { comp: RegionalReview, nav: 'regional-queue' },
  'record-history': { comp: RecordHistory, nav: 'regional-queue' },
  'regional-release-batch': {
    comp: RegionalReleaseBatch,
    nav: 'regional-release-batch',
  },
  'regional-remittance': {
    comp: RegionalRemittance,
    nav: 'regional-remittance',
  },
  'regional-benefit-proposal': {
    comp: RegionalBenefitProposal,
    nav: 'regional-benefit-proposal',
  },
  'regional-schools': { comp: RegionalSchools, nav: 'regional-schools' },
  'regional-accounts': { comp: RegionalAccounts, nav: 'regional-accounts' },
  'regional-transfer': { comp: RegionalTransfer, nav: 'regional-transfer' },
  'central-batches': { comp: CentralBatches, nav: 'central-batches' },
  'central-batch': { comp: CentralBatch, nav: 'central-batches' },
  'central-benefits': { comp: CentralBenefits, nav: 'central-benefits' },
  'central-proposals': { comp: CentralProposals, nav: 'central-proposals' },
  'central-thresholds': { comp: CentralThresholds, nav: 'central-thresholds' },
  'admin-staff-accounts': {
    comp: AdminStaffAccounts,
    nav: 'admin-staff-accounts',
  },
  'admin-regions': { comp: AdminRegions, nav: 'admin-regions' },
}

// The moment after signing in (from #21): a page-coloured cover with the DOST emblem,
// "SEIskolar" and who is signing in fades in over the sign-in page, stays while the
// dashboard replaces it underneath (signInAsRole in StoreContext.jsx waits 640ms, 320ms
// with reduced motion, before it swaps), then fades out onto the dashboard. Its keyframes
// are .pf-login-overlay and .pf-login-brand in index.css. It clears itself when its
// animation ends, or after 1.9s if the animation never reports its end. A screen reader
// hears "Signing in as" and the name, once.
function LoginTransition({ splash, onDone }) {
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  useEffect(() => {
    const timer = window.setTimeout(() => onDoneRef.current(), 1900)
    return () => window.clearTimeout(timer)
  }, [splash.id])

  return (
    <div
      key={splash.id}
      role="status"
      aria-live="polite"
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) onDoneRef.current()
      }}
      className="pf-login-overlay pointer-events-auto fixed inset-0 z-100 grid place-items-center bg-background px-6"
    >
      <span className="sr-only">Signing in as {splash.who}</span>
      <div
        aria-hidden="true"
        className="pf-login-brand flex flex-col items-center gap-4 text-center"
      >
        {/* The emblem sits on a white tile in both themes, as in the homepage's header.
            It used to drop the logo's white backing with a blend mode (multiply, and
            screen with the colours inverted in dark mode), but the brand's animation
            transforms it, which isolates the blend, so dark mode showed a black square. */}
        <span className="rounded-2xl bg-white p-2.5 shadow-sm">
          <span className="relative block aspect-[148/184] w-[4.5rem] overflow-hidden">
            <img
              src={dostLogo}
              alt=""
              className="absolute top-1/2 left-1/2 w-[302%] max-w-none -translate-1/2"
            />
          </span>
        </span>
        <div className="space-y-1">
          <p className="font-display text-xl leading-snug font-bold text-foreground sm:text-2xl">
            SEIskolar
          </p>
          <p className="text-[0.6875rem] font-medium tracking-[0.2em] text-muted-foreground uppercase">
            {splash.who} · {splash.roleLabel}
          </p>
        </div>
      </div>
    </div>
  )
}

function RouterView() {
  const {
    activeRole,
    session,
    theme,
    route,
    resetTick,
    loginSplash,
    clearLoginSplash,
    data,
  } = useStore()
  const screenId = route.screen
  const routeKey = `${resetTick}-${screenId}-${route.params.req || ''}-${route.params.filingId || ''}-${route.params.batchId || ''}-${route.params.tab || ''}`

  // Fetch the signed-in role's screen files in the background (see ROLE_FILES above).
  const roleId = activeRole?.id
  useEffect(() => {
    if (roleId) ROLE_FILES[roleId]?.forEach((load) => load())
  }, [roleId])

  // The browser tab and a screen reader's page title name the screen, not only the app
  // (WCAG 2.4.2): "Tuition remittances · SEIskolar". The words are the screen's label in
  // ALL_SCREENS without its role prefix, the same ones the header's breadcrumb shows.
  useEffect(() => {
    const label = ALL_SCREENS.find((s) => s.id === screenId)?.label || ''
    // A requirement's page is titled by the requirement ("Study Load"), as the header shows.
    const name =
      screenId === 'scholar-requirement'
        ? data.requirementNames[route.params.req === 'reg' ? 'reg' : 'grades']?.schoolName
        : label.split(': ').pop()
    document.title = name
      ? `${name.charAt(0).toUpperCase()}${name.slice(1)} · SEIskolar`
      : 'SEIskolar · Interactive Prototype'
  }, [screenId, route.params.req, data.requirementNames])

  let content = null

  if (screenId === 'home') {
    content = <HomepageScreen />
  } else if (screenId === 'sign-in') {
    content = <SignInScreen />
  } else if (screenId === 'signed-out' && !activeRole) {
    content = <SignedOutScreen />
  } else if (screenId === 'no-access' || session.roleId === 'unassigned') {
    content = <NoAccessScreen />
  } else if (!activeRole) {
    content = <SignInScreen />
  } else if (screenId === 'nothing-found') {
    content = (
      <AppShell activeNav={activeRole.homeScreen}>
        <NothingFoundScreen />
      </AppShell>
    )
  } else {
    const meta = ALL_SCREENS.find((s) => s.id === screenId)
    const entry = SCREEN_MAP[screenId]
    const allowed =
      meta &&
      entry &&
      (meta.role === 'any' ||
        meta.role === activeRole.id ||
        (screenId === 'record-history' && activeRole.id === 'central'))

    if (!allowed) {
      content = (
        <AppShell activeNav={activeRole.homeScreen}>
          <NothingFoundScreen />
        </AppShell>
      )
    } else {
      const ScreenComp = entry.comp
      const activeNav =
        screenId === 'scholar-requirement' && route.params.req !== 'reg'
          ? 'scholar-requirement'
          : entry.nav
      content = (
        <AppShell activeNav={activeNav}>
          <Suspense fallback={<ScreenLoading />}>
            <ScreenComp key={routeKey} />
          </Suspense>
        </AppShell>
      )
    }
  }

  return (
    <>
      {content}
      {loginSplash && <LoginTransition splash={loginSplash} onDone={clearLoginSplash} />}
      {/* Toasts show at the top centre, just below the 56px sticky header: on phones they
          never cover the pinned "File it" bar, and on a desktop they never cover the
          checker's decision card or a batch's Send button at the bottom right (the
          design review's finding). Stacked toasts stay expanded, so a newer one never
          hides Verify's Undo behind it. */}
      <Toaster
        theme={theme}
        position="top-center"
        offset={{ top: 64 }}
        mobileOffset={{ top: 64 }}
        expand
      />
    </>
  )
}

export default function App() {
  return (
    <TooltipProvider>
      <StoreProvider>
        <RouterView />
      </StoreProvider>
    </TooltipProvider>
  )
}
