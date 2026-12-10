import React, { Suspense, lazy, useEffect, useRef } from 'react'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { StoreProvider, useStore } from './context/StoreContext.jsx'
import { ALL_SCREENS } from './data/initialState.js'
import { AppShell } from './components/AppShell.tsx'
import { MotionPage } from './components/MotionPrimitives.tsx'
import { EASE_OUT } from './lib/motion.ts'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { SeiskolarLogo } from './components/Icons.jsx'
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
  central: [LOAD.central, LOAD.regionalOps, LOAD.admin],
  admin: [LOAD.admin],
}

const screen = (load, name) => lazy(() => load().then((m) => ({ default: m[name] })))

const ScholarDashboard = screen(LOAD.scholar, 'ScholarDashboard')
const ScholarRequirement = screen(LOAD.scholar, 'ScholarRequirement')
const ScholarStatus = screen(LOAD.scholar, 'ScholarStatus')
const ScholarAccount = screen(LOAD.scholar, 'ScholarAccount')
const CoordinatorHome = screen(LOAD.coordinator, 'CoordinatorHome')
const CoordinatorScholars = screen(LOAD.coordinator, 'CoordinatorScholars')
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
const CentralHome = screen(LOAD.central, 'CentralHome')
const CentralBatches = screen(LOAD.central, 'CentralBatches')
const CentralBatch = screen(LOAD.central, 'CentralBatch')
const CentralBenefits = screen(LOAD.central, 'CentralBenefits')
const CentralProposals = screen(LOAD.central, 'CentralProposals')
const CentralThresholds = screen(LOAD.central, 'CentralThresholds')
const AdminStaffAccounts = screen(LOAD.admin, 'AdminStaffAccounts')
const AdminRegions = screen(LOAD.admin, 'AdminRegions')
const AdminAuditLog = screen(LOAD.admin, 'AdminAuditLog')

// Shown inside the app shell for the moment a role's screens are still downloading.
function ScreenLoading() {
  return (
    <motion.p
      role="status"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2, ease: EASE_OUT }}
      className="py-10 text-sm text-muted-foreground"
    >
      Loading this screen…
    </motion.p>
  )
}

const SCREEN_MAP = {
  'scholar-dashboard': { comp: ScholarDashboard, nav: 'scholar-dashboard' },
  'scholar-requirement': {
    comp: ScholarRequirement,
    nav: 'scholar-dashboard',
  },
  'scholar-status': { comp: ScholarStatus, nav: 'scholar-status' },
  'scholar-account': { comp: ScholarAccount, nav: 'scholar-account' },
  'coordinator-home': { comp: CoordinatorHome, nav: 'coordinator-home' },
  'coordinator-scholars': { comp: CoordinatorScholars, nav: 'coordinator-scholars' },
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
  'central-home': { comp: CentralHome, nav: 'central-home' },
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
  'admin-audit-log': { comp: AdminAuditLog, nav: 'admin-audit-log' },
}

// The moment after signing in (from #21): a page-coloured cover with the DOST emblem,
// "SEIskolar" and who is signing in fades in over the sign-in page, stays while the
// dashboard replaces it underneath (signInAsRole in StoreContext.jsx waits 640ms, 320ms
// with reduced motion, before it swaps), then fades out onto the dashboard. Driven by
// Framer Motion with GPU-accelerated opacity/transform; clears itself on animation
// complete or after a safety timeout. A screen reader hears "Signing in as" and the name.
function LoginTransition({ splash, onDone }) {
  const reduced = useReducedMotion()
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone
  const doneCalledRef = useRef(false)

  const finish = () => {
    if (doneCalledRef.current) return
    doneCalledRef.current = true
    onDoneRef.current()
  }

  useEffect(() => {
    doneCalledRef.current = false
    const timer = window.setTimeout(finish, reduced ? 950 : 1900)
    return () => window.clearTimeout(timer)
  }, [splash.id, reduced])

  const duration = reduced ? 0.75 : 1.65

  return (
    <motion.div
      key={splash.id}
      role="status"
      aria-live="polite"
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 1, 0] }}
      transition={{
        duration,
        times: [0, 0.28, 0.58, 1],
        ease: 'easeInOut',
      }}
      onAnimationComplete={finish}
      className="pointer-events-auto fixed inset-0 z-100 grid place-items-center bg-background px-6"
    >
      <span className="sr-only">Signing in as {splash.who}</span>
      <motion.div
        aria-hidden="true"
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
        animate={
          reduced
            ? { opacity: [0, 1, 1, 0] }
            : {
                opacity: [0, 1, 1, 0],
                y: [8, 0, 0, -2],
                scale: [0.96, 1, 1, 1.015],
              }
        }
        transition={{
          duration,
          times: [0, 0.32, 0.58, 1],
          ease: 'easeInOut',
        }}
        className="flex flex-col items-center gap-4 text-center"
      >
        <span className="grid size-[4.75rem] place-items-center rounded-2xl bg-white p-2 shadow-sm ring-1 ring-border/70">
          <SeiskolarLogo framed={false} className="size-full" />
        </span>
        <div className="space-y-1">
          <p className="font-display text-xl leading-snug font-bold text-foreground sm:text-2xl">
            SEIskolar
          </p>
          <p className="text-[0.6875rem] font-medium tracking-[0.2em] text-muted-foreground uppercase">
            {splash.who} · {splash.roleLabel}
          </p>
        </div>
      </motion.div>
    </motion.div>
  )
}

function RouterView() {
  const {
    activeRole,
    session,
    authReady,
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
    content = (
      <MotionPage key="public-home">
        <HomepageScreen />
      </MotionPage>
    )
  } else if (screenId === 'sign-in') {
    content = (
      <MotionPage key="public-sign-in">
        <SignInScreen />
      </MotionPage>
    )
  } else if (screenId === 'signed-out' && !activeRole) {
    content = (
      <MotionPage key="public-signed-out">
        <SignedOutScreen />
      </MotionPage>
    )
  } else if (!authReady) {
    content = (
      <motion.div
        key="auth-restoring"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="grid min-h-screen place-items-center bg-background text-sm text-muted-foreground"
      >
        Restoring your session…
      </motion.div>
    )
  } else if (screenId === 'no-access' || session.roleId === 'unassigned') {
    content = (
      <MotionPage key="public-no-access">
        <NoAccessScreen />
      </MotionPage>
    )
  } else if (!activeRole) {
    content = (
      <MotionPage key="public-sign-in-fallback">
        <SignInScreen />
      </MotionPage>
    )
  } else {
    const meta = ALL_SCREENS.find((s) => s.id === screenId)
    const entry = SCREEN_MAP[screenId]
    const allowed =
      screenId !== 'nothing-found' &&
      meta &&
      entry &&
      (meta.role === 'any' ||
        meta.role === activeRole.id ||
        (screenId === 'record-history' && activeRole.id === 'central') ||
        (screenId === 'admin-regions' && activeRole.id === 'central') ||
        (screenId === 'admin-audit-log' && activeRole.id === 'central'))

    const activeNav = allowed ? entry.nav : activeRole.homeScreen
    const ScreenComp = allowed ? entry.comp : NothingFoundScreen
    const innerKey = allowed ? routeKey : `${resetTick}-nothing-found`

    content = (
      <motion.div
        key="app-shell"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2, ease: EASE_OUT }}
      >
        <AppShell activeNav={activeNav}>
          <AnimatePresence mode="wait" initial={false}>
            <MotionPage key={innerKey}>
              <Suspense fallback={<ScreenLoading />}>
                <ScreenComp />
              </Suspense>
            </MotionPage>
          </AnimatePresence>
        </AppShell>
      </motion.div>
    )
  }

  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        {content}
      </AnimatePresence>
      <AnimatePresence>
        {loginSplash && (
          <LoginTransition
            key={loginSplash.id}
            splash={loginSplash}
            onDone={clearLoginSplash}
          />
        )}
      </AnimatePresence>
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
    <MotionConfig reducedMotion="user">
      <TooltipProvider>
        <StoreProvider>
          <RouterView />
        </StoreProvider>
      </TooltipProvider>
    </MotionConfig>
  )
}
