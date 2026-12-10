import React, { useEffect, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeftRight,
  Award,
  Banknote,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronsUpDown,
  FileCheck2,
  Gift,
  Home,
  Inbox,
  Layers,
  ListChecks,
  LogOut,
  Map as MapIcon,
  Menu,
  Moon,
  RotateCcw,
  Route,
  Search,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  Sun,
  Tag,
  Target,
  Users,
} from 'lucide-react'
import { cn } from 'cn'
import { useStore } from '../context/StoreContext.jsx'
import { ROLES } from '../data/initialState.js'
import { Mark } from './Icons.jsx'
import { CommandPalette } from './CommandPalette.tsx'
import {
  EASE_OUT,
  SPRING_BOUNCY,
  SPRING_PILL,
  SPRING_SNAPPY,
  TWEEN_SNAPPY,
  scaleInVariants,
} from '../lib/motion.ts'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

// The command menu's shortcut as this computer names it: ⌘K on a Mac, Ctrl K elsewhere
// (the team presents from Windows). CommandPalette listens for both.
const IS_MAC =
  typeof navigator !== 'undefined' &&
  /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent)
const SHORTCUT = IS_MAC ? '⌘K' : 'Ctrl K'

const LUCIDE_NAV = {
  home: Home,
  route: Route,
  calendar: CalendarDays,
  tag: Tag,
  banknote: Banknote,
  sliders: SlidersHorizontal,
  inbox: Inbox,
  layers: Layers,
  checklist: ListChecks,
  gift: Gift,
  building: Building2,
  users: Users,
  swap: ArrowLeftRight,
  award: Award,
  filecheck: FileCheck2,
  target: Target,
  shield: Shield,
  map: MapIcon,
}

function initials(name: string) {
  return name
    .split(' ')
    .map((p) => p.charAt(0))
    .join('')
    .slice(0, 2)
}

export function AppShell({
  activeNav,
  children,
}: {
  activeNav: string
  children: React.ReactNode
}) {
  const {
    activeRole,
    data,
    theme,
    toggleTheme,
    navigate,
    signInAsRole,
    signOut,
    refreshData,
    loadingData,
    dbError,
  } = useStore()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)
  const reduced = useReducedMotion()
  // Whether the page has scrolled under the top bar, which then shows a hairline.
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (!activeRole) return <>{children}</>

  const citu = data.schools.find((s) => s.id === (activeRole?.schoolId || 'citu')) ||
    data.schools[0] || {
      id: 'citu',
      short: 'CIT-U',
      primaryColor: '#800000',
      accentColor: '#F2C200',
    }
  const queueCount = data.filings.filter(
    (f) => f.state === 'submitted' || f.state === 'under_review',
  ).length
  const pendingProposals = data.proposals.filter((p) => p.status === 'pending').length
  // The coordinator's Tuition badge counts only their own school's remittances that wait on
  // them: one to check against the school's billing, or a matched one with scholars still
  // to credit. That is the same rule as "Waiting for you" on the coordinator's home. A
  // disputed remittance waits on DOST-VII, and other schools' remittances aren't theirs.
  const remittancesWaiting = data.remittances.filter(
    (r) =>
      r.schoolId === citu.id &&
      (r.status === 'sent' ||
        (r.status === 'received' && r.creditedTotalBase < r.scholarCount)),
  ).length

  const navBadge = (id: string) => {
    if (id === 'regional-queue' && queueCount > 0) return queueCount
    if (id === 'central-proposals' && pendingProposals > 0) return pendingProposals
    if (id === 'coordinator-remittances' && remittancesWaiting > 0)
      return remittancesWaiting
    return null
  }

  // Simple, always-readable sidebar: brand/role header at the top and flat navigation
  // links with visible labels and count badges (no hover-expand overlay, no icon boxes,
  // and no technical database footer card). The same body renders in the mobile drawer.
  const renderSidebarBody = (isMobile: boolean) => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Top Portal / Role Switcher */}
      <div
        className={cn(
          'flex items-center px-3 pt-4 pb-3',
          // Keep clear of the mobile Sheet's close button at the top right.
          isMobile && 'pr-12',
        )}
      >
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-muted"
            >
              <span className="size-8 shrink-0">
                <Mark
                  kind={activeRole.portal === 'school' ? 'school' : 'seiskolar'}
                  schoolId={citu.id}
                  schoolName={citu.short}
                  logoUrl={citu.logoUrl}
                  primary={citu.primaryColor}
                  accent={citu.accentColor}
                />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-sm leading-tight font-semibold">
                  {activeRole.portal === 'school' ? citu.short : 'SEIskolar'}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {activeRole.portal === 'school' ? 'Scholar Portal' : activeRole.office}
                </p>
              </div>
              <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              Switch role
            </DropdownMenuLabel>
            {Object.values(ROLES).map((r) => (
              <DropdownMenuItem
                key={r.id}
                onSelect={() => {
                  signInAsRole(r.id)
                  setMobileOpen(false)
                }}
              >
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">{r.what}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {r.who} · {r.portal === 'school' ? 'School portal' : 'DOST console'}
                  </span>
                </div>
                {activeRole.id === r.id && <Check className="size-4" />}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => {
                signInAsRole('unassigned')
                setMobileOpen(false)
              }}
            >
              <ShieldAlert className="size-4" />
              <span>Unassigned account</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 pb-6">
        <LayoutGroup id={isMobile ? 'sidebar-nav-mobile' : 'sidebar-nav-desktop'}>
          <nav className="space-y-0.5" aria-label="Main">
            {activeRole.nav.map(([id, label, iconName, group], idx) => {
              const isActive = id === activeNav
              const prevGroup = idx > 0 ? activeRole.nav[idx - 1][3] : undefined
              const groupStart =
                group && group !== prevGroup ? (
                  <p
                    className={cn(
                      'px-2.5 pt-2 pb-1.5 text-xs font-medium text-muted-foreground',
                      idx > 0 && 'pt-5',
                    )}
                  >
                    {group}
                  </p>
                ) : null
              const IconComp = LUCIDE_NAV[iconName] || Home
              const count = navBadge(id)
              return (
                <React.Fragment key={id}>
                  {groupStart}
                  <motion.button
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    whileTap={reduced ? undefined : { scale: 0.985 }}
                    transition={SPRING_SNAPPY}
                    onClick={() => {
                      navigate(id)
                      setMobileOpen(false)
                    }}
                    className={cn(
                      'relative isolate flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors touch:min-h-11',
                      isActive
                        ? 'font-semibold text-primary-text'
                        : 'font-medium text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={
                          isMobile
                            ? 'sidebar-nav-active-mobile'
                            : 'sidebar-nav-active-desktop'
                        }
                        transition={SPRING_PILL}
                        aria-hidden="true"
                        className="absolute inset-0 -z-10 rounded-lg bg-primary/10"
                      />
                    )}
                    <IconComp
                      className={cn(
                        'size-4 shrink-0',
                        isActive ? 'text-primary-text' : 'text-muted-foreground',
                      )}
                      aria-hidden="true"
                    />
                    <span className="flex-1 truncate text-left">{label}</span>
                    <AnimatePresence mode="popLayout" initial={false}>
                      {count !== null && (
                        <motion.span
                          key={count}
                          initial={reduced ? { opacity: 0 } : { scale: 0.72, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={reduced ? { opacity: 0 } : { scale: 0.72, opacity: 0 }}
                          transition={SPRING_BOUNCY}
                          className="min-w-5 rounded-full bg-primary px-1.5 py-0.5 text-center text-xs leading-none font-semibold text-primary-foreground tabular-nums"
                        >
                          {count}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                </React.Fragment>
              )
            })}
          </nav>
        </LayoutGroup>
      </div>
    </div>
  )

  // The account, at the right of the top bar as in the reel: the avatar, and beside it on
  // wider screens the person's name and role. Its menu is the one the sidebar's foot had.
  const accountMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Account: ${activeRole.who}, ${activeRole.what}`}
          className="flex items-center gap-2.5 rounded-full p-1 text-left transition-colors hover:bg-foreground/5 md:pr-3"
        >
          <Avatar className="size-9">
            <AvatarFallback className="bg-muted text-xs font-semibold text-foreground">
              {initials(activeRole.who)}
            </AvatarFallback>
          </Avatar>
          <span className="hidden min-w-0 md:block" aria-hidden="true">
            <span className="block max-w-40 truncate text-sm leading-tight font-medium">
              {activeRole.who}
            </span>
            <span className="block max-w-40 truncate text-xs text-muted-foreground">
              {activeRole.what}
            </span>
          </span>
          <ChevronDown
            className="hidden size-4 shrink-0 text-muted-foreground md:block"
            aria-hidden="true"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-0.5">
            <p className="text-sm font-medium">{activeRole.who}</p>
            <p className="truncate text-xs text-muted-foreground">{activeRole.email}</p>
            <p className="text-xs text-muted-foreground">
              {activeRole.what} ·{' '}
              {activeRole.portal === 'school'
                ? `${citu.short} Portal`
                : activeRole.office}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => setCmdOpen(true)}>
          <Search className="size-4" />
          <span>Jump to any screen ({SHORTCUT})</span>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate('nothing-found')}>
          <ShieldAlert className="size-4" />
          <span>Test “Nothing to show”</span>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => refreshData()}>
          <RotateCcw className="size-4" />
          <span>Sync latest data</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => signOut(activeRole.portal)}>
          <LogOut className="size-4" />
          <span>Sign out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Skip link: the first Tab stop, so keyboard and screen-reader users can jump past
          the sidebar and header (WCAG 2.4.1). It focuses the content directly, because a
          plain #anchor would change the hash the app routes on. */}
      <a
        href="#main-content"
        className="sr-only rounded-lg bg-primary text-sm font-medium text-primary-foreground shadow-lg focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2.5 focus:outline-2 focus:outline-offset-2 focus:outline-foreground"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main-content')?.focus()
        }}
      >
        Skip to content
      </a>

      {/* Desktop Sidebar: viewport-fixed 240px navigation column so it never scrolls with the page. */}
      <aside
        aria-label="Sidebar"
        className="hidden w-60 border-r border-border bg-sidebar lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block"
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile / Tablet Slide-over Sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-64 border-0 bg-sidebar p-0">
          <SheetTitle className="sr-only">Navigation menu</SheetTitle>
          {renderSidebarBody(true)}
        </SheetContent>
      </Sheet>

      {/* Main Content Area */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-60">
        <header
          data-scrolled={scrolled || undefined}
          className="sticky top-0 z-20 border-b border-transparent bg-background/90 backdrop-blur-sm transition-colors duration-200 motion-reduce:transition-none data-scrolled:border-border"
        >
          <div className="flex h-16 w-full items-center justify-between gap-3 px-4 lg:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <Button
                variant="outline"
                size="icon-lg"
                className="size-10 rounded-xl bg-card shadow-none lg:hidden"
                aria-label="Open navigation menu"
                onClick={() => setMobileOpen(true)}
              >
                <Menu className="size-4" />
              </Button>

              {/* Looks like the reel's search field, but opens the command menu, which
                  searches screens and roles. On phones it is a square button. */}
              <Button
                variant="outline"
                className="h-10 gap-2.5 bg-card px-3.5 font-normal text-muted-foreground shadow-none touch:min-w-11 sm:w-full sm:max-w-[26rem] sm:justify-start"
                onClick={() => setCmdOpen(true)}
              >
                <Search className="size-4 shrink-0" />
                {/* not-sr-only resets white-space to normal, so nowrap is set again. */}
                <span className="sr-only sm:not-sr-only sm:flex-1 sm:truncate sm:text-left sm:whitespace-nowrap">
                  Search
                </span>
                <kbd className="pointer-events-none hidden rounded-md border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground md:inline-block">
                  {SHORTCUT}
                </kbd>
              </Button>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  {/* A toggle: its name stays "Dark mode" and aria-pressed says whether it
                      is on; the tooltip says what a press does. */}
                  <Button
                    variant="outline"
                    size="icon-lg"
                    className="size-10 bg-card shadow-none"
                    aria-label="Dark mode"
                    aria-pressed={theme === 'dark'}
                    onClick={toggleTheme}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {theme === 'dark' ? (
                        <motion.span
                          key="sun"
                          initial={
                            reduced
                              ? { opacity: 0 }
                              : { rotate: -40, scale: 0.7, opacity: 0 }
                          }
                          animate={{ rotate: 0, scale: 1, opacity: 1 }}
                          exit={
                            reduced
                              ? { opacity: 0 }
                              : { rotate: 40, scale: 0.7, opacity: 0 }
                          }
                          transition={TWEEN_SNAPPY}
                          className="inline-flex"
                        >
                          <Sun className="size-4" />
                        </motion.span>
                      ) : (
                        <motion.span
                          key="moon"
                          initial={
                            reduced
                              ? { opacity: 0 }
                              : { rotate: 40, scale: 0.7, opacity: 0 }
                          }
                          animate={{ rotate: 0, scale: 1, opacity: 1 }}
                          exit={
                            reduced
                              ? { opacity: 0 }
                              : { rotate: -40, scale: 0.7, opacity: 0 }
                          }
                          transition={TWEEN_SNAPPY}
                          className="inline-flex"
                        >
                          <Moon className="size-4" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  Switch to {theme === 'dark' ? 'Light' : 'Dark'} mode
                </TooltipContent>
              </Tooltip>
              {accountMenu}
            </div>
          </div>
        </header>

        {/* The page container; route transitions are driven by Framer Motion in App.jsx. */}
        <main
          id="main-content"
          tabIndex={-1}
          className="portal-main flex-1 bg-background outline-none"
        >
          <div className="portal-page mx-auto w-full max-w-7xl space-y-6 px-4 pt-6 pb-20 lg:px-6 lg:pt-6">
            <AnimatePresence initial={false}>
              {dbError && (
                <motion.div
                  key="db-error-banner"
                  role="alert"
                  variants={scaleInVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                  <span>{dbError}</span>
                  <Button size="sm" variant="outline" onClick={() => refreshData()}>
                    Retry
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
            {loadingData ? (
              <motion.div
                role="status"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="py-12 text-center text-sm text-muted-foreground"
              >
                Loading records from Supabase…
              </motion.div>
            ) : (
              children
            )}
          </div>
        </main>
      </div>

      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
    </div>
  )
}
