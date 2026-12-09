import React, { useEffect, useState } from 'react'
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
  PanelLeftClose,
  PanelLeftOpen,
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
const SIDEBAR_KEY = 'seiskolar-proto-sidebar-expanded-v1'

function loadSidebarExpanded() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === 'true'
  } catch {
    return false
  }
}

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
    resetDemo,
  } = useStore()
  // On desktop the sidebar starts collapsed as a slim rail of icons and expands only when
  // the user clicks the sidebar's expand/collapse button, pushing the main content aside
  // and persisting the choice in localStorage.
  const [sidebarExpanded, setSidebarExpanded] = useState(loadSidebarExpanded)
  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_KEY, String(sidebarExpanded))
    } catch {
      // ignore
    }
  }, [sidebarExpanded])
  const sidebarWide = sidebarExpanded
  const [mobileOpen, setMobileOpen] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)
  // Whether the page has scrolled under the top bar, which then shows a hairline.
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (!activeRole) return <>{children}</>

  const citu = data.schools.find((s) => s.id === 'citu') || data.schools[0]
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

  // The sidebar, after the Vision UI dashboard's: a panel in the card colour, each link's
  // icon in a small rounded square, and the page you are on marked by a pale row with its
  // square filled in the brand blue. It is the same in every portal: the school's colours
  // show only in its crest at the top (8 December 2026). The same panel fills the
  // slide-over menu on phones and tablets.
  const renderSidebarBody = (isMobile: boolean) => {
    const isSlim = !sidebarWide && !isMobile
    return (
      <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
        {/* Top Portal / Role Switcher */}
        <div
          className={cn(
            'flex items-center px-4 pt-5 pb-4',
            isSlim ? 'justify-center px-2' : 'justify-between',
            // The mobile sheet draws its own close button at the top right; keep the
            // portal switcher clear of it.
            isMobile && 'pr-12',
          )}
        >
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                // On the slim rail only the mark shows, so the button needs a name of its
                // own (WCAG 4.1.2). With the full sidebar its visible text names it.
                aria-label={
                  isSlim
                    ? `Switch role. Now: ${activeRole.what}, ${
                        activeRole.portal === 'school'
                          ? `${citu.short} Scholar Portal`
                          : activeRole.office
                      }`
                    : undefined
                }
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl p-1.5 text-left transition-colors hover:bg-muted',
                  isSlim && 'justify-center p-1',
                )}
              >
                <span className="size-9 shrink-0">
                  <Mark
                    kind={activeRole.portal === 'school' ? 'school' : 'seiskolar'}
                    primary={citu.primaryColor}
                    accent={citu.accentColor}
                  />
                </span>
                {!isSlim && (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-base leading-tight font-semibold">
                        {activeRole.portal === 'school' ? citu.short : 'SEIskolar'}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {activeRole.portal === 'school'
                          ? 'Scholar Portal'
                          : activeRole.office}
                      </p>
                    </div>
                    <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
                  </>
                )}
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
        <div className="flex-1 overflow-y-auto px-3 pb-4">
          {/* The role's name heads the list only when the list has no group labels of its
              own; otherwise two labels would stack ("Regional Office" over "Daily work").
              Labels are sentence case at 12px without letter spacing: unslop's type pass
              (unslop by @heydamir) reads uppercase tracked labels as a template. */}
          {!isSlim && !activeRole.nav.some((item) => item[3]) && (
            <p className="px-3 pt-2 pb-2 text-xs font-medium text-muted-foreground">
              {activeRole.what}
            </p>
          )}
          <nav className="space-y-1" aria-label="Main">
            {activeRole.nav.map(([id, label, iconName, group], idx) => {
              const isActive = id === activeNav
              // A group label (or a divider on the slim rail) where the group changes.
              const prevGroup = idx > 0 ? activeRole.nav[idx - 1][3] : undefined
              const groupStart =
                group && group !== prevGroup ? (
                  isSlim ? (
                    idx > 0 && <div className="mx-2 my-2 border-t" aria-hidden="true" />
                  ) : (
                    <p
                      className={cn(
                        'px-3 pt-2 pb-2 text-xs font-medium text-muted-foreground',
                        idx > 0 && 'pt-6',
                      )}
                    >
                      {group}
                    </p>
                  )
                ) : null
              const displayLabel =
                id === 'scholar-requirement'
                  ? data.requirementNames?.grades?.schoolName || label
                  : label
              const IconComp = LUCIDE_NAV[iconName] || Home
              const count = navBadge(id)
              const btn = (
                <button
                  key={id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  // The slim rail shows only the icon (the label is in a tooltip, which a
                  // screen reader doesn't read as a name), so the button is named here.
                  aria-label={
                    isSlim
                      ? `${displayLabel}${count !== null ? `, ${count} waiting` : ''}`
                      : undefined
                  }
                  onClick={() => {
                    if (id === 'scholar-requirement') {
                      navigate('scholar-requirement', { req: 'grades' })
                    } else {
                      navigate(id)
                    }
                    setMobileOpen(false)
                  }}
                  className={cn(
                    'group/nav relative isolate flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-sm transition-colors touch:min-h-11',
                    isActive
                      ? 'font-semibold text-foreground'
                      : 'font-medium text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                    isSlim && 'justify-center px-0',
                  )}
                >
                  {/* The highlight behind the page you are on is its own layer, so that on
                      a desktop it can glide from the old link to the new one when the page
                      changes (.portal-nav-active in index.css), as the reel's does. Only
                      the desktop sidebar names it: two elements with one transition name
                      would cancel the transition, and the phone menu closes anyway. */}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        '-z-10 absolute inset-0 rounded-xl bg-muted',
                        !isMobile && 'portal-nav-active',
                      )}
                    />
                  )}
                  {/* Vision UI's icon square: pale with a blue icon, filled blue with a
                      white icon for the page you are on. */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      'grid size-8 shrink-0 place-items-center rounded-[10px] transition-colors',
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-primary-text group-hover/nav:bg-card',
                    )}
                  >
                    <IconComp className="size-4" />
                  </span>
                  {!isSlim && (
                    <>
                      <span className="flex-1 text-left leading-snug">
                        {displayLabel}
                      </span>
                      {count !== null && (
                        <span className="min-w-5 rounded-md bg-primary px-1.5 py-1 text-center text-xs leading-none font-semibold text-primary-foreground tabular-nums">
                          {count}
                        </span>
                      )}
                    </>
                  )}
                </button>
              )

              if (isSlim) {
                return (
                  <React.Fragment key={id}>
                    {groupStart}
                    <Tooltip>
                      <TooltipTrigger asChild>{btn}</TooltipTrigger>
                      <TooltipContent side="right">
                        {displayLabel}
                        {count !== null ? ` (${count})` : ''}
                      </TooltipContent>
                    </Tooltip>
                  </React.Fragment>
                )
              }
              return (
                <React.Fragment key={id}>
                  {groupStart}
                  {btn}
                </React.Fragment>
              )
            })}
          </nav>
        </div>

        {/* The foot of the sidebar. When expanded, it shows the prototype disclaimer and
            demo reset; on desktop it also holds the expand/collapse toggle so the user can
            keep the sidebar open or collapsed. */}
        {(!isSlim || !isMobile) && (
          <div className="space-y-2 p-3 pt-2">
            {!isSlim && (
              <div className="rounded-xl bg-muted p-4">
                <p className="text-sm font-semibold">A prototype</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Every person and figure here is invented. Changes stay in this browser.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    resetDemo()
                    setMobileOpen(false)
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary-text underline-offset-4 hover:underline touch:min-h-11"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  Reset demo data
                </button>
              </div>
            )}
            {!isMobile &&
              (() => {
                const toggleBtn = (
                  <button
                    type="button"
                    aria-expanded={sidebarExpanded}
                    aria-label={isSlim ? 'Expand sidebar' : undefined}
                    onClick={() => setSidebarExpanded((v) => !v)}
                    className={cn(
                      'group/nav flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground touch:min-h-11',
                      isSlim && 'justify-center px-0',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-muted text-primary-text transition-colors group-hover/nav:bg-card"
                    >
                      {isSlim ? (
                        <PanelLeftOpen className="size-4" />
                      ) : (
                        <PanelLeftClose className="size-4" />
                      )}
                    </span>
                    {!isSlim && (
                      <span className="flex-1 truncate text-left">Collapse sidebar</span>
                    )}
                  </button>
                )
                if (isSlim) {
                  return (
                    <Tooltip>
                      <TooltipTrigger asChild>{toggleBtn}</TooltipTrigger>
                      <TooltipContent side="right">Expand sidebar</TooltipContent>
                    </Tooltip>
                  )
                }
                return toggleBtn
              })()}
          </div>
        )}
      </div>
    )
  }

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
        <DropdownMenuItem onSelect={resetDemo}>
          <RotateCcw className="size-4" />
          <span>Reset demo data</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => signOut(activeRole.portal)}>
          <LogOut className="size-4" />
          <span>Sign out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  // The window, laid out after the Vision UI dashboard: on a desktop the sidebar floats as
  // a rounded panel in the window's margin, and the top bar and the page sit straight on
  // the page colour beside it. On phones and tablets the page fills the screen and the
  // sidebar is a slide-over. Every surface is solid, with no glass or photo behind it.
  return (
    <div className="flex min-h-screen bg-background text-foreground lg:gap-3 lg:p-3">
      {/* Skip link: the first Tab stop, so keyboard and screen-reader users can jump past
          the sidebar and header (WCAG 2.4.1). It focuses the content directly, because a
          plain #anchor would change the hash the app routes on. */}
      {/* Focused, it floats over the top-left corner as a solid button with its own
          padding, above the sticky header (z-50 over z-20), with an ink outline that stands
          out on any school colour. Its padding is set under focus: as well, because
          not-sr-only resets padding to 0. */}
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
      {/* Desktop Sidebar: a rounded panel that floats in the window's margin and stays in
          view as the page scrolls. Named, so it is told apart from a screen's own side
          column, which is a complementary landmark too. Its width transitions between the
          slim rail and the full sidebar so expanding pushes the page content aside cleanly. */}
      <aside
        aria-label="Sidebar"
        className={cn(
          'relative z-30 hidden shrink-0 transition-[width] duration-200 ease-out motion-reduce:transition-none lg:sticky lg:top-3 lg:block lg:h-[calc(100dvh-1.5rem)]',
          sidebarWide ? 'w-[16.5rem]' : 'w-[4.75rem]',
        )}
      >
        <div className="h-full w-full overflow-hidden rounded-[1.25rem] bg-sidebar shadow-[0_8px_24px_rgb(0_0_0/0.05)] ring-1 ring-border">
          {/* The body keeps the open width while expanding, so labels do not wrap
              mid-way; the panel's overflow hides what does not fit yet. */}
          <div className={cn('h-full', sidebarWide && 'w-[16.5rem]')}>
            {renderSidebarBody(false)}
          </div>
        </div>
      </aside>

      {/* Mobile / Tablet Slide-over Sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 border-0 bg-sidebar p-0">
          <SheetTitle className="sr-only">Navigation menu</SheetTitle>
          {renderSidebarBody(true)}
        </SheetContent>
      </Sheet>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* The top bar: a wide search at the left, the theme switch and the account at the
            right, on the page colour. A hairline appears under it once the page scrolls
            beneath. */}
        <header
          data-scrolled={scrolled || undefined}
          className="sticky top-0 z-20 border-b border-transparent bg-background/90 backdrop-blur-sm transition-colors duration-200 motion-reduce:transition-none data-scrolled:border-border lg:-mt-3 lg:pt-3"
        >
          <div className="flex h-16 w-full items-center justify-between gap-3 px-4 lg:h-[4.25rem] lg:px-2">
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
                    {theme === 'dark' ? (
                      <Sun className="size-4" />
                    ) : (
                      <Moon className="size-4" />
                    )}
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

        {/* The page. .portal-main names it for the page-change transition (the old page
            blurs away), and .portal-page brings the new page's blocks in one after another;
            both are in index.css, "Portal motion". */}
        <main
          id="main-content"
          tabIndex={-1}
          className="portal-main flex-1 bg-background outline-none"
        >
          <div className="portal-page w-full space-y-6 px-4 pt-6 pb-10 lg:px-2 lg:pt-4">
            {children}
          </div>
        </main>
      </div>

      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
    </div>
  )
}
