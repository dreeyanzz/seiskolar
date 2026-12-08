import React, {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { flushSync } from 'react-dom'
import { toast } from 'sonner'
import { ALL_SCREENS, ROLES, createInitialState } from '../data/initialState.js'
import {
  DARK_SURFACE,
  PAGE,
  contrastRatio,
  isHexColour,
  readableBrandText,
  readableTextOn,
} from '../lib/contrast.ts'
import { countdownText, deadlineShortText, longToIso } from '../lib/dates.ts'
import {
  SCHOOL_PRIMARY_FALLBACK,
  SEISKOLAR_MARIGOLD,
  SEISKOLAR_NAVY,
} from '../lib/brand.ts'

const STORAGE_KEY = 'seiskolar-proto-v1'
const SESSION_KEY = 'seiskolar-proto-session-v1'
const THEME_KEY = 'seiskolar-proto-theme-v1'

const StoreContext = createContext(null)

// Text colour for the school's primary colour: white or near-black, whichever has the
// higher WCAG contrast (src/lib/contrast.ts explains why it is not a brightness cut-off).
function getContrastText(hex) {
  return readableTextOn(hex || SCHOOL_PRIMARY_FALLBACK).color
}

function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, '')
  if (!raw) return { screen: 'home', params: {} }
  const [path, query] = raw.split('?')
  const params = {}
  if (query) {
    new URLSearchParams(query).forEach((v, k) => {
      params[k] = v
    })
  }
  const known = ALL_SCREENS.some((s) => s.id === path)
  return { screen: known ? path : 'nothing-found', params }
}

function buildHash(screen, params = {}) {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== null && v !== '',
  )
  if (!entries.length) return `#/${screen}`
  const qs = new URLSearchParams(entries).toString()
  return `#/${screen}?${qs}`
}

function loadSavedData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && parsed.schools && parsed.filings) return parsed
    }
  } catch {
    // fallback to initial seed
  }
  return createInitialState()
}

function loadSavedSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore
  }
  return {
    roleId: null,
    portalPreview: 'school',
    who: '',
    email: '',
  }
}

function loadSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    // ignore
  }
  return 'light'
}

export function StoreProvider({ children }) {
  const [data, setData] = useState(loadSavedData)
  const [session, setSession] = useState(loadSavedSession)
  const [theme, setTheme] = useState(loadSavedTheme)
  const [route, setRoute] = useState(parseHash)
  const [resetTick, setResetTick] = useState(0)
  const [loginSplash, setLoginSplash] = useState(null)
  const loginTimerRef = useRef(null)

  useEffect(() => () => window.clearTimeout(loginTimerRef.current), [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      // ignore
    }
  }, [data])

  useEffect(() => {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    } catch {
      // ignore
    }
  }, [session])

  // A layout effect, like the portal colours below, so the page is fully in the new theme
  // by the time toggleTheme's flushSync returns, which is when the theme switch's view
  // transition takes its picture of the new page.
  useLayoutEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      // ignore
    }
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const citu = data.schools.find((s) => s.id === 'citu') || data.schools[0]
  const activeRole =
    session.roleId && ROLES[session.roleId] ? ROLES[session.roleId] : null
  const isSchoolPortal =
    route.screen === 'sign-in' || route.screen === 'signed-out'
      ? (route.params.portal || session.portalPreview) !== 'console'
      : route.screen === 'no-access'
        ? true
        : activeRole
          ? activeRole.portal === 'school'
          : true

  useLayoutEffect(() => {
    const root = document.documentElement
    document.body.setAttribute('data-portal', isSchoolPortal ? 'school' : 'console')

    // The school portal borrows the school's primary colour; the DOST console uses
    // SEIskolar's (DESIGN.md, the Borrowed Colour Rule). Dark mode keeps it too: dark mode
    // used to drop it for a light grey, so buttons faded from the portal's colour to
    // white-on-black when the theme changed, and the portal lost its identity.
    const primary =
      isSchoolPortal && citu
        ? isHexColour(citu.primaryColor)
          ? citu.primaryColor
          : SCHOOL_PRIMARY_FALLBACK
        : SEISKOLAR_NAVY
    const surface = theme === 'dark' ? DARK_SURFACE : PAGE
    root.style.setProperty('--primary', primary)
    root.style.setProperty('--primary-foreground', getContrastText(primary))
    // The same colour as text (links, the timeline's current step), or the nearest shade of
    // it that reads: darker on the light page, lighter in dark mode (src/lib/contrast.ts).
    root.style.setProperty('--primary-text', readableBrandText(primary, surface).color)
    // A colour under 3:1 against the page (a pale yellow in light mode, CIT-U's maroon or
    // Ledger Navy in dark mode) would leave filled buttons and the active nav item without a
    // visible edge; index.css gives them one in --primary-text while this flag is set
    // (WCAG 1.4.11).
    root.toggleAttribute('data-pale-primary', contrastRatio(primary, surface) < 3)
  }, [isSchoolPortal, citu, theme])

  const showToast = (msg, kind = 'success') => {
    if (kind === 'info') toast.info(msg)
    else toast.success(msg)
  }

  // Switches light and dark mode. The new theme spreads over the old one in a growing
  // circle, centred on the button that was pressed (event is that button's click; the
  // command menu passes none, so the circle starts from the middle of the screen). It uses
  // the browser's View Transitions: a picture of the page before, the live page after, and
  // a clip-path circle on the after. Browsers without them switch at once, as before.
  // With reduced motion, the two themes cross-fade instead, the browser's default.
  const toggleTheme = (event) => {
    const flip = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
    if (!document.startViewTransition) {
      flip()
      return
    }

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const rect = event?.currentTarget?.getBoundingClientRect?.()
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2
    const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2
    // Far enough to reach the corner of the screen furthest from the button.
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )

    const root = document.documentElement
    // index.css reads this: it stops every CSS transition while the theme changes, so
    // buttons do not fade on their own inside the circle, and on 'reveal' it turns off the
    // browser's cross-fade so only the circle shows.
    root.dataset.themeSwitch = reduce ? 'fade' : 'reveal'
    const transition = document.startViewTransition(() => flushSync(flip))
    transition.finished.finally(() => delete root.dataset.themeSwitch)
    if (reduce) return

    transition.ready.then(() => {
      root.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 650,
          easing: 'cubic-bezier(0.7, 0, 0.2, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      )
    })
  }

  const navigate = (screen, params = {}) => {
    const nextHash = buildHash(screen, params)
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash
    } else {
      setRoute({ screen, params })
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const signInAsRole = (roleId, extra = {}) => {
    if (roleId === 'unassigned') {
      setSession({
        roleId: 'unassigned',
        portalPreview: 'school',
        who: extra.who || 'New Account',
        email: extra.email || 'bea.santiago@example.test',
      })
      navigate('no-access')
      return
    }
    const role = ROLES[roleId]
    if (!role) return
    const commitLogin = () => {
      setSession({
        roleId: role.id,
        portalPreview: role.portal,
        who: role.who,
        email: role.email,
      })
      navigate(extra.targetScreen || role.homeScreen, extra.targetParams || {})
    }

    if (!session.roleId) {
      // Fade in the DOST splash over the current page first, then swap to the dashboard
      // once the backdrop is guaranteed 100% opaque (640ms vs 462ms fade-in, or 320ms
      // with reduced motion) so there is zero bleed-through during the route swap.
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      window.clearTimeout(loginTimerRef.current)
      setLoginSplash({
        id: Date.now(),
        who: role.who,
        roleLabel: role.what,
      })
      loginTimerRef.current = window.setTimeout(commitLogin, reduce ? 320 : 640)
      return
    }

    commitLogin()
  }

  const clearLoginSplash = () => setLoginSplash(null)

  // Signing out lands on "You're signed out", which confirms it and offers to sign in
  // again, instead of dropping the person back on a blank sign-in form.
  const signOut = (portal = activeRole?.portal || 'school') => {
    window.clearTimeout(loginTimerRef.current)
    setLoginSplash(null)
    setSession({
      roleId: null,
      portalPreview: portal,
      who: '',
      email: '',
    })
    navigate('signed-out', { portal })
  }

  const setPortalPreview = (portal) => {
    setSession((prev) => ({ ...prev, portalPreview: portal }))
    navigate('sign-in', { portal })
  }

  const resetDemo = () => {
    const fresh = createInitialState()
    setData(fresh)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh))
    setResetTick((n) => n + 1)
    showToast('Demo data reset to initial state.')
  }

  // ---- Scholar actions ----
  const submitFiling = ({ filingId, fileName, fileSize, gradeLines }) => {
    const nowLabel = '20 Sep, 15:40'
    setData((prev) => ({
      ...prev,
      filings: prev.filings.map((f) => {
        if (f.id !== filingId) return f
        const nextVer = f.versions.length + 1
        const prevLabel =
          f.state === 'returned'
            ? 'Returned'
            : f.state === 'not_started'
              ? 'Not started'
              : 'Submitted'
        return {
          ...f,
          state: 'submitted',
          claimedBy: '',
          filedDate: '20 Sep',
          fileName: fileName || f.fileName,
          fileSize: fileSize || f.fileSize,
          docKind: f.requirementKey === 'grades' ? 'grades' : 'registration',
          gradeLines: gradeLines || f.gradeLines,
          versions: [
            ...f.versions,
            {
              version: nextVer,
              state: 'submitted',
              summary: 'Filed 20 Sep · Waiting for DOST-VII',
              fileName: fileName || f.fileName,
            },
          ],
          history: [
            ...f.history,
            {
              when: nowLabel,
              who: `${f.scholarName} · Scholar`,
              what: `Filed version ${nextVer}`,
              stateChange: `${prevLabel} → Submitted`,
              before: `State: ${f.state} · version: ${f.versions.length}`,
              after: `State: submitted · version: ${nextVer} · file: ${fileName || f.fileName}`,
            },
          ],
        }
      }),
    }))
    showToast('Filed. It is submitted, and waits for DOST-VII to check it.')
  }

  // ---- Regional checker actions ----
  const claimFiling = (filingId) => {
    const reviewer = activeRole?.who || 'Ana Villareal'
    setData((prev) => ({
      ...prev,
      filings: prev.filings.map((f) => {
        if (f.id !== filingId) return f
        return {
          ...f,
          state: 'under_review',
          claimedBy: reviewer,
          history: [
            ...f.history,
            {
              when: '20 Sep, 16:02',
              who: `${reviewer} · Regional Office`,
              what: 'Claimed it',
              stateChange: 'Submitted → Under review',
              before: 'State: submitted · claimed by: no one',
              after: `State: under_review · claimed by: ${reviewer}`,
            },
          ],
        }
      }),
    }))
    showToast('Claimed. No one else can decide this filing while you hold it.')
  }

  const releaseClaim = (filingId) => {
    const reviewer = activeRole?.who || 'Ana Villareal'
    setData((prev) => ({
      ...prev,
      filings: prev.filings.map((f) => {
        if (f.id !== filingId) return f
        return {
          ...f,
          state: 'submitted',
          claimedBy: '',
          history: [
            ...f.history,
            {
              when: '20 Sep, 16:05',
              who: `${reviewer} · Regional Office`,
              what: 'Released the claim',
              stateChange: 'Under review → Submitted',
              before: `State: under_review · claimed by: ${f.claimedBy || reviewer}`,
              after: 'State: submitted · claimed by: no one',
            },
          ],
        }
      }),
    }))
    showToast('Claim released. The filing is back in the queue.')
    navigate('regional-queue')
  }

  // The next filing to check after a decision: the oldest one still waiting to be claimed,
  // in the queue's own order (oldest first). Null when the queue has nothing left.
  const nextWaitingFiling = (afterFilingId) =>
    data.filings.find((f) => f.state === 'submitted' && f.id !== afterFilingId) || null

  // After a decision the checker goes straight to the next filing, or back to the queue
  // when there is none (the approved "next filing after deciding" flow).
  const goToNextFiling = (afterFilingId) => {
    const next = nextWaitingFiling(afterFilingId)
    if (next) navigate('regional-review', { filingId: next.id })
    else navigate('regional-queue')
    return next
  }

  const verifyFiling = (filingId) => {
    const reviewer = activeRole?.who || 'Ana Villareal'
    // Kept so Undo can put the filing (and the scholar's cleared flag) back exactly.
    const filingBefore = data.filings.find((f) => f.id === filingId)
    const scholarBefore = data.scholars.find((sc) => sc.id === filingBefore?.scholarId)
    setData((prev) => {
      const target = prev.filings.find((f) => f.id === filingId)
      const nextFilings = prev.filings.map((f) => {
        if (f.id !== filingId) return f
        const nextVersions = f.versions.map((v, idx) =>
          idx === f.versions.length - 1
            ? {
                ...v,
                state: 'verified',
                summary: `Filed ${f.filedDate} · Verified 20 Sep`,
              }
            : v,
        )
        return {
          ...f,
          state: 'verified',
          claimedBy: '',
          verifiedDate: '20 September',
          versions: nextVersions,
          history: [
            ...f.history,
            {
              when: '20 Sep, 16:12',
              who: `${reviewer} · Regional Office`,
              what: 'Verified it',
              stateChange: 'Under review → Verified',
              before: `State: under_review · claimed by: ${reviewer}`,
              after: 'State: verified · claimed by: no one',
            },
          ],
        }
      })

      let nextScholars = prev.scholars
      if (target) {
        const scholarFilings = nextFilings.filter(
          (f) => f.scholarId === target.scholarId && f.mandatory,
        )
        const allVerified =
          scholarFilings.length > 0 && scholarFilings.every((f) => f.state === 'verified')
        if (allVerified) {
          nextScholars = prev.scholars.map((s) =>
            s.id === target.scholarId ? { ...s, cleared: true } : s,
          )
        }
      }
      return { ...prev, filings: nextFilings, scholars: nextScholars }
    })
    const next = goToNextFiling(filingId)
    toast.success(
      next ? `Verified. Next: ${next.scholarName}.` : 'Verified. The queue is clear.',
      {
        description: 'You can undo this for a few seconds; after that it is final.',
        duration: 6000,
        action: {
          label: 'Undo',
          onClick: () => {
            setData((prev) => ({
              ...prev,
              filings: prev.filings.map((f) => (f.id === filingId ? filingBefore : f)),
              scholars: prev.scholars.map((sc) =>
                scholarBefore && sc.id === scholarBefore.id ? scholarBefore : sc,
              ),
            }))
            navigate('regional-review', { filingId })
            toast.info('Undone. The filing is back under your claim.')
          },
        },
      },
    )
  }

  const returnFiling = ({ filingId, reason, remarks }) => {
    const reviewer = activeRole?.who || 'Ana Villareal'
    setData((prev) => ({
      ...prev,
      filings: prev.filings.map((f) => {
        if (f.id !== filingId) return f
        const nextVersions = f.versions.map((v, idx) =>
          idx === f.versions.length - 1
            ? {
                ...v,
                state: 'returned',
                summary: `Filed ${f.filedDate} · Returned 20 Sep: ${reason.toLowerCase()}`,
              }
            : v,
        )
        return {
          ...f,
          state: 'returned',
          claimedBy: '',
          returnReason: reason,
          returnRemarks: remarks,
          returnDate: '20 September',
          returnDateShort: '20 Sep',
          versions: nextVersions,
          history: [
            ...f.history,
            {
              when: '20 Sep, 16:15',
              who: `${reviewer} · Regional Office`,
              what: `Returned it: ${reason.toLowerCase()}`,
              stateChange: 'Under review → Returned',
              before: `State: under_review · claimed by: ${reviewer}`,
              after: `State: returned · claimed by: no one · reason: ${reason.toLowerCase()}`,
            },
          ],
        }
      }),
    }))
    const next = goToNextFiling(filingId)
    showToast(
      next
        ? `Returned. The scholar sees the reason. Next: ${next.scholarName}.`
        : 'Returned. The scholar sees the reason. The queue is clear.',
    )
  }

  // ---- Coordinator actions ----
  const addTerm = ({ schoolId = 'citu', name, type, dates, filingOpens }) => {
    const id = `${schoolId}-${Date.now()}`
    setData((prev) => ({
      ...prev,
      terms: [
        ...prev.terms,
        {
          id,
          schoolId,
          name,
          type,
          dates,
          filingOpens: filingOpens || 'Not set',
          addedLabel: 'Added by CIT-U today',
          deadline: '',
          deadlineShort: 'Not set yet',
          daysLeftText: '',
          checklist: {
            reg: { enabled: false, mandatory: true },
            grades: { enabled: false, mandatory: true },
          },
        },
      ],
    }))
    showToast('The term is saved to the calendar.')
  }

  const saveRequirementNames = (updatedNames) => {
    setData((prev) => ({
      ...prev,
      requirementNames: updatedNames,
    }))
    showToast("Saved. CIT-U's scholars see these names.")
  }

  const savePortalSettings = (schoolId, updates) => {
    setData((prev) => ({
      ...prev,
      schools: prev.schools.map((s) => (s.id === schoolId ? { ...s, ...updates } : s)),
    }))
    showToast('Saved. Scholars see the portal in these colours.')
  }

  const matchRemittance = (remittanceId) => {
    setData((prev) => ({
      ...prev,
      remittances: prev.remittances.map((r) =>
        r.id === remittanceId ? { ...r, status: 'received', disputeReason: '' } : r,
      ),
    }))
    showToast('Matched. You can now credit scholars on this remittance.')
  }

  const disputeRemittance = ({ remittanceId, reason }) => {
    setData((prev) => ({
      ...prev,
      remittances: prev.remittances.map((r) =>
        r.id === remittanceId
          ? {
              ...r,
              status: 'disputed',
              disputeDate: '20 Sep',
              disputeReason: reason,
            }
          : r,
      ),
    }))
    showToast('Disputed. DOST-VII sees your reason and corrects the remittance.')
  }

  const creditRemittanceScholars = ({ remittanceId, scholarIds, allRemaining }) => {
    // Kept so Undo can put the remittance back exactly (crediting the selected scholars).
    const remittanceBefore = data.remittances.find((r) => r.id === remittanceId)
    setData((prev) => ({
      ...prev,
      remittances: prev.remittances.map((r) => {
        if (r.id !== remittanceId) return r
        const nextScholars = r.scholars.map((s) => {
          if (s.creditedDate) return s
          if (allRemaining || scholarIds.includes(s.id)) {
            return { ...s, creditedDate: '20 Sep' }
          }
          return s
        })
        const newlyCredited = nextScholars.filter(
          (s, i) => s.creditedDate && !r.scholars[i].creditedDate,
        ).length
        const nextTotal = allRemaining
          ? r.scholarCount
          : Math.min(r.scholarCount, r.creditedTotalBase + newlyCredited)
        const settled = allRemaining || nextTotal >= r.scholarCount
        return {
          ...r,
          scholars: nextScholars,
          creditedTotalBase: nextTotal,
          status: settled ? 'settled' : 'received',
        }
      }),
    }))
    if (allRemaining) {
      showToast('Everyone on the list is credited. The remittance is settled.')
    } else {
      // Names the scholars credited, as the high-fidelity screen does ("Credited: Jomar
      // Dela Cruz and Kristine Uy."), rather than a count.
      const remittance = data.remittances.find((r) => r.id === remittanceId)
      const names = (remittance?.scholars || [])
        .filter((s) => scholarIds.includes(s.id) && !s.creditedDate)
        .map((s) => s.name)
      const list =
        names.length > 1
          ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
          : names[0]
      if (!list) {
        showToast('Nothing new to credit.', 'info')
        return
      }
      // Crediting the ticked scholars has no confirmation (they were ticked one by one), so
      // it gets the same few seconds of Undo as Verify does, before scholars are told.
      toast.success(
        `Credited: ${list}. ${names.length === 1 ? 'They see' : 'Each sees'} "${remittance.schoolName} credited it to your account" today.`,
        {
          duration: 6000,
          action: {
            label: 'Undo',
            onClick: () => {
              setData((prev) => ({
                ...prev,
                remittances: prev.remittances.map((r) =>
                  r.id === remittanceId && remittanceBefore ? remittanceBefore : r,
                ),
              }))
              toast.info('Undone. Those scholars are not credited.')
            },
          },
        },
      )
    }
  }

  // ---- Regional setup, batches, remittances, proposals, schools, accounts, transfers ----
  const saveTermSetup = ({ termId, checklist, deadline }) => {
    setData((prev) => ({
      ...prev,
      terms: prev.terms.map((t) =>
        t.id === termId
          ? {
              ...t,
              checklist,
              deadline,
              // The countdown is worked out from the demo's today (20 September 2026),
              // so the coordinator and scholar screens show the same number of days.
              deadlineShort: deadline
                ? deadlineShortText(longToIso(deadline))
                : 'no deadline set',
              daysLeftText: deadline ? countdownText(longToIso(deadline)) : '',
            }
          : t,
      ),
    }))
    showToast('Saved. Scholars see the checklist, with the countdown.')
  }

  // A new batch takes DOST-VII's next free number for 2026 (after VII-2026-014, the seed's
  // highest, comes VII-2026-015) and starts empty: no scholars and a count of 0, so the
  // Regional Office adds each cleared scholar itself and nobody is in two batches by
  // accident. The release batch screen shows an empty state, and Send refuses an empty batch.
  const startNewBatch = () => {
    const prefix = 'VII-2026-'
    const highest = data.releaseBatches
      .filter((b) => b.region === 'DOST-VII' && b.id.startsWith(prefix))
      .map((b) => Number(b.id.slice(prefix.length)) || 0)
      .reduce((max, n) => Math.max(max, n), 0)
    const newId = `${prefix}${String(highest + 1).padStart(3, '0')}`
    setData((prev) => ({
      ...prev,
      releaseBatches: [
        {
          id: newId,
          region: 'DOST-VII',
          term: '1st Semester, AY 2026–2027',
          startedMeta: `started 20 Sep by ${activeRole?.who || 'Ana Villareal'}`,
          sentDate: '',
          approvedDate: '',
          approvedBy: '',
          releasedDate: '',
          status: 'draft',
          totalCount: 0,
          benefits: ['Monthly living allowance'],
          returnReason: '',
          scholars: [],
          takenOff: [],
        },
        ...prev.releaseBatches,
      ],
    }))
    showToast(`Started draft ${newId}. Add the cleared scholars it pays.`)
    return newId
  }

  const updateBatch = (batchId, updater) => {
    setData((prev) => ({
      ...prev,
      releaseBatches: prev.releaseBatches.map((b) =>
        b.id === batchId
          ? typeof updater === 'function'
            ? updater(b)
            : { ...b, ...updater }
          : b,
      ),
    }))
  }

  const sendBatchToCentral = (batchId, isResend = false) => {
    updateBatch(batchId, (b) => ({
      ...b,
      status: 'sent',
      sentDate: '20 Sep',
      returnReason: '',
    }))
    showToast(isResend ? 'Sent to Central Office again.' : 'Sent to Central Office.')
  }

  const takeOffBatchScholar = ({ batchId, scholarId, reason }) => {
    updateBatch(batchId, (b) => {
      const target = b.scholars.find((s) => s.id === scholarId)
      if (!target) return b
      return {
        ...b,
        totalCount: Math.max(0, b.totalCount - 1),
        scholars: b.scholars.filter((s) => s.id !== scholarId),
        takenOff: [
          ...b.takenOff,
          { name: target.name, school: target.school, when: '20 Sep', reason },
        ],
      }
    })
    showToast(
      'Taken off this batch. The scholar moves to a later batch, and loses nothing.',
    )
  }

  const addScholarToBatch = ({ batchId, scholar }) => {
    updateBatch(batchId, (b) => {
      if (b.scholars.some((s) => s.id === scholar.id)) return b
      return {
        ...b,
        totalCount: b.totalCount + 1,
        scholars: [
          ...b.scholars,
          {
            id: scholar.id,
            name: scholar.name,
            school: scholar.school,
            scholarNumber: scholar.scholarNumber,
            amount: '₱32,000',
            removed: false,
            removeReason: '',
          },
        ],
      }
    })
    showToast(`Added ${scholar.name} to batch.`)
  }

  const recordNewRemittance = ({
    schoolId,
    term,
    number,
    amount,
    proofLabel,
    scholarCount,
  }) => {
    const school = data.schools.find((s) => s.id === schoolId)
    const id = number.replace(/[^0-9-]/g, '') || `rem-${Date.now()}`
    setData((prev) => ({
      ...prev,
      remittances: [
        {
          id,
          number,
          schoolId,
          schoolName: school ? school.short : schoolId,
          term,
          sentDate: 'Today',
          amount,
          scholarCount: scholarCount || 12,
          proofLabel: proofLabel || 'LDDAP-ADA, 2 pages',
          status: 'sent',
          disputeReason: '',
          scholars: [
            {
              id: 's-jomar',
              name: 'Jomar Dela Cruz',
              scholarNumber: '2024-07-00002',
              creditedDate: '',
            },
            {
              id: 's-kristine',
              name: 'Kristine Uy',
              scholarNumber: '2024-07-00003',
              creditedDate: '',
            },
          ],
          creditedTotalBase: 0,
        },
        ...prev.remittances,
      ],
    }))
    showToast(
      `Sent to ${school ? school.short : 'school'}. Its coordinator checks it against the school's records.`,
    )
  }

  const resendDisputedRemittance = ({ remittanceId, number, amount, proofLabel }) => {
    setData((prev) => ({
      ...prev,
      remittances: prev.remittances.map((r) =>
        r.id === remittanceId
          ? {
              ...r,
              number,
              amount,
              proofLabel: proofLabel || r.proofLabel,
              status: 'sent',
              disputeReason: '',
            }
          : r,
      ),
    }))
    showToast('Corrected remittance sent back to the school.')
  }

  const submitProposal = ({ kind, target, change, reason }) => {
    const id = `p-${Date.now()}`
    setData((prev) => ({
      ...prev,
      proposals: [
        {
          id,
          title: `${target.split('·')[0].trim()}: ${change}`,
          region: 'DOST-VII',
          proposedBy: `${activeRole?.who || 'Ana Villareal'}, DOST-VII`,
          sentDate: 'Today',
          kind,
          target,
          change,
          reason,
          status: 'pending',
          decisionReason: '',
          decisionDate: '',
        },
        ...prev.proposals,
      ],
    }))
    showToast('Sent. Nothing changes until Central Office approves it.')
  }

  const createSchool = ({ name, short, code, portalAddress }) => {
    const id = code.toLowerCase().replace(/[^a-z0-9]/g, '') || `sch-${Date.now()}`
    setData((prev) => ({
      ...prev,
      schools: [
        ...prev.schools,
        {
          id,
          name,
          short: short || name,
          code: code.toUpperCase(),
          region: 'DOST-VII',
          portalAddress,
          coordinator: '',
          scholarsCount: 0,
          clearedCount: 0,
          notYetVerifiedCount: 0,
          oldestNotFiledDays: null,
          primaryColor: SEISKOLAR_NAVY,
          accentColor: SEISKOLAR_MARIGOLD,
          gradingLowest: '1.00',
          gradingHighest: '5.00',
          higherIsBetter: true,
          passingGrade: '3.00',
          threshold: '',
        },
      ],
    }))
    showToast('The school is created in DOST-VII.')
  }

  const addScholarAccount = (form) => {
    const school = data.schools.find(
      (s) => s.short === form.school || s.id === form.school,
    )
    setData((prev) => ({
      ...prev,
      scholars: [
        {
          id: `s-${Date.now()}`,
          name: form.name,
          email: form.email,
          scholarNumber: form.scholarNumber,
          schoolId: school ? school.id : 'citu',
          school: school ? school.short : form.school,
          awardYear: form.awardYear,
          yearLevel: form.yearLevel,
          programme: form.programme,
          scholarshipType: form.scholarshipType,
          signedIn: false,
          cleared: false,
        },
        ...prev.scholars,
      ],
    }))
    showToast('The account is created. Its owner can sign in now.')
  }

  const addCoordinatorAccount = ({ email, name, school }) => {
    setData((prev) => ({
      ...prev,
      coordinators: [...prev.coordinators, { email, name, school, signedIn: false }],
      schools: prev.schools.map((s) =>
        s.short === school || s.name === school ? { ...s, coordinator: name } : s,
      ),
    }))
    showToast('The account is created. Its owner can sign in now.')
  }

  const recordTransfer = ({ scholarId, newSchool, date }) => {
    setData((prev) => {
      const target = prev.scholars.find((s) => s.id === scholarId)
      const oldSchool = target ? target.school : 'Mabini State College'
      const newSch = prev.schools.find(
        (s) => s.short === newSchool || s.name === newSchool,
      )
      return {
        ...prev,
        scholars: prev.scholars.map((s) =>
          s.id === scholarId
            ? {
                ...s,
                school: newSch ? newSch.short : newSchool,
                schoolId: newSch ? newSch.id : s.schoolId,
              }
            : s,
        ),
        transfers: [
          {
            scholar: target ? target.name : 'Scholar',
            detail: `${oldSchool} to ${newSch ? newSch.short : newSchool} · ${date}`,
          },
          ...prev.transfers,
        ],
      }
    })
    showToast('Recorded. The scholar files at the new school from the next term.')
  }

  // ---- Central Office actions ----
  // A removed scholar stays on the list, marked, so the Regional Office and the scholar see
  // why; the batch's count drops by one, so "46 scholars" on the page header, the Approve
  // confirmation and the scholars' status all say how many are still being paid.
  const removeBatchScholarCentral = ({ batchId, scholarId, reason }) => {
    const reviewer = activeRole?.who || 'Paolo Reyes'
    updateBatch(batchId, (b) => {
      const target = b.scholars.find((s) => s.id === scholarId)
      if (!target || target.removed) return b
      return {
        ...b,
        totalCount: Math.max(0, b.totalCount - 1),
        scholars: b.scholars.map((s) =>
          s.id === scholarId
            ? {
                ...s,
                removed: true,
                removeReason: `removed 20 Sep by ${reviewer}: “${reason}”`,
              }
            : s,
        ),
      }
    })
    showToast('Removed. The scholar sees why, and moves to a later batch.')
  }

  const approveBatchCentral = (batchId) => {
    const reviewer = activeRole?.who || 'Paolo Reyes'
    updateBatch(batchId, (b) => ({
      ...b,
      status: 'approved',
      approvedDate: '20 Sep',
      approvedBy: reviewer,
    }))
    showToast('Batch approved. Record the release once funds go out.')
  }

  const returnBatchCentral = ({ batchId, reason }) => {
    // Central Office sees every region's batches (DOST-VI and DOST-X send them too), so
    // the message names the Regional Office this batch goes back to.
    const region =
      data.releaseBatches.find((b) => b.id === batchId)?.region || 'the Regional Office'
    updateBatch(batchId, (b) => ({
      ...b,
      status: 'returned',
      returnReason: reason,
    }))
    showToast(`Returned to ${region}, with your reason.`)
    navigate('central-batches')
  }

  const releaseBatchCentral = ({ batchId, releasedDate }) => {
    updateBatch(batchId, (b) => ({
      ...b,
      status: 'released',
      releasedDate: releasedDate || '20 September 2026',
    }))
    showToast(`The release is recorded: ${releasedDate || '20 September 2026'}.`)
  }

  const saveBenefit = ({ benefitName, ceiling, frequency }) => {
    setData((prev) => ({
      ...prev,
      benefits: prev.benefits.map((b) =>
        b.name === benefitName ? { ...b, ceiling, frequency } : b,
      ),
    }))
    showToast('Saved, with your reason. It takes effect at once.')
  }

  const addBenefitRule = ({ awardYear, scholarshipType, benefitName, detail }) => {
    setData((prev) => ({
      ...prev,
      benefitRules: [
        {
          id: `r-${Date.now()}`,
          title: `Award year ${awardYear} · ${scholarshipType}`,
          summary: `${benefitName}: ${detail || 'Applied to matching scholars'}`,
        },
        ...prev.benefitRules,
      ],
    }))
    showToast('Saved. Scholars who match the rule get the benefit.')
  }

  const changeScholarBenefit = ({ mode, benefitName, reason }) => {
    const reviewer = activeRole?.who || 'Paolo Reyes'
    setData((prev) => {
      const current = prev.scholarBenefits
      if (mode === 'add') {
        return {
          ...prev,
          scholarBenefits: {
            ...current,
            overrides: [
              ...current.overrides,
              {
                id: `ov-${Date.now()}`,
                name: benefitName,
                note: `Today, ${reviewer}: “${reason}”`,
              },
            ],
          },
        }
      }
      return {
        ...prev,
        scholarBenefits: {
          ...current,
          fromRule: current.fromRule.filter((n) => n !== benefitName),
          overrides: current.overrides.filter((o) => o.name !== benefitName),
        },
      }
    })
    showToast('Saved, with your reason. It takes effect at once.')
  }

  const approveProposal = (proposalId) => {
    setData((prev) => ({
      ...prev,
      proposals: prev.proposals.map((p) =>
        p.id === proposalId ? { ...p, status: 'approved', decisionDate: 'Today' } : p,
      ),
    }))
    showToast('Approved. The change takes effect now.')
  }

  const rejectProposal = ({ proposalId, reason }) => {
    setData((prev) => ({
      ...prev,
      proposals: prev.proposals.map((p) =>
        p.id === proposalId
          ? {
              ...p,
              status: 'rejected',
              decisionReason: reason,
              decisionDate: 'Today',
            }
          : p,
      ),
    }))
    showToast('Rejected. DOST-VII sees your reason.')
  }

  const saveThresholds = (thresholdsById) => {
    setData((prev) => ({
      ...prev,
      schools: prev.schools.map((s) =>
        thresholdsById[s.id] !== undefined
          ? { ...s, threshold: thresholdsById[s.id] }
          : s,
      ),
    }))
    showToast("Saved. Scholars see whether their term's average meets it.")
  }

  // ---- Admin actions ----
  const createStaffAccount = ({ email, name, role, region }) => {
    setData((prev) => ({
      ...prev,
      staffAccounts: [
        ...prev.staffAccounts,
        {
          email,
          name,
          role,
          region: role === 'Central Office' ? 'Every region' : region,
          signedIn: false,
        },
      ],
    }))
    showToast('The staff account is created.')
  }

  const createRegion = ({ code, name, office, address, runBy, inUseFrom, until }) => {
    setData((prev) => ({
      ...prev,
      regions: [
        ...prev.regions,
        {
          code: code.toUpperCase(),
          name,
          office,
          address,
          runBy,
          inUseFrom,
          until,
          inUse: true,
        },
      ],
    }))
    showToast('The region is saved.')
  }

  return (
    <StoreContext.Provider
      value={{
        data,
        session,
        nextWaitingFiling,
        activeRole,
        theme,
        toggleTheme,
        route,
        resetTick,
        loginSplash,
        clearLoginSplash,
        showToast,
        navigate,
        signInAsRole,
        signOut,
        setPortalPreview,
        resetDemo,
        submitFiling,
        claimFiling,
        releaseClaim,
        verifyFiling,
        returnFiling,
        addTerm,
        saveRequirementNames,
        savePortalSettings,
        matchRemittance,
        disputeRemittance,
        creditRemittanceScholars,
        saveTermSetup,
        startNewBatch,
        updateBatch,
        sendBatchToCentral,
        takeOffBatchScholar,
        addScholarToBatch,
        recordNewRemittance,
        resendDisputedRemittance,
        submitProposal,
        createSchool,
        addScholarAccount,
        addCoordinatorAccount,
        recordTransfer,
        removeBatchScholarCentral,
        approveBatchCentral,
        returnBatchCentral,
        releaseBatchCentral,
        saveBenefit,
        addBenefitRule,
        changeScholarBenefit,
        approveProposal,
        rejectProposal,
        saveThresholds,
        createStaffAccount,
        createRegion,
      }}
    >
      {children}
    </StoreContext.Provider>
  )
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
