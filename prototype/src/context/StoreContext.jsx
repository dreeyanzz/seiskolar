import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { flushSync } from 'react-dom'
import { toast } from 'sonner'
import { ALL_SCREENS, ROLES, createInitialState } from '../data/initialState.js'
import { countdownText, deadlineShortText, longToIso } from '../lib/dates.ts'
import { SEISKOLAR_MARIGOLD, SEISKOLAR_NAVY } from '../lib/brand.ts'
import { supabase, isSupabaseConfigured, friendlyError } from '../lib/supabase.ts'
import {
  fetchUserProfile,
  fetchWorkspaceData,
  getSubmissionSignedUrl,
  logAudit,
  markProfileSignedIn,
  uploadSubmissionFile,
  uploadSchoolLogoFile,
} from '../lib/db.ts'

const THEME_KEY = 'seiskolar-proto-theme-v1'
const SEED_PASSWORD = 'Seiskolar2026!'

const DEMO_EMAIL_BY_ROLE = {
  scholar: 'bea.santiago@example.test',
  coordinator: 'ruel.mendoza@example.test',
  regional: 'ana.villareal@example.test',
  central: 'paolo.reyes@example.test',
  admin: 'lara.domingo@example.test',
  unassigned: 'unassigned@example.test',
}

const StoreContext = createContext(null)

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

function loadSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    // ignore
  }
  return 'light'
}

function formatNowShort() {
  return new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

function formatNowStamp() {
  const d = new Date()
  const day = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return `${day}, ${time}`
}

const EMPTY_SESSION = {
  userId: null,
  roleId: null,
  portalPreview: 'school',
  who: '',
  email: '',
  phone: '',
  schoolId: null,
  regionCode: '',
}

export function StoreProvider({ children }) {
  const [data, setData] = useState(createInitialState)
  const [session, setSession] = useState(EMPTY_SESSION)
  const [theme, setTheme] = useState(loadSavedTheme)
  const [route, setRoute] = useState(parseHash)
  const [resetTick, setResetTick] = useState(0)
  const [loginSplash, setLoginSplash] = useState(null)
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured)
  const [loadingData, setLoadingData] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [dbError, setDbError] = useState('')
  const loginTimerRef = useRef(null)
  const dataRef = useRef(data)
  dataRef.current = data

  useEffect(() => () => window.clearTimeout(loginTimerRef.current), [])

  useLayoutEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      // ignore
    }
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash())
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const navigate = useCallback((screen, params = {}) => {
    const nextHash = buildHash(screen, params)
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash
    } else {
      setRoute({ screen, params })
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  const hydrateFromProfile = useCallback(async (profile) => {
    setLoadingData(true)
    setDbError('')
    try {
      const workspace = await fetchWorkspaceData(profile.role)
      setData(workspace)
    } catch (err) {
      const msg = friendlyError(err, 'Could not load records from Supabase.')
      setDbError(msg)
      toast.error(msg)
    } finally {
      setLoadingData(false)
    }
  }, [])

  // Restore active Supabase Auth session on page load.
  useEffect(() => {
    if (!supabase) {
      setAuthReady(true)
      return
    }
    let mounted = true
    ;(async () => {
      try {
        const {
          data: { session: sbSession },
        } = await supabase.auth.getSession()
        if (!mounted) return
        if (sbSession?.user) {
          const profile = await fetchUserProfile(sbSession.user.id)
          if (!mounted) return
          if (!profile || !profile.active) {
            await supabase.auth.signOut()
            setSession(EMPTY_SESSION)
            if (profile && !profile.active) {
              toast.error(
                'This account has been deactivated. Contact your administrator.',
              )
            }
          } else {
            const roleMeta = ROLES[profile.role]
            setSession({
              userId: profile.id,
              roleId: profile.role,
              portalPreview: roleMeta?.portal || 'school',
              who: profile.fullName,
              email: profile.email,
              phone: profile.phone || '',
              schoolId: profile.schoolId,
              regionCode: profile.regionCode || '',
            })
            if (profile.role !== 'unassigned') {
              await hydrateFromProfile(profile)
            }
          }
        }
      } catch (err) {
        if (mounted) {
          setDbError(friendlyError(err, 'Could not verify your session.'))
        }
      } finally {
        if (mounted) setAuthReady(true)
      }
    })()

    return () => {
      mounted = false
    }
  }, [hydrateFromProfile])

  const refreshData = useCallback(async () => {
    if (!supabase || !session.roleId || session.roleId === 'unassigned') return
    setSyncing(true)
    setDbError('')
    try {
      const workspace = await fetchWorkspaceData(session.roleId)
      setData(workspace)
      toast.success('Synced latest records from Supabase.')
    } catch (err) {
      const msg = friendlyError(err, 'Refresh failed. Please try again.')
      setDbError(msg)
      toast.error(msg)
    } finally {
      setSyncing(false)
    }
  }, [session.roleId])

  const activeRole =
    session.roleId && ROLES[session.roleId]
      ? {
          ...ROLES[session.roleId],
          who: session.who || ROLES[session.roleId].who,
          email: session.email || ROLES[session.roleId].email,
          phone: session.phone || '',
          schoolId: session.schoolId || null,
          regionCode: session.regionCode || '',
          office:
            session.roleId === 'regional' && session.regionCode
              ? `${session.regionCode} Regional Office`
              : ROLES[session.roleId].office,
        }
      : null

  const isSchoolPortal =
    route.screen === 'sign-in' || route.screen === 'signed-out'
      ? (route.params.portal || session.portalPreview) !== 'console'
      : route.screen === 'no-access'
        ? true
        : activeRole
          ? activeRole.portal === 'school'
          : true

  useLayoutEffect(() => {
    document.body.setAttribute('data-portal', isSchoolPortal ? 'school' : 'console')
  }, [isSchoolPortal])

  const showToast = (msg, kind = 'success') => {
    if (kind === 'error') toast.error(msg)
    else if (kind === 'info') toast.info(msg)
    else toast.success(msg)
  }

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
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )
    const root = document.documentElement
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

  // Real Supabase email + password sign-in.
  const signInWithEmail = async (email, password, extra = {}) => {
    if (!supabase) {
      throw new Error('Supabase is not configured. Check prototype/.env.local.')
    }
    const trimmed = email.trim().toLowerCase()
    if (!trimmed || !password) {
      throw new Error('Wrong email or password.')
    }

    const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
      email: trimmed,
      password,
    })
    if (authErr || !authData.user) {
      throw new Error(friendlyError(authErr, 'Wrong email or password.'))
    }

    const profile = await fetchUserProfile(authData.user.id)
    if (!profile) {
      await supabase.auth.signOut()
      throw new Error('Account profile not found. Contact your DOST Regional Office.')
    }
    if (!profile.active) {
      await supabase.auth.signOut()
      throw new Error('This account has been deactivated. Contact your administrator.')
    }

    markProfileSignedIn(profile.id).catch(() => {})
    if (profile.role === 'scholar') {
      supabase
        .from('scholars')
        .update({ signed_in: true })
        .eq('email', profile.email)
        .then(() => {})
    }

    if (profile.role === 'unassigned') {
      setSession({
        userId: profile.id,
        roleId: 'unassigned',
        portalPreview: 'school',
        who: profile.fullName,
        email: profile.email,
        phone: profile.phone || '',
        schoolId: null,
        regionCode: '',
      })
      navigate('no-access')
      return profile
    }

    const roleMeta = ROLES[profile.role]
    const nextSession = {
      userId: profile.id,
      roleId: profile.role,
      portalPreview: roleMeta.portal,
      who: profile.fullName,
      email: profile.email,
      phone: profile.phone || '',
      schoolId: profile.schoolId,
      regionCode: profile.regionCode || '',
    }

    // Fetch live RLS-scoped data before finishing the transition.
    const workspacePromise = fetchWorkspaceData(profile.role)

    const commitLogin = async () => {
      try {
        const workspace = await workspacePromise
        setData(workspace)
        setDbError('')
      } catch (err) {
        const msg = friendlyError(err, 'Signed in, but could not load all records.')
        setDbError(msg)
        toast.error(msg)
      }
      setSession(nextSession)
      navigate(extra.targetScreen || roleMeta.homeScreen, extra.targetParams || {})
    }

    if (!session.roleId) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      window.clearTimeout(loginTimerRef.current)
      setLoginSplash({
        id: Date.now(),
        who: profile.fullName,
        roleLabel: roleMeta.what,
      })
      loginTimerRef.current = window.setTimeout(commitLogin, reduce ? 320 : 640)
      return profile
    }

    await commitLogin()
    return profile
  }

  // Quick role switch using real seeded Supabase accounts (for presentations / testing).
  const signInAsRole = async (roleId, extra = {}) => {
    const email = extra.email || DEMO_EMAIL_BY_ROLE[roleId]
    if (!email) return
    const toastId = toast.loading(`Signing in as ${ROLES[roleId]?.what || 'account'}…`)
    try {
      await signInWithEmail(email, SEED_PASSWORD, extra)
      toast.dismiss(toastId)
    } catch (err) {
      toast.error(friendlyError(err, 'Sign-in failed.'), { id: toastId })
    }
  }

  const clearLoginSplash = () => setLoginSplash(null)

  const signOut = async (portal = activeRole?.portal || 'school') => {
    window.clearTimeout(loginTimerRef.current)
    setLoginSplash(null)
    if (supabase) {
      try {
        await supabase.auth.signOut({ scope: 'local' })
      } catch {
        // continue local cleanup even if storage throws
      }
    }
    setSession({ ...EMPTY_SESSION, portalPreview: portal })
    setDbError('')
    navigate('signed-out', { portal })
  }

  const setPortalPreview = (portal) => {
    setSession((prev) => ({ ...prev, portalPreview: portal }))
    navigate('sign-in', { portal })
  }

  const resetDemo = async () => {
    if (supabase) {
      await refreshData()
      return
    }
    setData(createInitialState())
    setResetTick((n) => n + 1)
    showToast('Workspace refreshed.')
  }

  // Unified mutation runner: immediate optimistic UI update, Supabase persistence,
  // append-only audit log entry, graceful rollback & error toast on failure.
  const runMutation = async ({
    optimistic,
    persist,
    audit,
    successMsg,
    silent = false,
  }) => {
    const snapshot = dataRef.current
    if (optimistic) {
      setData((prev) => optimistic(prev))
    }
    setSyncing(true)
    try {
      if (supabase && persist) {
        const res = await persist()
        if (res && res.error) throw res.error
      }
      if (supabase && audit) {
        const entry = await logAudit({
          actorId: session.userId,
          actorName: activeRole?.who || session.who || 'System User',
          actorRole: session.roleId || 'unknown',
          ...audit,
        })
        if (entry) {
          setData((prev) => ({
            ...prev,
            auditLogs: [entry, ...(prev.auditLogs || [])],
          }))
        }
      }
      if (!silent && successMsg) toast.success(successMsg)
      return { ok: true }
    } catch (err) {
      if (optimistic) setData(snapshot)
      const msg = friendlyError(err, 'Could not save changes. Please try again.')
      toast.error(msg)
      return { ok: false, error: msg }
    } finally {
      setSyncing(false)
    }
  }

  // ---- Scholar actions (including real Supabase Storage upload) ----
  const submitFiling = async ({
    filingId,
    fileName,
    fileSize,
    fileObj,
    gradeLines,
    draft,
  }) => {
    const existing = dataRef.current.filings.find(
      (f) =>
        f.id === filingId ||
        (draft &&
          f.scholarId === draft.scholarId &&
          f.term === draft.term &&
          f.requirementKey === draft.requirementKey),
    )
    const isNew = !existing
    const target = existing || draft
    if (!target) {
      toast.error('Filing record not found.')
      return { ok: false }
    }
    const resolvedId = existing ? existing.id : filingId || target.id
    const prevVersions = Array.isArray(target.versions) ? target.versions : []
    const prevHistory = Array.isArray(target.history) ? target.history : []
    const nextVer = prevVersions.length + 1
    const todayShort = formatNowShort()
    const nowStamp = formatNowStamp()
    const prevLabel =
      target.state === 'returned'
        ? 'Returned'
        : target.state === 'not_started'
          ? 'Not started'
          : 'Submitted'

    let storagePath = target.storagePath || ''
    if (supabase && fileObj instanceof File) {
      const uploadToast = toast.loading(`Uploading ${fileObj.name}…`)
      try {
        storagePath = await uploadSubmissionFile({
          schoolId: target.schoolId,
          scholarId: target.scholarId,
          filingId: resolvedId,
          version: nextVer,
          file: fileObj,
        })
        toast.dismiss(uploadToast)
      } catch (err) {
        toast.error(friendlyError(err, 'File upload failed.'), { id: uploadToast })
        return { ok: false }
      }
    }

    const nextFileName = fileName || target.fileName
    const nextFileSize = fileSize || target.fileSize
    const nextDocKind = target.requirementKey === 'grades' ? 'grades' : 'registration'
    const nextGradeLines = gradeLines || target.gradeLines || []
    const nextVersions = [
      ...prevVersions,
      {
        version: nextVer,
        state: 'submitted',
        summary: `Filed ${todayShort} · Waiting for DOST-VII`,
        fileName: nextFileName,
        storagePath,
      },
    ]
    const nextHistory = [
      ...prevHistory,
      {
        when: nowStamp,
        who: `${target.scholarName} · Scholar`,
        what: `Filed version ${nextVer}`,
        stateChange: `${prevLabel} → Submitted`,
        before: `State: ${target.state} · version: ${prevVersions.length}`,
        after: `State: submitted · version: ${nextVer} · file: ${nextFileName}`,
      },
    ]

    const nextFiling = {
      ...target,
      id: resolvedId,
      state: 'submitted',
      claimedBy: '',
      filedDate: todayShort,
      fileName: nextFileName,
      fileSize: nextFileSize,
      storagePath,
      docKind: nextDocKind,
      gradeLines: nextGradeLines,
      versions: nextVersions,
      history: nextHistory,
    }

    return runMutation({
      optimistic: (prev) => ({
        ...prev,
        filings: isNew
          ? [...prev.filings, nextFiling]
          : prev.filings.map((f) => (f.id === resolvedId ? nextFiling : f)),
      }),
      persist: () =>
        isNew
          ? supabase.from('filings').insert({
              id: resolvedId,
              scholar_id: nextFiling.scholarId,
              scholar_name: nextFiling.scholarName,
              scholar_number: nextFiling.scholarNumber,
              school_id: nextFiling.schoolId,
              school_name: nextFiling.schoolName,
              term: nextFiling.term,
              requirement_key: nextFiling.requirementKey,
              mandatory: Boolean(nextFiling.mandatory),
              state: 'submitted',
              claimed_by: '',
              filed_date: todayShort,
              verified_date: '',
              deadline_label: nextFiling.deadlineLabel || '',
              cleared: false,
              doc_kind: nextDocKind,
              file_name: nextFileName,
              file_size: nextFileSize,
              storage_path: storagePath,
              return_reason: '',
              return_remarks: '',
              return_date: '',
              return_date_short: '',
              grade_lines: nextGradeLines,
              versions: nextVersions,
              history: nextHistory,
            })
          : supabase
              .from('filings')
              .update({
                state: 'submitted',
                claimed_by: '',
                filed_date: todayShort,
                file_name: nextFileName,
                file_size: nextFileSize,
                storage_path: storagePath,
                doc_kind: nextDocKind,
                grade_lines: nextGradeLines,
                versions: nextVersions,
                history: nextHistory,
                updated_at: new Date().toISOString(),
              })
              .eq('id', resolvedId),
      audit: {
        action: 'FILING_SUBMITTED',
        entityType: 'filing',
        entityId: resolvedId,
        summary: `${target.scholarName} filed v${nextVer} (${nextFileName})`,
        beforeState: `state: ${target.state}`,
        afterState: `state: submitted · v${nextVer}`,
      },
      successMsg: 'Filed. It is submitted, and waits for DOST-VII to check it.',
    })
  }

  // ---- Scholar / User own profile & password ----
  const updateOwnProfile = async ({ fullName, phone }) => {
    if (!session.userId) return { ok: false }
    const trimmedName = fullName.trim()
    const trimmedPhone = phone.trim()
    return runMutation({
      optimistic: (prev) => ({
        ...prev,
        scholars: prev.scholars.map((s) =>
          s.email.toLowerCase() === session.email.toLowerCase()
            ? { ...s, name: trimmedName }
            : s,
        ),
      }),
      persist: async () => {
        const res = await supabase
          .from('profiles')
          .update({
            full_name: trimmedName,
            phone: trimmedPhone,
            updated_at: new Date().toISOString(),
          })
          .eq('id', session.userId)
        if (res.error) return res
        setSession((prev) => ({ ...prev, who: trimmedName, phone: trimmedPhone }))
        return res
      },
      audit: {
        action: 'PROFILE_UPDATED',
        entityType: 'profile',
        entityId: session.email,
        summary: `Updated profile details for ${trimmedName}`,
        beforeState: `name: ${session.who} · phone: ${session.phone || 'none'}`,
        afterState: `name: ${trimmedName} · phone: ${trimmedPhone || 'none'}`,
      },
      successMsg: 'Profile details saved.',
    })
  }

  const updateOwnPassword = async (newPassword) => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured.' }
    setSyncing(true)
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw error
      toast.success('Password updated. Use your new password next time you sign in.')
      return { ok: true }
    } catch (err) {
      const msg = friendlyError(err, 'Could not update password.')
      toast.error(msg)
      return { ok: false, error: msg }
    } finally {
      setSyncing(false)
    }
  }

  // ---- Regional checker actions ----
  const claimFiling = async (filingId) => {
    const reviewer = activeRole?.who || 'Ana Villareal'
    const target = dataRef.current.filings.find((f) => f.id === filingId)
    if (!target) return
    const nextHistory = [
      ...target.history,
      {
        when: formatNowStamp(),
        who: `${reviewer} · Regional Office`,
        what: 'Claimed it',
        stateChange: 'Submitted → Under review',
        before: 'State: submitted · claimed by: no one',
        after: `State: under_review · claimed by: ${reviewer}`,
      },
    ]
    return runMutation({
      optimistic: (prev) => ({
        ...prev,
        filings: prev.filings.map((f) =>
          f.id === filingId
            ? { ...f, state: 'under_review', claimedBy: reviewer, history: nextHistory }
            : f,
        ),
      }),
      persist: () =>
        supabase
          .from('filings')
          .update({
            state: 'under_review',
            claimed_by: reviewer,
            history: nextHistory,
            updated_at: new Date().toISOString(),
          })
          .eq('id', filingId),
      audit: {
        action: 'FILING_CLAIMED',
        entityType: 'filing',
        entityId: filingId,
        summary: `${reviewer} claimed ${target.scholarName}'s filing`,
        beforeState: 'state: submitted',
        afterState: `state: under_review · claimed_by: ${reviewer}`,
      },
      successMsg: 'Claimed. No one else can decide this filing while you hold it.',
    })
  }

  const releaseClaim = async (filingId) => {
    const reviewer = activeRole?.who || 'Ana Villareal'
    const target = dataRef.current.filings.find((f) => f.id === filingId)
    if (!target) return
    const nextHistory = [
      ...target.history,
      {
        when: formatNowStamp(),
        who: `${reviewer} · Regional Office`,
        what: 'Released the claim',
        stateChange: 'Under review → Submitted',
        before: `State: under_review · claimed by: ${target.claimedBy || reviewer}`,
        after: 'State: submitted · claimed by: no one',
      },
    ]
    const res = await runMutation({
      optimistic: (prev) => ({
        ...prev,
        filings: prev.filings.map((f) =>
          f.id === filingId
            ? { ...f, state: 'submitted', claimedBy: '', history: nextHistory }
            : f,
        ),
      }),
      persist: () =>
        supabase
          .from('filings')
          .update({
            state: 'submitted',
            claimed_by: '',
            history: nextHistory,
            updated_at: new Date().toISOString(),
          })
          .eq('id', filingId),
      audit: {
        action: 'CLAIM_RELEASED',
        entityType: 'filing',
        entityId: filingId,
        summary: `${reviewer} released claim on ${target.scholarName}'s filing`,
        beforeState: `state: under_review · claimed_by: ${target.claimedBy || reviewer}`,
        afterState: 'state: submitted',
      },
      successMsg: 'Claim released. The filing is back in the queue.',
    })
    if (res.ok) navigate('regional-queue')
  }

  const nextWaitingFiling = (afterFilingId) =>
    dataRef.current.filings.find(
      (f) => f.state === 'submitted' && f.id !== afterFilingId,
    ) || null

  const goToNextFiling = (afterFilingId) => {
    const next = nextWaitingFiling(afterFilingId)
    if (next) navigate('regional-review', { filingId: next.id })
    else navigate('regional-queue')
    return next
  }

  const verifyFiling = async (filingId) => {
    const reviewer = activeRole?.who || 'Ana Villareal'
    const filingBefore = dataRef.current.filings.find((f) => f.id === filingId)
    if (!filingBefore) return
    const scholarBefore = dataRef.current.scholars.find(
      (sc) => sc.id === filingBefore.scholarId,
    )
    const todayShort = formatNowShort()
    const nextVersions = filingBefore.versions.map((v, idx) =>
      idx === filingBefore.versions.length - 1
        ? {
            ...v,
            state: 'verified',
            summary: `Filed ${filingBefore.filedDate} · Verified ${todayShort}`,
          }
        : v,
    )
    const nextHistory = [
      ...filingBefore.history,
      {
        when: formatNowStamp(),
        who: `${reviewer} · Regional Office`,
        what: 'Verified it',
        stateChange: 'Under review → Verified',
        before: `State: under_review · claimed by: ${reviewer}`,
        after: 'State: verified · claimed by: no one',
      },
    ]

    const scholarFilingsAfter = dataRef.current.filings
      .filter((f) => f.scholarId === filingBefore.scholarId && f.mandatory)
      .map((f) => (f.id === filingId ? { ...f, state: 'verified' } : f))
    const allVerified =
      scholarFilingsAfter.length > 0 &&
      scholarFilingsAfter.every((f) => f.state === 'verified')

    const res = await runMutation({
      silent: true,
      optimistic: (prev) => ({
        ...prev,
        filings: prev.filings.map((f) =>
          f.id === filingId
            ? {
                ...f,
                state: 'verified',
                claimedBy: '',
                verifiedDate: todayShort,
                versions: nextVersions,
                history: nextHistory,
              }
            : f,
        ),
        scholars: allVerified
          ? prev.scholars.map((s) =>
              s.id === filingBefore.scholarId ? { ...s, cleared: true } : s,
            )
          : prev.scholars,
      }),
      persist: async () => {
        const upFiling = await supabase
          .from('filings')
          .update({
            state: 'verified',
            claimed_by: '',
            verified_date: todayShort,
            versions: nextVersions,
            history: nextHistory,
            updated_at: new Date().toISOString(),
          })
          .eq('id', filingId)
        if (upFiling.error) return upFiling
        if (allVerified) {
          return supabase
            .from('scholars')
            .update({ cleared: true, updated_at: new Date().toISOString() })
            .eq('id', filingBefore.scholarId)
        }
        return upFiling
      },
      audit: {
        action: 'FILING_VERIFIED',
        entityType: 'filing',
        entityId: filingId,
        summary: `Verified ${filingBefore.scholarName}'s ${filingBefore.requirementKey} filing`,
        beforeState: `state: ${filingBefore.state}`,
        afterState: `state: verified${allVerified ? ' · scholar cleared' : ''}`,
      },
    })

    if (!res.ok) return
    const next = goToNextFiling(filingId)
    toast.success(
      next ? `Verified. Next: ${next.scholarName}.` : 'Verified. The queue is clear.',
      {
        description: 'You can undo this for a few seconds; after that it is final.',
        duration: 6000,
        action: {
          label: 'Undo',
          onClick: async () => {
            await runMutation({
              optimistic: (prev) => ({
                ...prev,
                filings: prev.filings.map((f) => (f.id === filingId ? filingBefore : f)),
                scholars: prev.scholars.map((sc) =>
                  scholarBefore && sc.id === scholarBefore.id ? scholarBefore : sc,
                ),
              }),
              persist: async () => {
                const r1 = await supabase
                  .from('filings')
                  .update({
                    state: filingBefore.state,
                    claimed_by: filingBefore.claimedBy,
                    verified_date: filingBefore.verifiedDate,
                    versions: filingBefore.versions,
                    history: filingBefore.history,
                  })
                  .eq('id', filingId)
                if (r1.error) return r1
                if (scholarBefore) {
                  return supabase
                    .from('scholars')
                    .update({ cleared: scholarBefore.cleared })
                    .eq('id', scholarBefore.id)
                }
                return r1
              },
              audit: {
                action: 'FILING_VERIFY_UNDONE',
                entityType: 'filing',
                entityId: filingId,
                summary: `Undid verification of ${filingBefore.scholarName}'s filing`,
                beforeState: 'state: verified',
                afterState: `state: ${filingBefore.state}`,
              },
              successMsg: 'Undone. The filing is back under your claim.',
            })
            navigate('regional-review', { filingId })
          },
        },
      },
    )
  }

  const returnFiling = async ({ filingId, reason, remarks }) => {
    const reviewer = activeRole?.who || 'Ana Villareal'
    const target = dataRef.current.filings.find((f) => f.id === filingId)
    if (!target) return
    const todayShort = formatNowShort()
    const nextVersions = target.versions.map((v, idx) =>
      idx === target.versions.length - 1
        ? {
            ...v,
            state: 'returned',
            summary: `Filed ${target.filedDate} · Returned ${todayShort}: ${reason.toLowerCase()}`,
          }
        : v,
    )
    const nextHistory = [
      ...target.history,
      {
        when: formatNowStamp(),
        who: `${reviewer} · Regional Office`,
        what: `Returned it: ${reason.toLowerCase()}`,
        stateChange: 'Under review → Returned',
        before: `State: under_review · claimed by: ${reviewer}`,
        after: `State: returned · claimed by: no one · reason: ${reason.toLowerCase()}`,
      },
    ]

    const res = await runMutation({
      silent: true,
      optimistic: (prev) => ({
        ...prev,
        filings: prev.filings.map((f) =>
          f.id === filingId
            ? {
                ...f,
                state: 'returned',
                claimedBy: '',
                returnReason: reason,
                returnRemarks: remarks,
                returnDate: todayShort,
                returnDateShort: todayShort,
                versions: nextVersions,
                history: nextHistory,
              }
            : f,
        ),
      }),
      persist: () =>
        supabase
          .from('filings')
          .update({
            state: 'returned',
            claimed_by: '',
            return_reason: reason,
            return_remarks: remarks,
            return_date: todayShort,
            return_date_short: todayShort,
            versions: nextVersions,
            history: nextHistory,
            updated_at: new Date().toISOString(),
          })
          .eq('id', filingId),
      audit: {
        action: 'FILING_RETURNED',
        entityType: 'filing',
        entityId: filingId,
        summary: `Returned ${target.scholarName}'s filing (${reason})`,
        beforeState: `state: ${target.state}`,
        afterState: `state: returned · reason: ${reason}`,
      },
    })
    if (!res.ok) return
    const next = goToNextFiling(filingId)
    showToast(
      next
        ? `Returned. The scholar sees the reason. Next: ${next.scholarName}.`
        : 'Returned. The scholar sees the reason. The queue is clear.',
    )
  }

  // ---- Coordinator actions ----
  const addTerm = async ({
    schoolId = session.schoolId || 'citu',
    name,
    type,
    dates,
    filingOpens,
  }) => {
    const id = `${schoolId}-${Date.now()}`
    const newTerm = {
      id,
      schoolId,
      name,
      type,
      dates,
      filingOpens: filingOpens || 'Not set',
      addedLabel: `Added today`,
      deadline: '',
      deadlineShort: 'Not set yet',
      daysLeftText: '',
      checklist: {
        reg: { enabled: false, mandatory: true },
        grades: { enabled: false, mandatory: true },
      },
    }
    return runMutation({
      optimistic: (prev) => ({ ...prev, terms: [...prev.terms, newTerm] }),
      persist: () =>
        supabase.from('terms').insert({
          id,
          school_id: schoolId,
          name,
          type,
          dates,
          filing_opens: newTerm.filingOpens,
          added_label: newTerm.addedLabel,
          deadline: '',
          deadline_short: 'Not set yet',
          days_left_text: '',
          checklist: newTerm.checklist,
        }),
      audit: {
        action: 'TERM_CREATED',
        entityType: 'term',
        entityId: id,
        summary: `Added academic term "${name}"`,
        afterState: `school: ${schoolId} · dates: ${dates}`,
      },
      successMsg: 'The term is saved to the calendar.',
    })
  }

  const saveRequirementNames = async (updatedNames) => {
    return runMutation({
      optimistic: (prev) => ({ ...prev, requirementNames: updatedNames }),
      persist: async () => {
        const rows = Object.values(updatedNames).map((item) => ({
          key: item.key,
          dost_name: item.dostName,
          school_name: item.schoolName,
          instructions: item.instructions || '',
          updated_at: new Date().toISOString(),
        }))
        return supabase.from('requirement_names').upsert(rows, { onConflict: 'key' })
      },
      audit: {
        action: 'REQUIREMENT_NAMES_UPDATED',
        entityType: 'requirement_names',
        entityId: session.schoolId || 'citu',
        summary: 'Updated school requirement names and instructions',
      },
      successMsg: 'Saved. Scholars see these names and instructions.',
    })
  }

  const uploadSchoolLogo = async (schoolId, file) => {
    if (!file) return { ok: false, error: 'Choose an image file first.' }
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
    const extOk = /\.(png|jpe?g|webp|svg)$/i.test(file.name)
    if (!allowed.includes(file.type) && !extOk) {
      const msg = 'Choose a PNG, JPG, WebP, or SVG logo.'
      toast.error(msg)
      return { ok: false, error: msg }
    }
    if (file.size > 5 * 1024 * 1024) {
      const msg = 'Logo exceeds 5 MB. Choose a smaller image.'
      toast.error(msg)
      return { ok: false, error: msg }
    }

    setSyncing(true)
    try {
      let nextLogoUrl = ''
      if (supabase) {
        nextLogoUrl = await uploadSchoolLogoFile({ schoolId, file })
      } else {
        nextLogoUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result || ''))
          reader.onerror = () => reject(new Error('Could not read the chosen image.'))
          reader.readAsDataURL(file)
        })
      }

      return await runMutation({
        optimistic: (prev) => ({
          ...prev,
          schools: prev.schools.map((s) =>
            s.id === schoolId ? { ...s, logoUrl: nextLogoUrl } : s,
          ),
        }),
        persist: () =>
          supabase
            .from('schools')
            .update({ logo_url: nextLogoUrl, updated_at: new Date().toISOString() })
            .eq('id', schoolId),
        audit: {
          action: 'SCHOOL_LOGO_UPDATED',
          entityType: 'school',
          entityId: schoolId,
          summary: `Uploaded a new school logo for ${schoolId}`,
          afterState: nextLogoUrl,
        },
        successMsg: 'School logo uploaded and saved.',
      })
    } catch (err) {
      const msg = friendlyError(err, 'Could not upload the school logo.')
      toast.error(msg)
      return { ok: false, error: msg }
    } finally {
      setSyncing(false)
    }
  }

  const savePortalSettings = async (schoolId, updates) => {
    return runMutation({
      optimistic: (prev) => ({
        ...prev,
        schools: prev.schools.map((s) => (s.id === schoolId ? { ...s, ...updates } : s)),
      }),
      persist: () =>
        supabase
          .from('schools')
          .update({
            primary_color: updates.primaryColor,
            accent_color: updates.accentColor,
            grading_lowest: updates.gradingLowest,
            grading_highest: updates.gradingHighest,
            higher_is_better: updates.higherIsBetter,
            passing_grade: updates.passingGrade,
            updated_at: new Date().toISOString(),
          })
          .eq('id', schoolId),
      audit: {
        action: 'PORTAL_SETTINGS_UPDATED',
        entityType: 'school',
        entityId: schoolId,
        summary: `Updated portal crest colors and grading scale for ${schoolId}`,
      },
      successMsg: 'Saved. School grading scale and crest settings updated.',
    })
  }

  const matchRemittance = async (remittanceId) => {
    return runMutation({
      optimistic: (prev) => ({
        ...prev,
        remittances: prev.remittances.map((r) =>
          r.id === remittanceId ? { ...r, status: 'received', disputeReason: '' } : r,
        ),
      }),
      persist: () =>
        supabase
          .from('remittances')
          .update({
            status: 'received',
            dispute_reason: '',
            updated_at: new Date().toISOString(),
          })
          .eq('id', remittanceId),
      audit: {
        action: 'REMITTANCE_MATCHED',
        entityType: 'remittance',
        entityId: remittanceId,
        summary: `Confirmed remittance ${remittanceId} matches school billing`,
        beforeState: 'status: sent',
        afterState: 'status: received',
      },
      successMsg: 'Matched. You can now credit scholars on this remittance.',
    })
  }

  const disputeRemittance = async ({ remittanceId, reason }) => {
    const todayShort = formatNowShort()
    return runMutation({
      optimistic: (prev) => ({
        ...prev,
        remittances: prev.remittances.map((r) =>
          r.id === remittanceId
            ? { ...r, status: 'disputed', disputeDate: todayShort, disputeReason: reason }
            : r,
        ),
      }),
      persist: () =>
        supabase
          .from('remittances')
          .update({
            status: 'disputed',
            dispute_date: todayShort,
            dispute_reason: reason,
            updated_at: new Date().toISOString(),
          })
          .eq('id', remittanceId),
      audit: {
        action: 'REMITTANCE_DISPUTED',
        entityType: 'remittance',
        entityId: remittanceId,
        summary: `Disputed remittance ${remittanceId}`,
        beforeState: 'status: sent',
        afterState: `status: disputed · reason: ${reason}`,
      },
      successMsg: 'Disputed. DOST-VII sees your reason and corrects the remittance.',
    })
  }

  const creditRemittanceScholars = async ({
    remittanceId,
    scholarIds,
    scholarMeta = [],
    allRemaining,
  }) => {
    const remittanceBefore = dataRef.current.remittances.find(
      (r) => r.id === remittanceId,
    )
    if (!remittanceBefore) return
    const todayShort = formatNowShort()
    const existingIds = new Set(remittanceBefore.scholars.map((s) => s.id))
    const mergedBefore = [
      ...remittanceBefore.scholars,
      ...scholarMeta
        .filter((m) => scholarIds.includes(m.id) && !existingIds.has(m.id))
        .map((m) => ({
          id: m.id,
          name: m.name,
          scholarNumber: m.scholarNumber,
          creditedDate: '',
          ...(m.amount ? { amount: m.amount } : {}),
        })),
    ]
    const nextScholars = mergedBefore.map((s) => {
      if (s.creditedDate) return s
      if (allRemaining || scholarIds.includes(s.id)) {
        return { ...s, creditedDate: todayShort }
      }
      return s
    })
    const newlyCreditedRows = nextScholars.filter((s) => {
      const prev = remittanceBefore.scholars.find((p) => p.id === s.id)
      return s.creditedDate && (!prev || !prev.creditedDate)
    })
    const newlyCredited = newlyCreditedRows.length
    const nextTotal = allRemaining
      ? remittanceBefore.scholarCount
      : Math.min(
          remittanceBefore.scholarCount,
          remittanceBefore.creditedTotalBase + newlyCredited,
        )
    const settled = allRemaining || nextTotal >= remittanceBefore.scholarCount
    const nextStatus = settled ? 'settled' : 'received'

    if (!allRemaining && newlyCredited === 0) {
      showToast('Nothing new to credit.', 'info')
      return
    }

    const res = await runMutation({
      silent: !allRemaining,
      optimistic: (prev) => ({
        ...prev,
        remittances: prev.remittances.map((r) =>
          r.id === remittanceId
            ? {
                ...r,
                scholars: nextScholars,
                creditedTotalBase: nextTotal,
                status: nextStatus,
              }
            : r,
        ),
      }),
      persist: () =>
        supabase
          .from('remittances')
          .update({
            scholars: nextScholars,
            credited_total_base: nextTotal,
            status: nextStatus,
            updated_at: new Date().toISOString(),
          })
          .eq('id', remittanceId),
      audit: {
        action: 'REMITTANCE_CREDITED',
        entityType: 'remittance',
        entityId: remittanceId,
        summary: allRemaining
          ? `Settled all remaining scholars on ${remittanceBefore.number}`
          : `Credited ${newlyCredited} scholar(s) on ${remittanceBefore.number}`,
        beforeState: `credited: ${remittanceBefore.creditedTotalBase}`,
        afterState: `credited: ${nextTotal} · status: ${nextStatus}`,
      },
      successMsg: 'Everyone on the list is credited. The remittance is settled.',
    })

    if (!res.ok || allRemaining) return
    const names = newlyCreditedRows.map((s) => s.name)
    const list =
      names.length > 1
        ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
        : names[0]
    toast.success(
      `Credited: ${list}. ${names.length === 1 ? 'They see' : 'Each sees'} "${remittanceBefore.schoolName} credited it to your account" today.`,
      {
        duration: 6000,
        action: {
          label: 'Undo',
          onClick: () =>
            runMutation({
              optimistic: (prev) => ({
                ...prev,
                remittances: prev.remittances.map((r) =>
                  r.id === remittanceId ? remittanceBefore : r,
                ),
              }),
              persist: () =>
                supabase
                  .from('remittances')
                  .update({
                    scholars: remittanceBefore.scholars,
                    credited_total_base: remittanceBefore.creditedTotalBase,
                    status: remittanceBefore.status,
                  })
                  .eq('id', remittanceId),
              successMsg: 'Undone. Those scholars are not credited.',
            }),
        },
      },
    )
  }

  // ---- Regional setup, batches, remittances, proposals, schools, accounts, transfers ----
  const saveTermSetup = async ({ termId, checklist, deadline }) => {
    const deadlineShort = deadline
      ? deadlineShortText(longToIso(deadline))
      : 'no deadline set'
    const daysLeftText = deadline ? countdownText(longToIso(deadline)) : ''
    return runMutation({
      optimistic: (prev) => ({
        ...prev,
        terms: prev.terms.map((t) =>
          t.id === termId
            ? { ...t, checklist, deadline, deadlineShort, daysLeftText }
            : t,
        ),
      }),
      persist: () =>
        supabase
          .from('terms')
          .update({
            checklist,
            deadline,
            deadline_short: deadlineShort,
            days_left_text: daysLeftText,
            updated_at: new Date().toISOString(),
          })
          .eq('id', termId),
      audit: {
        action: 'TERM_SETUP_SAVED',
        entityType: 'term',
        entityId: termId,
        summary: `Updated checklist and deadline (${deadline || 'none'}) for term ${termId}`,
      },
      successMsg: 'Saved. Scholars see the checklist, with the countdown.',
    })
  }

  const startNewBatch = async () => {
    const region = session.regionCode || 'DOST-VII'
    const regNum = region.replace(/^DOST-/, '') || 'VII'
    const prefix = `${regNum}-2026-`
    const highest = dataRef.current.releaseBatches
      .filter((b) => b.id.startsWith(prefix))
      .map((b) => Number(b.id.slice(prefix.length)) || 0)
      .reduce((max, n) => Math.max(max, n), 0)
    const newId = `${prefix}${String(highest + 1).padStart(3, '0')}`
    const newBatch = {
      id: newId,
      region,
      term: '1st Semester, AY 2026–2027',
      startedMeta: `started ${formatNowShort()} by ${activeRole?.who || 'Regional Office'}`,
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
    }
    const res = await runMutation({
      optimistic: (prev) => ({
        ...prev,
        releaseBatches: [newBatch, ...prev.releaseBatches],
      }),
      persist: () =>
        supabase.from('release_batches').insert({
          id: newBatch.id,
          region: newBatch.region,
          term: newBatch.term,
          started_meta: newBatch.startedMeta,
          status: 'draft',
          total_count: 0,
          benefits: newBatch.benefits,
          scholars: [],
          taken_off: [],
        }),
      audit: {
        action: 'BATCH_CREATED',
        entityType: 'release_batch',
        entityId: newId,
        summary: `Started draft release batch ${newId}`,
      },
      successMsg: `Started draft ${newId}. Add the cleared scholars it pays.`,
    })
    return res.ok ? newId : null
  }

  const updateBatch = async (
    batchId,
    updater,
    { silent = true, successMsg, audit } = {},
  ) => {
    const current = dataRef.current.releaseBatches.find((b) => b.id === batchId)
    if (!current) return { ok: false }
    const next =
      typeof updater === 'function' ? updater(current) : { ...current, ...updater }
    return runMutation({
      silent,
      optimistic: (prev) => ({
        ...prev,
        releaseBatches: prev.releaseBatches.map((b) => (b.id === batchId ? next : b)),
      }),
      persist: () =>
        supabase
          .from('release_batches')
          .update({
            status: next.status,
            sent_date: next.sentDate || '',
            approved_date: next.approvedDate || '',
            approved_by: next.approvedBy || '',
            released_date: next.releasedDate || '',
            total_count: next.totalCount,
            benefits: next.benefits,
            return_reason: next.returnReason || '',
            scholars: next.scholars,
            taken_off: next.takenOff,
            updated_at: new Date().toISOString(),
          })
          .eq('id', batchId),
      audit,
      successMsg,
    })
  }

  const sendBatchToCentral = (batchId, isResend = false) =>
    updateBatch(
      batchId,
      (b) => ({ ...b, status: 'sent', sentDate: formatNowShort(), returnReason: '' }),
      {
        silent: false,
        successMsg: isResend
          ? 'Sent to Central Office again.'
          : 'Sent to Central Office.',
        audit: {
          action: 'BATCH_SENT',
          entityType: 'release_batch',
          entityId: batchId,
          summary: `Sent release batch ${batchId} to Central Office`,
          afterState: 'status: sent',
        },
      },
    )

  const takeOffBatchScholar = ({ batchId, scholarId, reason }) =>
    updateBatch(
      batchId,
      (b) => {
        const target = b.scholars.find((s) => s.id === scholarId)
        if (!target) return b
        return {
          ...b,
          totalCount: Math.max(0, b.totalCount - 1),
          scholars: b.scholars.filter((s) => s.id !== scholarId),
          takenOff: [
            ...b.takenOff,
            { name: target.name, school: target.school, when: formatNowShort(), reason },
          ],
        }
      },
      {
        silent: false,
        successMsg:
          'Taken off this batch. The scholar moves to a later batch, and loses nothing.',
        audit: {
          action: 'BATCH_SCHOLAR_TAKEN_OFF',
          entityType: 'release_batch',
          entityId: batchId,
          summary: `Removed scholar ${scholarId} from draft batch ${batchId}`,
          afterState: `reason: ${reason}`,
        },
      },
    )

  const addScholarToBatch = ({ batchId, scholar }) =>
    updateBatch(
      batchId,
      (b) => {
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
      },
      {
        silent: false,
        successMsg: `Added ${scholar.name} to batch.`,
        audit: {
          action: 'BATCH_SCHOLAR_ADDED',
          entityType: 'release_batch',
          entityId: batchId,
          summary: `Added ${scholar.name} to batch ${batchId}`,
        },
      },
    )

  const recordNewRemittance = async ({
    schoolId,
    term,
    number,
    amount,
    proofLabel,
    scholarIds = [],
    scholarCount,
  }) => {
    const trimmedNumber = String(number || '').trim()
    const trimmedProof = String(proofLabel || '').trim()
    const chosenRows = dataRef.current.scholars
      .filter((s) => s.schoolId === schoolId && scholarIds.includes(s.id))
      .map((s) => ({
        id: s.id,
        name: s.name,
        scholarNumber: s.scholarNumber,
        creditedDate: '',
      }))
    const effectiveCount = scholarCount ?? chosenRows.length
    if (!trimmedNumber || !trimmedProof || effectiveCount <= 0) {
      showToast(
        'Enter the check or LDDAP number, attach proof, and choose at least one scholar before sending.',
        'error',
      )
      return { ok: false }
    }
    const school = dataRef.current.schools.find((s) => s.id === schoolId)
    const id = trimmedNumber.replace(/[^0-9-]/g, '') || `rem-${Date.now()}`
    const newRem = {
      id,
      number: trimmedNumber,
      schoolId,
      schoolName: school ? school.short : schoolId,
      term,
      sentDate: formatNowShort(),
      amount,
      scholarCount: effectiveCount,
      proofLabel: trimmedProof,
      status: 'sent',
      disputeReason: '',
      scholars: chosenRows,
      creditedTotalBase: 0,
    }
    return runMutation({
      optimistic: (prev) => ({ ...prev, remittances: [newRem, ...prev.remittances] }),
      persist: () =>
        supabase.from('remittances').insert({
          id: newRem.id,
          number: newRem.number,
          school_id: newRem.schoolId,
          school_name: newRem.schoolName,
          term: newRem.term,
          sent_date: newRem.sentDate,
          amount: newRem.amount,
          scholar_count: newRem.scholarCount,
          proof_label: newRem.proofLabel,
          status: 'sent',
          scholars: newRem.scholars,
          credited_total_base: 0,
        }),
      audit: {
        action: 'REMITTANCE_SENT',
        entityType: 'remittance',
        entityId: id,
        summary: `Sent tuition remittance ${number} (${amount}) to ${newRem.schoolName}`,
      },
      successMsg: `Sent to ${newRem.schoolName}. Its coordinator checks it against the school's records.`,
    })
  }

  const resendDisputedRemittance = async ({
    remittanceId,
    number,
    amount,
    proofLabel,
  }) => {
    const cur = dataRef.current.remittances.find((r) => r.id === remittanceId)
    return runMutation({
      optimistic: (prev) => ({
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
      }),
      persist: () =>
        supabase
          .from('remittances')
          .update({
            number,
            amount,
            proof_label: proofLabel || cur?.proofLabel || '',
            status: 'sent',
            dispute_reason: '',
            updated_at: new Date().toISOString(),
          })
          .eq('id', remittanceId),
      audit: {
        action: 'REMITTANCE_CORRECTED',
        entityType: 'remittance',
        entityId: remittanceId,
        summary: `Resent corrected remittance ${number} (${amount})`,
        beforeState: 'status: disputed',
        afterState: 'status: sent',
      },
      successMsg: 'Corrected remittance sent back to the school.',
    })
  }

  const submitProposal = async ({ kind, target, change, reason }) => {
    const id = `p-${Date.now()}`
    const region = session.regionCode || 'DOST-VII'
    const newProposal = {
      id,
      title: `${target.split('·')[0].trim()}: ${change}`,
      region,
      proposedBy: `${activeRole?.who || 'Ana Villareal'}, ${region}`,
      sentDate: formatNowShort(),
      kind,
      target,
      change,
      reason,
      status: 'pending',
      decisionReason: '',
      decisionDate: '',
    }
    return runMutation({
      optimistic: (prev) => ({ ...prev, proposals: [newProposal, ...prev.proposals] }),
      persist: () =>
        supabase.from('proposals').insert({
          id: newProposal.id,
          title: newProposal.title,
          region: newProposal.region,
          proposed_by: newProposal.proposedBy,
          sent_date: newProposal.sentDate,
          kind: newProposal.kind,
          target: newProposal.target,
          change: newProposal.change,
          reason: newProposal.reason,
          status: 'pending',
        }),
      audit: {
        action: 'PROPOSAL_SUBMITTED',
        entityType: 'proposal',
        entityId: id,
        summary: `Submitted benefit proposal: ${newProposal.title}`,
      },
      successMsg: 'Sent. Nothing changes until Central Office approves it.',
    })
  }

  const createSchool = async ({ name, short, code, portalAddress }) => {
    const id = code.toLowerCase().replace(/[^a-z0-9]/g, '') || `sch-${Date.now()}`
    const region = session.regionCode || 'DOST-VII'
    const newSchool = {
      id,
      name,
      short: short || name,
      code: code.toUpperCase(),
      region,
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
    }
    return runMutation({
      optimistic: (prev) => ({ ...prev, schools: [...prev.schools, newSchool] }),
      persist: () =>
        supabase.from('schools').insert({
          id: newSchool.id,
          name: newSchool.name,
          short: newSchool.short,
          code: newSchool.code,
          region: newSchool.region,
          portal_address: newSchool.portalAddress,
        }),
      audit: {
        action: 'SCHOOL_CREATED',
        entityType: 'school',
        entityId: id,
        summary: `Created school ${newSchool.name} (${newSchool.code}) in ${region}`,
      },
      successMsg: `The school is created in ${region}.`,
    })
  }

  // Real Supabase Auth + Profile + Scholar provisioning!
  const addScholarAccount = async (form) => {
    const school = dataRef.current.schools.find(
      (s) => s.short === form.school || s.id === form.school,
    )
    const schoolId = school ? school.id : 'citu'
    const schoolShort = school ? school.short : form.school
    const password = form.password || SEED_PASSWORD
    const scholarId = `s-${Date.now()}`

    const activeTerm =
      dataRef.current.terms.find(
        (t) =>
          t.schoolId === schoolId &&
          (t.checklist?.reg?.enabled || t.checklist?.grades?.enabled),
      ) || dataRef.current.terms.find((t) => t.schoolId === schoolId)

    const initialFilings = activeTerm
      ? ['reg', 'grades']
          .filter((reqKey) => {
            const cfg = activeTerm.checklist?.[reqKey]
            return !cfg || cfg.enabled
          })
          .map((reqKey) => ({
            id: `f-${scholarId}-${activeTerm.id}-${reqKey}`,
            scholarId,
            scholarName: form.name,
            scholarNumber: form.scholarNumber,
            schoolId,
            schoolName: schoolShort,
            term: activeTerm.name,
            requirementKey: reqKey,
            mandatory: activeTerm.checklist?.[reqKey]?.mandatory ?? true,
            state: 'not_started',
            claimedBy: '',
            filedDate: '',
            verifiedDate: '',
            deadlineLabel: activeTerm.deadlineShort || activeTerm.deadline || '',
            cleared: false,
            docKind: reqKey === 'grades' ? 'grades' : 'registration',
            fileName: '',
            fileSize: '',
            storagePath: '',
            returnReason: '',
            returnRemarks: '',
            returnDate: '',
            returnDateShort: '',
            gradeLines: [],
            versions: [],
            history: [],
          }))
      : []

    setSyncing(true)
    try {
      let profileId = null
      if (supabase) {
        const { data: uid, error: rpcErr } = await supabase.rpc(
          'provision_user_account',
          {
            p_email: form.email,
            p_password: password,
            p_full_name: form.name,
            p_role: 'scholar',
            p_region_code: session.regionCode || 'DOST-VII',
            p_school_id: schoolId,
          },
        )
        if (rpcErr) throw rpcErr
        profileId = uid

        const { error: insErr } = await supabase.from('scholars').insert({
          id: scholarId,
          profile_id: profileId,
          name: form.name,
          email: form.email.trim().toLowerCase(),
          scholar_number: form.scholarNumber,
          school_id: schoolId,
          school: schoolShort,
          award_year: form.awardYear,
          year_level: form.yearLevel,
          programme: form.programme,
          scholarship_type: form.scholarshipType,
          signed_in: false,
          cleared: false,
          active: true,
        })
        if (insErr) throw insErr

        if (initialFilings.length > 0) {
          const { error: filingsErr } = await supabase.from('filings').insert(
            initialFilings.map((f) => ({
              id: f.id,
              scholar_id: f.scholarId,
              scholar_name: f.scholarName,
              scholar_number: f.scholarNumber,
              school_id: f.schoolId,
              school_name: f.schoolName,
              term: f.term,
              requirement_key: f.requirementKey,
              mandatory: f.mandatory,
              state: f.state,
              claimed_by: '',
              filed_date: '',
              verified_date: '',
              deadline_label: f.deadlineLabel,
              cleared: false,
              doc_kind: f.docKind,
              file_name: '',
              file_size: '',
              storage_path: '',
              return_reason: '',
              return_remarks: '',
              return_date: '',
              return_date_short: '',
              grade_lines: [],
              versions: [],
              history: [],
            })),
          )
          if (filingsErr) {
            console.warn('[filings] failed to seed initial filings:', filingsErr.message)
          }
        }

        await logAudit({
          actorId: session.userId,
          actorName: activeRole?.who || 'Regional Office',
          actorRole: session.roleId || 'regional',
          action: 'SCHOLAR_PROVISIONED',
          entityType: 'scholar',
          entityId: form.email.trim().toLowerCase(),
          summary: `Provisioned Scholar login & record for ${form.name} (${schoolShort})`,
          afterState: `role: scholar · school: ${schoolShort}`,
        })
      }

      setData((prev) => ({
        ...prev,
        scholars: [
          {
            id: scholarId,
            profileId,
            name: form.name,
            email: form.email.trim().toLowerCase(),
            scholarNumber: form.scholarNumber,
            schoolId,
            school: schoolShort,
            awardYear: form.awardYear,
            yearLevel: form.yearLevel,
            programme: form.programme,
            scholarshipType: form.scholarshipType,
            signedIn: false,
            cleared: false,
            active: true,
          },
          ...prev.scholars,
        ],
        filings: [...prev.filings, ...initialFilings],
      }))
      toast.success(
        `Account created for ${form.name}. They can sign in now with password ${password}.`,
      )
      return { ok: true }
    } catch (err) {
      const msg = friendlyError(err, 'Could not create scholar account.')
      toast.error(msg)
      return { ok: false, error: msg }
    } finally {
      setSyncing(false)
    }
  }

  const addCoordinatorAccount = async ({
    email,
    name,
    school,
    password = SEED_PASSWORD,
  }) => {
    const sch = dataRef.current.schools.find(
      (s) => s.short === school || s.name === school,
    )
    const schoolId = sch ? sch.id : 'citu'
    setSyncing(true)
    try {
      let profileId = null
      if (supabase) {
        const { data: uid, error: rpcErr } = await supabase.rpc(
          'provision_user_account',
          {
            p_email: email,
            p_password: password,
            p_full_name: name,
            p_role: 'coordinator',
            p_region_code: session.regionCode || 'DOST-VII',
            p_school_id: schoolId,
          },
        )
        if (rpcErr) throw rpcErr
        profileId = uid
        await supabase.from('schools').update({ coordinator: name }).eq('id', schoolId)
        await logAudit({
          actorId: session.userId,
          actorName: activeRole?.who || 'Regional Office',
          actorRole: session.roleId || 'regional',
          action: 'COORDINATOR_PROVISIONED',
          entityType: 'profile',
          entityId: email.trim().toLowerCase(),
          summary: `Provisioned School Coordinator account for ${name} (${school})`,
          afterState: `role: coordinator · school: ${school}`,
        })
      }
      setData((prev) => ({
        ...prev,
        coordinators: [
          ...prev.coordinators,
          {
            id: profileId || `coord-${Date.now()}`,
            email: email.trim().toLowerCase(),
            name,
            school,
            schoolId,
            signedIn: false,
            active: true,
          },
        ],
        schools: prev.schools.map((s) =>
          s.id === schoolId ? { ...s, coordinator: name } : s,
        ),
      }))
      toast.success(
        `Coordinator account created for ${name}. They can sign in now with password ${password}.`,
      )
      return { ok: true }
    } catch (err) {
      const msg = friendlyError(err, 'Could not create coordinator account.')
      toast.error(msg)
      return { ok: false, error: msg }
    } finally {
      setSyncing(false)
    }
  }

  const recordTransfer = async ({ scholarId, newSchool, date }) => {
    const target = dataRef.current.scholars.find((s) => s.id === scholarId)
    const oldSchool = target ? target.school : 'Mabini State College'
    const newSch = dataRef.current.schools.find(
      (s) => s.short === newSchool || s.name === newSchool,
    )
    const nextSchoolShort = newSch ? newSch.short : newSchool
    const nextSchoolId = newSch ? newSch.id : target?.schoolId
    const detail = `${oldSchool} to ${nextSchoolShort} · ${date}`
    return runMutation({
      optimistic: (prev) => ({
        ...prev,
        scholars: prev.scholars.map((s) =>
          s.id === scholarId
            ? { ...s, school: nextSchoolShort, schoolId: nextSchoolId }
            : s,
        ),
        transfers: [
          { scholar: target ? target.name : 'Scholar', detail },
          ...prev.transfers,
        ],
      }),
      persist: async () => {
        const r1 = await supabase
          .from('scholars')
          .update({
            school: nextSchoolShort,
            school_id: nextSchoolId,
            updated_at: new Date().toISOString(),
          })
          .eq('id', scholarId)
        if (r1.error) return r1
        return supabase
          .from('transfers')
          .insert({ scholar: target ? target.name : 'Scholar', detail })
      },
      audit: {
        action: 'SCHOLAR_TRANSFERRED',
        entityType: 'scholar',
        entityId: scholarId,
        summary: `Recorded transfer for ${target?.name || scholarId}: ${detail}`,
        beforeState: `school: ${oldSchool}`,
        afterState: `school: ${nextSchoolShort}`,
      },
      successMsg: 'Recorded. The scholar files at the new school from the next term.',
    })
  }

  // ---- Central Office actions ----
  const removeBatchScholarCentral = ({ batchId, scholarId, scholarRow, reason }) => {
    const reviewer = activeRole?.who || 'Paolo Reyes'
    return updateBatch(
      batchId,
      (b) => {
        const target = b.scholars.find((s) => s.id === scholarId)
        if (target?.removed) return b
        const removeNote = `removed ${formatNowShort()} by ${reviewer}: “${reason}”`
        const nextScholars = target
          ? b.scholars.map((s) =>
              s.id === scholarId ? { ...s, removed: true, removeReason: removeNote } : s,
            )
          : scholarRow
            ? [
                ...b.scholars,
                {
                  id: scholarRow.id,
                  name: scholarRow.name,
                  school: scholarRow.school,
                  scholarNumber: scholarRow.scholarNumber,
                  amount: scholarRow.amount,
                  removed: true,
                  removeReason: removeNote,
                },
              ]
            : b.scholars
        return {
          ...b,
          totalCount: Math.max(0, b.totalCount - 1),
          scholars: nextScholars,
        }
      },
      {
        silent: false,
        successMsg: 'Removed. The scholar sees why, and moves to a later batch.',
        audit: {
          action: 'BATCH_SCHOLAR_REMOVED',
          entityType: 'release_batch',
          entityId: batchId,
          summary: `Removed scholar ${scholarRow?.name || scholarId} from batch ${batchId}`,
          afterState: `reason: ${reason}`,
        },
      },
    )
  }

  const approveBatchCentral = (batchId) => {
    const reviewer = activeRole?.who || 'Paolo Reyes'
    return updateBatch(
      batchId,
      (b) => ({
        ...b,
        status: 'approved',
        approvedDate: formatNowShort(),
        approvedBy: reviewer,
      }),
      {
        silent: false,
        successMsg: 'Batch approved. Record the release once funds go out.',
        audit: {
          action: 'BATCH_APPROVED',
          entityType: 'release_batch',
          entityId: batchId,
          summary: `Approved release batch ${batchId}`,
          beforeState: 'status: sent',
          afterState: 'status: approved',
        },
      },
    )
  }

  const returnBatchCentral = async ({ batchId, reason }) => {
    const region =
      dataRef.current.releaseBatches.find((b) => b.id === batchId)?.region ||
      'the Regional Office'
    const res = await updateBatch(
      batchId,
      (b) => ({ ...b, status: 'returned', returnReason: reason }),
      {
        silent: false,
        successMsg: `Returned to ${region}, with your reason.`,
        audit: {
          action: 'BATCH_RETURNED',
          entityType: 'release_batch',
          entityId: batchId,
          summary: `Returned release batch ${batchId} to ${region}`,
          beforeState: 'status: sent',
          afterState: `status: returned · reason: ${reason}`,
        },
      },
    )
    if (res.ok) navigate('central-batches')
  }

  const releaseBatchCentral = ({ batchId, releasedDate, releaseRef = '' }) => {
    const dateLabel = releasedDate || formatNowShort()
    const cleanRef = String(releaseRef || '').trim()
    return updateBatch(
      batchId,
      (b) => ({
        ...b,
        status: 'released',
        releasedDate: dateLabel,
        releaseRef: cleanRef,
      }),
      {
        silent: false,
        successMsg: cleanRef
          ? `The release is recorded: ${dateLabel} (${cleanRef}).`
          : `The release is recorded: ${dateLabel}.`,
        audit: {
          action: 'BATCH_RELEASED',
          entityType: 'release_batch',
          entityId: batchId,
          summary: cleanRef
            ? `Recorded stipend release for batch ${batchId} (${dateLabel} · ${cleanRef})`
            : `Recorded stipend release for batch ${batchId} (${dateLabel})`,
          beforeState: 'status: approved',
          afterState: cleanRef
            ? `status: released · date: ${dateLabel} · ref: ${cleanRef}`
            : `status: released · date: ${dateLabel}`,
        },
      },
    )
  }

  const saveBenefit = async ({ benefitName, ceiling, frequency }) => {
    const target = dataRef.current.benefits.find((b) => b.name === benefitName)
    return runMutation({
      optimistic: (prev) => ({
        ...prev,
        benefits: prev.benefits.map((b) =>
          b.name === benefitName ? { ...b, ceiling, frequency } : b,
        ),
      }),
      persist: () =>
        supabase
          .from('benefits')
          .update({ ceiling, frequency, updated_at: new Date().toISOString() })
          .eq('name', benefitName),
      audit: {
        action: 'BENEFIT_UPDATED',
        entityType: 'benefit',
        entityId: target?.id || benefitName,
        summary: `Updated ${benefitName} ceiling to ${ceiling} (${frequency})`,
        beforeState: target ? `${target.ceiling} · ${target.frequency}` : '',
        afterState: `${ceiling} · ${frequency}`,
      },
      successMsg: 'Saved, with your reason. It takes effect at once.',
    })
  }

  const addBenefitRule = async ({ awardYear, scholarshipType, benefitName, detail }) => {
    const id = `r-${Date.now()}`
    const title = `Award year ${awardYear} · ${scholarshipType}`
    const summary = `${benefitName}: ${detail || 'Applied to matching scholars'}`
    return runMutation({
      optimistic: (prev) => ({
        ...prev,
        benefitRules: [{ id, title, summary }, ...prev.benefitRules],
      }),
      persist: () => supabase.from('benefit_rules').insert({ id, title, summary }),
      audit: {
        action: 'BENEFIT_RULE_ADDED',
        entityType: 'benefit_rule',
        entityId: id,
        summary: `Added benefit rule "${title}"`,
      },
      successMsg: 'Saved. Scholars who match the rule get the benefit.',
    })
  }

  const changeScholarBenefit = async ({ mode, benefitName, reason }) => {
    const reviewer = activeRole?.who || 'Paolo Reyes'
    const current = dataRef.current.scholarBenefits
    const next =
      mode === 'add'
        ? {
            ...current,
            overrides: [
              ...current.overrides,
              {
                id: `ov-${Date.now()}`,
                name: benefitName,
                note: `${formatNowShort()}, ${reviewer}: “${reason}”`,
              },
            ],
          }
        : {
            ...current,
            fromRule: current.fromRule.filter((n) => n !== benefitName),
            overrides: current.overrides.filter((o) => o.name !== benefitName),
          }

    return runMutation({
      optimistic: (prev) => ({ ...prev, scholarBenefits: next }),
      persist: () =>
        supabase
          .from('scholar_benefit_overrides')
          .update({
            from_rule: next.fromRule,
            overrides: next.overrides,
            updated_at: new Date().toISOString(),
          })
          .eq('id', current.id || 's-nico'),
      audit: {
        action: 'SCHOLAR_BENEFIT_OVERRIDE',
        entityType: 'scholar_benefit',
        entityId: current.id || 's-nico',
        summary: `${mode === 'add' ? 'Added' : 'Removed'} ${benefitName} for ${current.scholarName}`,
        afterState: `reason: ${reason}`,
      },
      successMsg: 'Saved, with your reason. It takes effect at once.',
    })
  }

  const approveProposal = async (proposalId) => {
    const todayShort = formatNowShort()
    return runMutation({
      optimistic: (prev) => ({
        ...prev,
        proposals: prev.proposals.map((p) =>
          p.id === proposalId
            ? { ...p, status: 'approved', decisionDate: todayShort }
            : p,
        ),
      }),
      persist: () =>
        supabase
          .from('proposals')
          .update({
            status: 'approved',
            decision_date: todayShort,
            updated_at: new Date().toISOString(),
          })
          .eq('id', proposalId),
      audit: {
        action: 'PROPOSAL_APPROVED',
        entityType: 'proposal',
        entityId: proposalId,
        summary: `Approved regional proposal ${proposalId}`,
        beforeState: 'status: pending',
        afterState: 'status: approved',
      },
      successMsg: 'Approved. The change takes effect now.',
    })
  }

  const rejectProposal = async ({ proposalId, reason }) => {
    const todayShort = formatNowShort()
    return runMutation({
      optimistic: (prev) => ({
        ...prev,
        proposals: prev.proposals.map((p) =>
          p.id === proposalId
            ? {
                ...p,
                status: 'rejected',
                decisionReason: reason,
                decisionDate: todayShort,
              }
            : p,
        ),
      }),
      persist: () =>
        supabase
          .from('proposals')
          .update({
            status: 'rejected',
            decision_reason: reason,
            decision_date: todayShort,
            updated_at: new Date().toISOString(),
          })
          .eq('id', proposalId),
      audit: {
        action: 'PROPOSAL_REJECTED',
        entityType: 'proposal',
        entityId: proposalId,
        summary: `Rejected regional proposal ${proposalId}`,
        beforeState: 'status: pending',
        afterState: `status: rejected · reason: ${reason}`,
      },
      successMsg: 'Rejected. The Regional Office sees your reason.',
    })
  }

  const saveThresholds = async (thresholdsById) => {
    return runMutation({
      optimistic: (prev) => ({
        ...prev,
        schools: prev.schools.map((s) =>
          thresholdsById[s.id] !== undefined
            ? { ...s, threshold: thresholdsById[s.id] }
            : s,
        ),
      }),
      persist: async () => {
        const entries = Object.entries(thresholdsById)
        for (const [id, threshold] of entries) {
          const r = await supabase
            .from('schools')
            .update({ threshold, updated_at: new Date().toISOString() })
            .eq('id', id)
          if (r.error) return r
        }
        return { error: null }
      },
      audit: {
        action: 'THRESHOLDS_UPDATED',
        entityType: 'school',
        entityId: Object.keys(thresholdsById).join(','),
        summary: 'Updated §VII.A academic grade thresholds',
      },
      successMsg: "Saved. Scholars see whether their term's average meets it.",
    })
  }

  // ---- Admin actions (Real Auth Provisioning + Full Lifecycle) ----
  const createStaffAccount = async ({
    email,
    name,
    role,
    region,
    password = SEED_PASSWORD,
  }) => {
    const roleCode = role === 'Central Office' ? 'central' : 'regional'
    const regionVal = roleCode === 'central' ? 'Every region' : region
    setSyncing(true)
    try {
      let profileId = null
      if (supabase) {
        const { data: uid, error: rpcErr } = await supabase.rpc(
          'provision_user_account',
          {
            p_email: email,
            p_password: password,
            p_full_name: name,
            p_role: roleCode,
            p_region_code: regionVal,
            p_school_id: null,
          },
        )
        if (rpcErr) throw rpcErr
        profileId = uid
        const auditEntry = await logAudit({
          actorId: session.userId,
          actorName: activeRole?.who || 'System Administrator',
          actorRole: 'admin',
          action: 'ACCOUNT_PROVISIONED',
          entityType: 'profile',
          entityId: email.trim().toLowerCase(),
          summary: `Provisioned ${role} account for ${name} (${regionVal})`,
          afterState: `role: ${roleCode} · active: true`,
        })
        if (auditEntry) {
          setData((prev) => ({
            ...prev,
            auditLogs: [auditEntry, ...(prev.auditLogs || [])],
          }))
        }
      }

      setData((prev) => ({
        ...prev,
        staffAccounts: [
          ...prev.staffAccounts,
          {
            id: profileId || `staff-${Date.now()}`,
            email: email.trim().toLowerCase(),
            name,
            role,
            roleCode,
            region: regionVal,
            signedIn: false,
            active: true,
          },
        ],
      }))
      toast.success(
        `Staff account created for ${name}. They can sign in now with password ${password}.`,
      )
      return { ok: true }
    } catch (err) {
      const msg = friendlyError(err, 'Could not create staff account.')
      toast.error(msg)
      return { ok: false, error: msg }
    } finally {
      setSyncing(false)
    }
  }

  const toggleAccountActive = async ({ profileId, active, name, email }) => {
    return runMutation({
      optimistic: (prev) => ({
        ...prev,
        staffAccounts: prev.staffAccounts.map((a) =>
          a.id === profileId || a.email === email ? { ...a, active } : a,
        ),
        coordinators: prev.coordinators.map((c) =>
          c.id === profileId || c.email === email ? { ...c, active } : c,
        ),
        scholars: prev.scholars.map((s) =>
          s.profileId === profileId || s.email === email ? { ...s, active } : s,
        ),
      }),
      persist: () =>
        supabase
          .from('profiles')
          .update({ active, updated_at: new Date().toISOString() })
          .eq('id', profileId),
      audit: {
        action: active ? 'ACCOUNT_REACTIVATED' : 'ACCOUNT_DEACTIVATED',
        entityType: 'profile',
        entityId: email || profileId,
        summary: `${active ? 'Reactivated' : 'Deactivated'} account for ${name}`,
        beforeState: `active: ${!active}`,
        afterState: `active: ${active}`,
      },
      successMsg: active
        ? `${name}'s account is active again.`
        : `${name}'s access has been revoked.`,
    })
  }

  const updateStaffRegion = async ({ profileId, regionCode, name, email }) => {
    return runMutation({
      optimistic: (prev) => ({
        ...prev,
        staffAccounts: prev.staffAccounts.map((a) =>
          a.id === profileId ? { ...a, region: regionCode } : a,
        ),
      }),
      persist: () =>
        supabase
          .from('profiles')
          .update({ region_code: regionCode, updated_at: new Date().toISOString() })
          .eq('id', profileId),
      audit: {
        action: 'STAFF_REGION_REASSIGNED',
        entityType: 'profile',
        entityId: email || profileId,
        summary: `Reassigned ${name} to ${regionCode}`,
        afterState: `region: ${regionCode}`,
      },
      successMsg: `${name} reassigned to ${regionCode}.`,
    })
  }

  const createRegion = async ({
    code,
    name,
    office,
    address,
    runBy,
    inUseFrom,
    until,
  }) => {
    const upper = code.toUpperCase()
    return runMutation({
      optimistic: (prev) => ({
        ...prev,
        regions: [
          ...prev.regions,
          { code: upper, name, office, address, runBy, inUseFrom, until, inUse: true },
        ],
      }),
      persist: () =>
        supabase.from('regions').insert({
          code: upper,
          name,
          office,
          address,
          run_by: runBy,
          in_use_from: inUseFrom,
          until,
          in_use: true,
        }),
      audit: {
        action: 'REGION_CREATED',
        entityType: 'region',
        entityId: upper,
        summary: `Added region ${upper} (${name})`,
      },
      successMsg: `Region ${upper} saved.`,
    })
  }

  const updateRegion = async ({ code, office, address, inUse, until }) => {
    return runMutation({
      optimistic: (prev) => ({
        ...prev,
        regions: prev.regions.map((r) =>
          r.code === code ? { ...r, office, address, inUse, until } : r,
        ),
      }),
      persist: () =>
        supabase
          .from('regions')
          .update({
            office,
            address,
            in_use: inUse,
            until,
            updated_at: new Date().toISOString(),
          })
          .eq('code', code),
      audit: {
        action: 'REGION_UPDATED',
        entityType: 'region',
        entityId: code,
        summary: `Updated region ${code} (${inUse ? 'In use' : 'Inactive'})`,
        afterState: `office: ${office} · in_use: ${inUse}`,
      },
      successMsg: `Region ${code} updated.`,
    })
  }

  return (
    <StoreContext.Provider
      value={{
        data,
        session,
        isSupabaseConfigured,
        authReady,
        loadingData,
        syncing,
        dbError,
        refreshData,
        getDocumentUrl: getSubmissionSignedUrl,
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
        signInWithEmail,
        signInAsRole,
        signOut,
        setPortalPreview,
        resetDemo,
        submitFiling,
        updateOwnProfile,
        updateOwnPassword,
        claimFiling,
        releaseClaim,
        verifyFiling,
        returnFiling,
        addTerm,
        saveRequirementNames,
        savePortalSettings,
        uploadSchoolLogo,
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
        toggleAccountActive,
        updateStaffRegion,
        createRegion,
        updateRegion,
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
