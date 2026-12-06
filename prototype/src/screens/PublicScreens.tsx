// The screens a person sees before and after they are signed in: the homepage, Sign in,
// You're signed out, Your account isn't ready yet, and Nothing to show (which sits inside
// the app shell).
//
// The homepage (HomepageScreen and PublicLayout, near the end of this file, with
// portal-home.css) is the blue landing page from #17, kept as it was.
//
// Sign in, signed out and account-not-ready share PublicFrame, styled after DOST-SEI's
// science-scholarships.ph (a floating pill header, angled tabs, condensed uppercase
// headings, colour bands) in the project's own colours: the school's colour on the School
// portal (CIT-U's maroon), Ledger Navy on the DOST console, each with the darker shade
// 04-high-fidelity/_style.css calls --brand-strong. Their header links back to the
// homepage.
//
// Their motion follows a sliding sign-in panel the team chose as a reference: on a desktop
// the colour panel slides across the sign-in card to switch portal, while its words and
// the forms under it cross-fade and the page's colour turns from one portal's to the
// other's. The keyframes and transitions are the pf- rules in src/index.css.
import React, { useEffect, useRef, useState } from 'react'
import { cn } from 'cn'
import {
  AlertCircle,
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  BookOpen,
  Building2,
  FileCheck,
  GraduationCap,
  Inbox,
  KeyRound,
  Landmark,
  LogOut,
  Moon,
  School,
  Settings,
  ShieldAlert,
  Sun,
} from 'lucide-react'
import { useStore } from '../context/StoreContext.jsx'
import { RETURN_REASONS } from '../data/initialState.js'
import { Mark } from '../components/Icons.jsx'
import dostLogo from '../assets/dost-logo.png'
// Photos for the homepage's hero and foot, supplied by the team (6 December 2026).
import photoLaptops from '../assets/home/photo-laptops.webp'
import photoRobotics from '../assets/home/photo-robotics.webp'
import photoTablet from '../assets/home/photo-tablet.webp'
import { SCHOOL_PRIMARY_FALLBACK, SEISKOLAR_NAVY } from '../lib/brand.ts'
import { darken, isHexColour, readableBrandText } from '../lib/contrast.ts'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import './portal-home.css'

type Portal = 'school' | 'console'
const PORTALS: Portal[] = ['school', 'console']

// The words that change with the portal. other* is what the sliding panel says while this
// portal's form shows: it points to the other portal.
const COPY = {
  school: {
    lead: 'Sign in with your university scholar or coordinator account.',
    email: 'bea.santiago@example.test',
    otherTitle: 'DOST staff?',
    otherText:
      'Regional Office, Central Office and administrator accounts sign in on the DOST console.',
    otherButton: 'DOST console',
  },
  console: {
    lead: 'Sign in with your DOST Regional, Central, or Admin account.',
    email: 'ana.villareal@example.test',
    otherTitle: 'Scholar or coordinator?',
    otherText: "Scholars and School Coordinators sign in on their school's portal.",
    otherButton: 'School portal',
  },
} as const

// The page around the three screens: the portal's pill header, then the screen centred
// below it. The header and the colour bands paint in --pf-fill and --pf-strong, set here,
// so they keep the portal's colour in dark mode as well. index.css registers both as
// colours, so a portal switch fades the whole page from one portal's colour to the other's.
function PublicFrame({
  portal,
  wide = false,
  children,
}: {
  portal: Portal
  wide?: boolean
  children: React.ReactNode
}) {
  const { data, theme, toggleTheme } = useStore()
  const citu = data.schools.find((s) => s.id === 'citu') || data.schools[0]
  const chosen =
    portal === 'console'
      ? SEISKOLAR_NAVY
      : isHexColour(citu?.primaryColor)
        ? citu.primaryColor
        : SCHOOL_PRIMARY_FALLBACK
  // White text sits on these fills, so a pale school colour gives way to the darker shade
  // of it that reads (CIT-U's maroon and Ledger Navy are used as they are).
  const fill = readableBrandText(chosen).color
  const strong = darken(fill, 0.27)
  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  return (
    <div
      className="pf-frame flex min-h-svh flex-col bg-background"
      style={{ '--pf-fill': fill, '--pf-strong': strong } as React.CSSProperties}
    >
      <header className="pf-drop px-3 pt-3 sm:px-6 sm:pt-5">
        <div className="mx-auto flex max-w-3xl items-center gap-3 rounded-full bg-(image:--pf-band) py-1.5 pr-1.5 pl-1.5 text-white shadow-[0_14px_32px_-18px_var(--pf-strong)]">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white p-1.5">
            <Mark
              kind={portal === 'console' ? 'seiskolar' : 'school'}
              primary={citu.primaryColor}
              accent={citu.accentColor}
            />
          </span>
          <div key={portal} className="pf-fade min-w-0 flex-1 leading-tight">
            <p className="truncate text-xs text-white/80">
              {portal === 'console'
                ? 'DOST-SEI Regional & Central Console'
                : 'Scholar Portal · Powered by SEIskolar'}
            </p>
            <p className="line-clamp-2 text-sm font-semibold sm:truncate sm:text-base">
              {portal === 'console' ? 'SEIskolar' : citu.name}
            </p>
          </div>
          {/* Back to the blue homepage (#/home, HomepageScreen). The words show from the
              small breakpoint up; on phones the arrow alone, named by aria-label. */}
          <Button
            asChild
            variant="ghost"
            className="h-11 min-w-11 shrink-0 gap-1.5 rounded-full px-3 text-sm font-medium text-white hover:bg-white/15 hover:text-white focus-visible:border-white focus-visible:ring-white/60"
          >
            <a href="#/home" aria-label="Back to homepage">
              <ArrowLeft className="size-4" />
              <span className="hidden sm:inline">Homepage</span>
            </a>
          </Button>
          <Button
            variant="ghost"
            size="icon-lg"
            className="-ml-2 size-11 shrink-0 rounded-full text-white hover:bg-white/15 hover:text-white focus-visible:border-white focus-visible:ring-white/60"
            aria-label={`Switch to ${nextTheme} mode`}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </Button>
        </div>
      </header>

      <main
        id="main-content"
        className="flex flex-1 flex-col items-center px-4 pt-6 pb-8 sm:pt-7"
      >
        <div
          className={cn(
            'pf-rise my-auto flex w-full max-w-[27rem] flex-col items-center gap-5',
            wide && 'md:max-w-[56rem]',
          )}
        >
          {children}
        </div>
      </main>
    </div>
  )
}

const CARD =
  'w-full overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-[0_24px_48px_-30px_color-mix(in_oklch,var(--pf-strong)_55%,transparent)] dark:shadow-[0_28px_56px_-28px_rgb(0_0_0/0.8)]'

// The soft light in a colour band's top right, as on the reference's date cards.
function BandGlow() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_120%_at_85%_0%,rgb(255_255_255/0.16),transparent_70%)]"
    />
  )
}

// A heading's words, each rising into place from behind its own lower edge, one after
// another (pf-word in index.css). The animation replays whenever the heading comes into
// view: on first load, when it is remounted, and when its panel or form turns active.
// Screen readers get the heading once, whole, from the hidden copy; the split words are
// hidden from them.
function RiseWords({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((word, i) => (
          <React.Fragment key={i}>
            {i > 0 && ' '}
            <span className="pf-word">
              <span style={{ '--i': i } as React.CSSProperties}>{word}</span>
            </span>
          </React.Fragment>
        ))}
      </span>
    </>
  )
}

// A colour band's contents: the screen's condensed uppercase heading and one line. No icon
// tile beside the heading: the team found a frosted icon square there generic, and the
// heading carries the band on its own.
function BandHeading({ title, lead }: { title: string; lead: React.ReactNode }) {
  return (
    <div className="relative px-6 pt-5 pb-4">
      <h1 className="font-display text-[2.75rem] leading-[0.95] font-semibold tracking-[0.01em] uppercase">
        <RiseWords text={title} />
      </h1>
      <p className="pf-lead mt-2 text-sm text-white/85">{lead}</p>
    </div>
  )
}

// A card topped by the portal's colour band. The body follows on the card.
function PublicCard({
  title,
  lead,
  children,
}: {
  title: string
  lead: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className={CARD}>
      <div className="relative bg-(image:--pf-band) text-white">
        <BandGlow />
        <BandHeading title={title} lead={lead} />
      </div>
      {children}
    </section>
  )
}

// The School portal / DOST console switch on phones and tablets: two angled tabs, as on
// the reference, with a colour fill that slides to the chosen one.
function PortalTabs({
  portal,
  onChange,
}: {
  portal: Portal
  onChange: (p: Portal) => void
}) {
  const tab =
    'relative z-10 h-11 w-36 flex-none -skew-x-12 rounded-md border-primary-text/40 bg-transparent px-0 text-sm font-semibold text-primary-text transition-colors duration-300 hover:text-primary-text data-active:border-transparent data-active:bg-transparent data-active:text-white data-active:shadow-none dark:text-primary-text dark:data-active:border-transparent dark:data-active:bg-transparent dark:data-active:text-white'
  return (
    <Tabs value={portal} onValueChange={(v) => onChange(v as Portal)}>
      <TabsList aria-label="Portal" className="relative h-auto gap-3 bg-transparent p-0">
        <span
          aria-hidden="true"
          className="pf-tab-fill absolute inset-y-0 left-0 w-36 -skew-x-12 rounded-md bg-(image:--pf-band)"
          data-portal={portal}
        />
        <TabsTrigger value="school" className={tab}>
          <span className="skew-x-12">School portal</span>
        </TabsTrigger>
        <TabsTrigger value="console" className={tab}>
          <span className="skew-x-12">DOST console</span>
        </TabsTrigger>
      </TabsList>
    </Tabs>
  )
}

// The round arrow at the end of a pill button, as on the reference's buttons. It nudges
// the way it points when the button is hovered.
function PillArrow({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'grid size-8 shrink-0 place-items-center rounded-full bg-primary-foreground/15 transition-transform duration-200 ease-out group-hover/button:translate-x-0.5',
        className,
      )}
    >
      <ArrowRight className="size-4" />
    </span>
  )
}

const PILL =
  'h-12 w-full justify-between rounded-full pr-2 pl-6 text-base font-semibold active:scale-[0.98]'

// One portal's sign-in form, with its own fields, so switching portal never carries typed
// text across. Its field ids carry the portal, because both forms are on the page at once.
function SignInForm({ portal }: { portal: Portal }) {
  const { signInAsRole } = useStore()
  const copy = COPY[portal]
  const id = (name: string) => `signin-${portal}-${name}`

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = email.trim().toLowerCase()
    if (!trimmed || !password || password === 'wrong') {
      setErrorMsg('Wrong email or password.')
      return
    }
    setErrorMsg('')
    if (trimmed.includes('no-role') || trimmed.includes('unassigned')) {
      signInAsRole('unassigned', { email: trimmed, who: 'New Scholar' })
      return
    }
    if (trimmed.includes('paolo') || trimmed.includes('central')) {
      signInAsRole('central')
    } else if (trimmed.includes('lara') || trimmed.includes('admin')) {
      signInAsRole('admin')
    } else if (trimmed.includes('ana') || portal === 'console') {
      signInAsRole('regional')
    } else if (trimmed.includes('ruel') || trimmed.includes('coord')) {
      signInAsRole('coordinator')
    } else {
      signInAsRole('scholar')
    }
  }

  const quickAccounts: { label: string; signIn: () => void }[] =
    portal === 'console'
      ? [
          { label: 'Regional · Ana Villareal', signIn: () => signInAsRole('regional') },
          { label: 'Central · Paolo Reyes', signIn: () => signInAsRole('central') },
          { label: 'System admin · Lara Domingo', signIn: () => signInAsRole('admin') },
        ]
      : [
          { label: 'Scholar · Bea Santiago', signIn: () => signInAsRole('scholar') },
          {
            label: 'Coordinator · Ruel Mendoza',
            signIn: () => signInAsRole('coordinator'),
          },
          {
            label: 'Unassigned account (Account not ready)',
            signIn: () =>
              signInAsRole('unassigned', { email: 'bea.santiago@example.test' }),
          },
        ]

  const field =
    'h-11 rounded-xl px-3.5 transition-[border-color,box-shadow] duration-200 focus-visible:border-primary-text focus-visible:ring-4 focus-visible:ring-primary-text/20'

  return (
    <>
      {/* On a desktop the heading sits on the form's half; on phones the band carries it. */}
      <div className="hidden px-8 pt-8 md:block">
        <h1 className="font-display text-5xl leading-[0.95] font-semibold tracking-[0.01em] text-primary-text uppercase">
          <RiseWords text="Sign in" />
        </h1>
        <p className="pf-lead mt-2 text-sm text-muted-foreground">{copy.lead}</p>
      </div>

      <form
        className="space-y-4 px-6 pt-5 pb-5 md:px-8"
        onSubmit={handleSubmit}
        noValidate
      >
        {errorMsg && (
          <Alert
            variant="destructive"
            role="alert"
            id={id('error')}
            className="animate-in duration-300 fade-in-0 slide-in-from-top-2"
          >
            <AlertCircle className="size-4" />
            <AlertTitle>Sign-in failed</AlertTitle>
            <AlertDescription>{errorMsg}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-1.5">
          <Label htmlFor={id('email')}>Email</Label>
          <Input
            id={id('email')}
            type="email"
            autoComplete="username"
            className={field}
            placeholder={copy.email}
            aria-invalid={errorMsg ? true : undefined}
            aria-describedby={errorMsg ? id('error') : undefined}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={id('password')}>Password</Label>
          <Input
            id={id('password')}
            type="password"
            autoComplete="current-password"
            className={field}
            aria-invalid={errorMsg ? true : undefined}
            aria-describedby={
              errorMsg ? `${id('error')} ${id('password-hint')}` : id('password-hint')
            }
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {/* The prototype's hint lives under the field, not in it: a placeholder
              disappears as soon as someone starts typing. */}
          <p id={id('password-hint')} className="text-xs text-muted-foreground">
            Any password works in this prototype. Type “wrong” to see the error.
          </p>
        </div>

        <Button type="submit" className={cn(PILL, 'mt-2')}>
          Sign in
          <PillArrow />
        </Button>
      </form>

      <div
        aria-hidden="true"
        className="flex items-center gap-3 px-6 text-muted-foreground/70 md:px-8"
      >
        <span className="h-px flex-1 bg-border" />
        <GraduationCap className="size-4" />
        <span className="h-px flex-1 bg-border" />
      </div>

      <div className="space-y-3 px-6 pt-3 pb-6 md:px-8 md:pb-8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">Prototype accounts</h2>
          <Button
            type="button"
            variant="link"
            className="h-auto px-0 text-xs text-muted-foreground"
            onClick={() => {
              setEmail(copy.email)
              setPassword('wrong')
              setErrorMsg('Wrong email or password.')
            }}
          >
            Preview wrong password
          </Button>
        </div>
        <ul className="space-y-1.5">
          {quickAccounts.map((a) => (
            <li key={a.label}>
              <Button
                type="button"
                variant="outline"
                className="h-auto min-h-10 w-full justify-between gap-3 rounded-full py-1 pr-1.5 pl-4 font-medium whitespace-normal hover:border-primary-text/40 active:scale-[0.98]"
                onClick={a.signIn}
              >
                <span className="text-left">{a.label}</span>
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-transform duration-200 ease-out group-hover/button:translate-x-0.5 group-hover/button:-translate-y-0.5">
                  <ArrowUpRight className="size-4" />
                </span>
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}

export function SignInScreen() {
  const { route, session, data, setPortalPreview } = useStore()
  const portal: Portal =
    (route.params.portal || session.portalPreview) === 'console' ? 'console' : 'school'
  const citu = data.schools.find((s) => s.id === 'citu') || data.schools[0]

  // After a switch from the sliding panel's button, the button that was pressed fades out
  // with its layer, so focus moves to the new form's email field instead of being lost.
  const focusEmail = useRef(false)
  useEffect(() => {
    if (!focusEmail.current) return
    focusEmail.current = false
    document.getElementById(`signin-${portal}-email`)?.focus({ preventScroll: true })
  }, [portal])

  return (
    <PublicFrame portal={portal} wide>
      <div className="md:hidden">
        <PortalTabs portal={portal} onChange={setPortalPreview} />
      </div>

      <section className={cn(CARD, 'relative md:grid md:min-h-[38rem] md:grid-cols-2')}>
        {/* The colour panel: the band at the top of the card on phones; on a desktop the
            half of the card over the portal that is not showing, sliding across on a
            switch. */}
        <div
          className={cn(
            'pf-panel relative bg-(image:--pf-band) text-white md:absolute md:inset-y-0 md:left-1/2 md:z-10 md:w-1/2',
            portal === 'console' && 'md:-translate-x-full',
          )}
        >
          <BandGlow />
          <div className="md:hidden">
            {/* Keyed by portal, so a tab switch replays the heading and its line. */}
            <BandHeading key={portal} title="Sign in" lead={COPY[portal].lead} />
          </div>
          <div className="relative hidden h-full md:grid">
            {PORTALS.map((p) => {
              const other: Portal = p === 'school' ? 'console' : 'school'
              return (
                <div
                  key={p}
                  className="pf-invite flex flex-col items-center justify-center gap-4 px-10 text-center [grid-area:1/1]"
                  data-active={p === portal}
                  data-side={p}
                  inert={p !== portal}
                >
                  <span className="grid size-16 place-items-center rounded-full bg-white p-2.5 shadow-lg shadow-black/15">
                    <Mark
                      kind={other === 'console' ? 'seiskolar' : 'school'}
                      primary={citu.primaryColor}
                      accent={citu.accentColor}
                    />
                  </span>
                  <h2 className="font-display text-4xl leading-[0.95] font-semibold tracking-[0.01em] uppercase">
                    <RiseWords text={COPY[p].otherTitle} />
                  </h2>
                  <p className="pf-lead max-w-[18rem] text-sm text-white/85">
                    {COPY[p].otherText}
                  </p>
                  <Button
                    variant="outline"
                    className="mt-2 h-11 gap-3 rounded-full border-white/70 bg-transparent pr-1.5 pl-5 text-sm font-semibold text-white hover:border-white hover:bg-white/10 hover:text-white focus-visible:border-white focus-visible:ring-white/60 active:scale-[0.97] dark:border-white/70 dark:bg-transparent dark:hover:bg-white/10"
                    onClick={() => {
                      focusEmail.current = true
                      setPortalPreview(other)
                    }}
                  >
                    {COPY[p].otherButton}
                    <PillArrow className="bg-white text-(--pf-fill)" />
                  </Button>
                </div>
              )
            })}
          </div>
        </div>

        {/* The two forms: the School portal's on the left half, the DOST console's on the
            right. Only the chosen portal's form shows on phones. */}
        {PORTALS.map((p) => (
          <div
            key={p}
            className={cn(
              'pf-form md:row-start-1',
              p === 'school' ? 'md:col-start-1' : 'md:col-start-2',
            )}
            data-active={p === portal}
            inert={p !== portal}
          >
            <SignInForm portal={p} />
          </div>
        ))}
      </section>
    </PublicFrame>
  )
}

// Where signing out lands (StoreContext's signOut): it confirms the person is signed out
// of which portal, and takes them back to that portal's sign-in.
export function SignedOutScreen() {
  const { route, session, data, setPortalPreview } = useStore()
  const portal: Portal =
    (route.params.portal || session.portalPreview) === 'console' ? 'console' : 'school'
  const citu = data.schools.find((s) => s.id === 'citu') || data.schools[0]
  const where =
    portal === 'console' ? 'the DOST console' : `the ${citu.name} Scholar Portal`

  return (
    <PublicFrame portal={portal}>
      <PublicCard title="Signed out" lead={`You signed out of ${where}.`}>
        <div className="space-y-5 px-6 pt-6 pb-6">
          <p className="text-sm text-muted-foreground">
            Anyone who uses this device next has to sign in to see your account.
          </p>
          <Button className={PILL} onClick={() => setPortalPreview(portal)}>
            Sign in again
            <PillArrow />
          </Button>
        </div>
      </PublicCard>
    </PublicFrame>
  )
}

export function NoAccessScreen() {
  const { session, signOut } = useStore()

  return (
    <PublicFrame portal="school">
      <PublicCard
        title="Your account isn't ready yet"
        lead={
          <>
            Signed in as{' '}
            <span className="font-mono text-xs break-all">
              {session.email || 'bea.santiago@example.test'}
            </span>
          </>
        }
      >
        <div className="space-y-5 px-6 pt-6 pb-6">
          <div className="space-y-2 text-sm text-muted-foreground">
            <p className="text-foreground">
              Your account has no role, region or school yet, so there is nothing to show
              you.
            </p>
            <p>Your DOST Regional Office sets up scholar accounts.</p>
          </div>
          <Button variant="outline" className={PILL} onClick={() => signOut('school')}>
            Sign out
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-transform duration-200 ease-out group-hover/button:translate-x-0.5">
              <LogOut className="size-4" />
            </span>
          </Button>
        </div>
      </PublicCard>
    </PublicFrame>
  )
}

// Geometric stand-in emblems for the prototype network listing.
function DostNetworkLogo({ variant }: { variant: 'sei' | 'region' | 'school' }) {
  if (variant === 'sei') {
    return (
      <svg viewBox="0 0 28 28" className="size-6 shrink-0" aria-hidden="true">
        <circle cx="9" cy="9" r="3.6" fill="currentColor" opacity="0.9" />
        <circle cx="19" cy="9" r="3.6" fill="currentColor" opacity="0.6" />
        <circle cx="9" cy="19" r="3.6" fill="currentColor" opacity="0.6" />
        <circle cx="19" cy="19" r="3.6" fill="currentColor" opacity="0.9" />
        <rect
          x="12"
          y="12"
          width="4"
          height="4"
          rx="1"
          fill="currentColor"
          opacity="0.95"
        />
      </svg>
    )
  }
  if (variant === 'region') {
    return (
      <svg viewBox="0 0 28 28" className="size-6 shrink-0" aria-hidden="true">
        <rect
          x="4"
          y="4"
          width="20"
          height="20"
          rx="6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          opacity="0.7"
        />
        <circle cx="11" cy="11" r="2.2" fill="currentColor" opacity="0.85" />
        <circle cx="17" cy="11" r="2.2" fill="currentColor" opacity="0.45" />
        <circle cx="11" cy="17" r="2.2" fill="currentColor" opacity="0.45" />
        <circle cx="17" cy="17" r="2.2" fill="currentColor" opacity="0.85" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 28 28" className="size-6 shrink-0" aria-hidden="true">
      <path
        d="M14 4 24 7.5v7.2c0 5.6-4.2 9.4-10 11.3-5.8-1.9-10-5.7-10-11.3V7.5z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        opacity="0.75"
      />
      <path
        d="M14 9v10M9.5 14h9"
        stroke="currentColor"
        strokeWidth="1.8"
        opacity="0.75"
      />
    </svg>
  )
}

const DOST_MARKS = [
  { id: 'sei', label: 'DOST-SEI', sub: 'Central Office', variant: 'sei' as const },
  { id: 'vii', label: 'DOST-VII', sub: 'Central Visayas', variant: 'region' as const },
  { id: 'vi', label: 'DOST-VI', sub: 'Western Visayas', variant: 'region' as const },
  { id: 'x', label: 'DOST-X', sub: 'Northern Mindanao', variant: 'region' as const },
  { id: 'ncr', label: 'DOST-NCR', sub: 'Bicutan', variant: 'region' as const },
  {
    id: 'hei',
    label: 'CIT-U & HEIs',
    sub: 'Partner schools',
    variant: 'school' as const,
  },
]

const WORKFLOW = [
  {
    icon: FileCheck,
    title: 'Submit your Periodic Report',
    detail:
      'Upload your registration form and certified grades for the term. The DOST Regional Office reviews each document and either verifies it or returns it for correction.',
  },
  {
    icon: Banknote,
    title: 'Follow your stipend release',
    detail:
      'Track your release batch from the Regional Office through DOST Central Office approval to the release of your stipend.',
  },
  {
    icon: GraduationCap,
    title: 'Check your tuition payments',
    detail:
      'See when DOST sends your tuition to your school and when your School Coordinator credits the payment.',
  },
] as const

const HOME_SECTIONS = [
  { id: 'ledger-overview', label: 'Overview' },
  { id: 'workflow-steps', label: 'How it works' },
  { id: 'who-uses', label: 'Roles' },
  { id: 'dost-network', label: 'Offices & schools' },
] as const

// Glides to a section (jumps, with reduced motion) and moves focus there, so a screen
// reader and the Tab key carry on from it. The section draws no focus ring
// (portal-home.css): it is a landing point, not a control.
function focusHomeSection(id: string) {
  const section = document.getElementById(id)
  if (!section) return
  section.focus({ preventScroll: true })
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  section.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })
}

// A link to a part of the homepage. It scrolls within the page and leaves the address
// as it is: it used to write ?section= into the address, and a reload then sent the
// visitor back down to that section, which the team did not want (6 December 2026).
// The homepage now always opens at its top.
function HomeSectionLink({
  section,
  ...props
}: Omit<React.ComponentProps<'a'>, 'href' | 'onClick'> & { section: string }) {
  return (
    <a
      {...props}
      href="#/home"
      onClick={(event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        focusHomeSection(section)
      }}
    />
  )
}

// The photos behind the hero, in the order they show.
const HOME_PHOTOS = [photoTablet, photoLaptops, photoRobotics]

// The hero's photos, after sei.dost.gov.ph: each shows for six seconds, then the next fades
// in over it. They are decoration (empty alt text) under a frosted blue glass
// (portal-home.css). With reduced motion the first photo stays. The team asked
// (6 December 2026) for no pause button; WCAG 2.2.2 asks that moving content running for
// more than five seconds can be paused, so the slow fade and reduced motion are what is
// left of that.
function HomePhotos() {
  const [shown, setShown] = useState(0)
  const [still] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    if (still) return
    const timer = window.setInterval(
      () => setShown((i) => (i + 1) % HOME_PHOTOS.length),
      6000,
    )
    return () => window.clearInterval(timer)
  }, [still])

  return (
    <div className="portal-home__photos" aria-hidden="true">
      {HOME_PHOTOS.map((src, i) => (
        <img
          key={src}
          src={src}
          alt=""
          decoding="async"
          data-active={i === shown ? '' : undefined}
          // The photo before the current one keeps its slow zoom while it is covered, so
          // it never jumps as it goes (see "Depth" in portal-home.css). On the first
          // load that is the last photo, which is not showing yet, so it does no harm.
          data-leaving={
            i === (shown + HOME_PHOTOS.length - 1) % HOME_PHOTOS.length ? '' : undefined
          }
        />
      ))}
    </div>
  )
}

// The homepage's own scrollbar, in place of the browser's (the team asked for a custom one
// that hides itself, 6 December 2026): a slim thumb floating over the right edge, so the
// hero's photos and the footer reach the edge of the window. It shows while the page
// scrolls, while a mouse is within 24px of the right edge, and while it is dragged, and
// fades out a second after. Dragging the thumb scrolls the page; a press on the track
// above or below it scrolls by most of a screen. The wheel, the keyboard and touch scroll
// as before, and screen readers never meet it (aria-hidden). Other screens keep the
// browser's scrollbar: the html class that hides it is removed when the homepage closes.
function HomeScrollbar() {
  const barRef = useRef<HTMLDivElement>(null)
  const thumbRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const bar = barRef.current
    const thumb = thumbRef.current
    if (!bar || !thumb) return
    const root = document.documentElement
    root.classList.add('home-scrollbar')

    let near = false
    let dragging = false
    let hideTimer = 0
    const show = () => {
      bar.setAttribute('data-visible', '')
      window.clearTimeout(hideTimer)
      if (near || dragging) return
      hideTimer = window.setTimeout(() => bar.removeAttribute('data-visible'), 1000)
    }

    // The thumb's length is the share of the page in view; its place, how far down it is.
    let frame = 0
    const place = () => {
      frame = 0
      const view = window.innerHeight
      const room = root.scrollHeight - view
      bar.style.display = room > 0 ? '' : 'none'
      if (room <= 0) return
      const size = Math.max(40, (view * view) / root.scrollHeight)
      thumb.style.height = `${size}px`
      thumb.style.translate = `0 ${(window.scrollY / room) * (view - size)}px`
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(place)
    }
    place()

    const onScroll = () => {
      schedule()
      show()
    }
    const onPointerMove = (event: PointerEvent) => {
      const wasNear = near
      near = event.pointerType === 'mouse' && event.clientX >= window.innerWidth - 24
      if (near || wasNear) show()
    }
    const onLeave = () => {
      near = false
      show()
    }

    let startY = 0
    let startScroll = 0
    const onThumbDown = (event: PointerEvent) => {
      event.preventDefault()
      event.stopPropagation()
      dragging = true
      startY = event.clientY
      startScroll = window.scrollY
      thumb.setPointerCapture(event.pointerId)
      bar.setAttribute('data-dragging', '')
      show()
    }
    const onThumbMove = (event: PointerEvent) => {
      if (!dragging) return
      const view = window.innerHeight
      const room = root.scrollHeight - view
      const travel = view - thumb.offsetHeight
      window.scrollTo(0, startScroll + ((event.clientY - startY) * room) / travel)
    }
    const onThumbUp = () => {
      dragging = false
      bar.removeAttribute('data-dragging')
      show()
    }
    const onTrackDown = (event: PointerEvent) => {
      if (event.target !== bar) return
      const up = event.clientY < thumb.getBoundingClientRect().top
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      window.scrollBy({
        top: (up ? -0.9 : 0.9) * window.innerHeight,
        behavior: reduce ? 'auto' : 'smooth',
      })
    }

    // The page grows as its images load, and the window can be resized.
    const observer = new ResizeObserver(schedule)
    observer.observe(document.body)
    window.addEventListener('resize', schedule)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    root.addEventListener('mouseleave', onLeave)
    thumb.addEventListener('pointerdown', onThumbDown)
    thumb.addEventListener('pointermove', onThumbMove)
    thumb.addEventListener('pointerup', onThumbUp)
    thumb.addEventListener('pointercancel', onThumbUp)
    bar.addEventListener('pointerdown', onTrackDown)
    return () => {
      root.classList.remove('home-scrollbar')
      window.clearTimeout(hideTimer)
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', schedule)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pointermove', onPointerMove)
      root.removeEventListener('mouseleave', onLeave)
      thumb.removeEventListener('pointerdown', onThumbDown)
      thumb.removeEventListener('pointermove', onThumbMove)
      thumb.removeEventListener('pointerup', onThumbUp)
      thumb.removeEventListener('pointercancel', onThumbUp)
      bar.removeEventListener('pointerdown', onTrackDown)
    }
  }, [])

  return (
    <div ref={barRef} className="portal-home__scrollbar" aria-hidden="true">
      <div ref={thumbRef} className="portal-home__scrollbar-thumb" />
    </div>
  )
}

// The foot of the homepage, after sei.dost.gov.ph's: a closing line over a photo under the
// same blue glass as the hero, then a dark panel whose top rises in one wide curve over the
// photo, with the page's links. The closing banner says where to sign in, plainly (the team
// found the earlier slogan and four-word tagline read as machine-written, 6 December 2026).
// The footer keeps what the old one-line footer said (who made the prototype, and that its
// data stays in this browser) and says plainly that this is not an official DOST-SEI
// website, since the homepage now looks so much like one.
function HomeFooter() {
  return (
    <footer className="portal-home__footer">
      <div className="portal-home__closing">
        <div className="portal-home__closing-photo" aria-hidden="true">
          <img src={photoLaptops} alt="" decoding="async" loading="lazy" />
        </div>
        <h2 data-reveal="">Sign in to SEIskolar</h2>
        <p
          className="portal-home__closing-note"
          data-reveal=""
          style={{ '--d': 2 } as React.CSSProperties}
        >
          Use your SEIskolar account, or choose one of the demo accounts on the sign-in
          page.
        </p>
        <a
          className="portal-home__entry"
          href="#/sign-in"
          data-reveal=""
          style={{ '--d': 3 } as React.CSSProperties}
        >
          Sign in <ArrowRight aria-hidden="true" />
        </a>
      </div>

      <div className="portal-home__footer-info">
        <div className="portal-home__footer-about">
          <p className="portal-home__brand">
            <span className="portal-home__brand-tile">
              <span className="portal-home__brand-crop">
                <img src={dostLogo} alt="" width="447" height="447" />
              </span>
            </span>
            <span>SEIskolar</span>
          </p>
          <p>
            SEIskolar is a design prototype of a filing and benefits system for DOST-SEI
            undergraduate scholars, made by Team Asph for the Software Design course at
            Cebu Institute of Technology – University.
          </p>
          <p>
            This is not an official DOST-SEI website. All names and figures are fictional,
            and demo data is saved only in your browser.
          </p>
        </div>

        <nav aria-labelledby="footer-sections-title">
          <h2 id="footer-sections-title">On this page</h2>
          <ul>
            {HOME_SECTIONS.map(({ id, label }) => (
              <li key={id}>
                <HomeSectionLink section={id}>{label}</HomeSectionLink>
              </li>
            ))}
            <li>
              <a href="#/sign-in">Sign in</a>
            </li>
          </ul>
        </nav>

        <div>
          <h2>Official DOST-SEI sites</h2>
          <ul>
            <li>
              <a href="https://www.sei.dost.gov.ph/" target="_blank" rel="noreferrer">
                DOST-SEI website
                <span className="sr-only"> (opens in a new tab)</span>
                <ArrowUpRight aria-hidden="true" />
              </a>
            </li>
            <li>
              <a href="https://science-scholarships.ph/" target="_blank" rel="noreferrer">
                DOST-SEI scholarships
                <span className="sr-only"> (opens in a new tab)</span>
                <ArrowUpRight aria-hidden="true" />
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  )
}

function PublicLayout({
  isHome = false,
  children,
}: {
  isHome?: boolean
  children: React.ReactNode
}) {
  const { theme, toggleTheme } = useStore()

  // The hero's photos reach up behind the header, so the two read as one panel, as on
  // sei.dost.gov.ph. portal-home.css needs the header's height for that, and it changes
  // when the header's links wrap to a second row on phones.
  const headerRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const header = headerRef.current
    if (!header) return
    const measure = () =>
      header.parentElement?.style.setProperty(
        '--home-header-h',
        `${header.getBoundingClientRect().height}px`,
      )
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(header)
    return () => observer.disconnect()
  }, [])

  return (
    <div className={isHome ? 'portal-home' : 'portal-home portal-home--signin'}>
      <div className="portal-home__frame">
        {/* The reading progress along the top of the window (portal-home.css). */}
        {isHome && <div className="portal-home__progress" aria-hidden="true" />}
        {isHome && <HomeScrollbar />}

        <header ref={headerRef} className="portal-home__header">
          <a className="portal-home__brand" href="#/home" aria-label="SEIskolar homepage">
            <span className="portal-home__brand-tile">
              <span className="portal-home__brand-crop">
                <img src={dostLogo} alt="" width="447" height="447" />
              </span>
            </span>
            <span>SEIskolar</span>
          </a>

          {isHome && (
            <nav aria-label="Homepage sections" className="portal-home__nav">
              {HOME_SECTIONS.map(({ id, label }) => (
                <HomeSectionLink key={id} section={id}>
                  {label}
                </HomeSectionLink>
              ))}
            </nav>
          )}

          <div className="portal-home__controls">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Toggle theme"
              aria-pressed={theme === 'dark'}
              onClick={toggleTheme}
              className="portal-home__theme"
            >
              {theme === 'dark' ? (
                <Sun className="size-4" />
              ) : (
                <Moon className="size-4" />
              )}
            </Button>
            {isHome ? (
              <a className="portal-home__entry" href="#/sign-in">
                Sign in <ArrowRight aria-hidden="true" />
              </a>
            ) : (
              <a
                className="portal-home__back"
                href="#/home"
                aria-label="Back to homepage"
              >
                <ArrowLeft aria-hidden="true" />
                <span>Back to homepage</span>
              </a>
            )}
          </div>
        </header>

        <main>{children}</main>

        {isHome && <HomeFooter />}
      </div>
    </div>
  )
}

// The loading screen before the homepage, after the loader on DOST-SEI's own site,
// sei.dost.gov.ph, which the team sent as a screen recording (6 December 2026): an
// emblem, a two-line statement and a line of small spaced capitals, centred, with one
// soft, slanted band of light crossing them from left to right. Only what the band
// passes over shows, brightest at its centre, so the words are never all visible at
// once. Then the screen fades and the page shows through. Ours keeps the project's own
// content: the DOST emblem, the name SEIskolar, and who it is for. (It first showed a
// slogan and a four-word tagline, which the team found read as machine-written,
// 6 December 2026.)
// sei's loader is near-black in either theme; ours takes the page colour of the theme
// the visitor is in, light or dark. pf-intro in index.css holds the band and the timing
// (about 4.7s; a plain 2.6s fade with reduced motion). It plays once per page load, and
// only when the page opens on the homepage (#/ or #/home): coming back to the homepage
// from sign-in does not replay it.
let homeIntroPending = /^#?\/?(home)?(\?|$)/.test(window.location.hash)

function HomeIntro({ onLeave, onDone }: { onLeave: () => void; onDone: () => void }) {
  return (
    <div
      aria-hidden="true"
      className="pf-intro fixed inset-0 z-100 grid place-items-center bg-background px-6"
      // The screen's own animation is its fade-out; the sweep's events bubble up from
      // the child and are skipped.
      onAnimationStart={(e) => {
        if (e.target === e.currentTarget) onLeave()
      }}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) onDone()
      }}
    >
      {/* bg-background gives the logo's blend a backdrop: the band's mask makes this
          box its own layer, and without a colour in it the blend would have nothing
          to blend with. */}
      <div className="pf-intro-sweep flex flex-col items-center gap-5 bg-background text-center">
        {/* The logo file has a white background, not a transparent one. In light mode
            multiply drops the white into the page. In dark mode the logo is inverted
            (black turns white, white turns black; the hue turn keeps the blue blue) and
            screen drops the black, so the emblem shows white and blue on the dark page
            instead of on a white tile. The crop frames the emblem and the DOST
            lettering. */}
        <span className="relative block aspect-[148/184] w-[4.5rem] overflow-hidden">
          <img
            src={dostLogo}
            alt=""
            className="absolute top-1/2 left-1/2 w-[302%] max-w-none -translate-1/2 mix-blend-multiply dark:mix-blend-screen dark:invert dark:hue-rotate-180"
          />
        </span>
        <p className="text-xl leading-snug font-bold text-foreground sm:text-2xl">
          SEIskolar
        </p>
        <p className="text-[0.6875rem] font-medium tracking-[0.22em] text-muted-foreground uppercase">
          For DOST-SEI undergraduate scholars
        </p>
      </div>
    </div>
  )
}

// The homepage's information beyond #17's workflow and network sections, added at the
// team's request (6 December 2026) for a homepage with more to read. Every line comes
// from 01-srs/SRS.md, in words a scholar uses, and none repeats another part of the page.
// The team then asked (the same day) for all of the homepage's words to read naturally
// rather than as machine-written: headings now say plainly what each part is about, in
// one colour, with no slogans, and each section's first paragraph adds a fact instead of
// restating its heading.

// The five submission states (SRS §3.2–3.3: FR-SCH-004, FR-CHK-002, FR-CHK-004). The
// first four follow one another; Returned leads back to Submitted when the scholar files
// again, so the page draws it apart from the line.
const FILING_STATES = [
  {
    id: 'not_started',
    label: 'Not started',
    detail: 'Nothing has been uploaded for this requirement yet.',
  },
  {
    id: 'submitted',
    label: 'Submitted',
    detail: 'Your file has been received and is waiting for review.',
  },
  {
    id: 'under_review',
    label: 'Under review',
    detail: 'A Regional Office checker is reviewing your file.',
  },
  {
    id: 'verified',
    label: 'Verified',
    detail: 'Your file has been accepted. No further action is needed.',
  },
  {
    id: 'returned',
    label: 'Returned',
    detail: 'Your file was sent back with a reason. Correct it and submit it again.',
  },
] as const

// What SEIskolar replaces (SRS §1.1, W1, W2, W4 and W5): Periodic Reports filed in shared
// Google Drive folders.
const HOME_CHANGES = [
  {
    icon: KeyRound,
    title: 'Access',
    before: 'Anyone with the folder link could open, edit or delete a scholar’s files.',
    now: 'Everyone signs in with their own account, and scholars see only their own records.',
  },
  {
    icon: Archive,
    title: 'Record keeping',
    before: 'Folders were tied to scholars’ personal accounts and left with them.',
    now: 'DOST keeps every version and every decision, and none of them can be changed or deleted.',
  },
  {
    icon: Inbox,
    title: 'File organization',
    before: 'There was no naming rule, so checkers had to open folders one at a time.',
    now: 'Each requirement has its own upload slot, and checkers work from one queue.',
  },
] as const

// The five roles (SRS §1.3 and §2.2), with the sign-in each one uses (ROLES in
// initialState.js: the School portal or the DOST console). `role` is the ROLES id the
// card's "Open the demo" button signs in as, the same demo people as the sign-in page's
// one-click demo sign-ins.
const HOME_ROLES = [
  {
    icon: BookOpen,
    name: 'Scholar',
    role: 'scholar',
    portal: 'School portal',
    detail:
      'Submits the Periodic Report each term, enters course grades, and follows stipend and tuition releases.',
  },
  {
    icon: School,
    name: 'School Coordinator',
    role: 'coordinator',
    portal: 'School portal',
    detail:
      'A university staff member who sets up the school’s terms, grading scale and portal colours, and credits tuition payments.',
  },
  {
    icon: Building2,
    name: 'DOST Regional Office',
    role: 'regional',
    portal: 'DOST console',
    detail:
      'Sets each term’s checklist and deadline, reviews submitted documents, and prepares release batches and tuition remittances.',
  },
  {
    icon: Landmark,
    name: 'DOST Central Office',
    role: 'central',
    portal: 'DOST console',
    detail:
      'Approves, returns or releases batches, and manages benefits and proposals from the Regional Offices.',
  },
  {
    icon: Settings,
    name: 'System administrator',
    role: 'admin',
    portal: 'DOST console',
    detail:
      'Maintains reference data and DOST staff accounts. Does not make program decisions.',
  },
] as const

// What stays outside SEIskolar (SRS §1.2, Out of Scope; recorded amounts, ADR 0015).
const HOME_LIMITS = [
  {
    title: 'Payments',
    detail:
      'It records each step of a release, but the bank transfer itself happens outside SEIskolar.',
  },
  {
    title: 'Benefit amounts',
    detail:
      'It does not compute amounts. Benefit ceilings and release amounts are shown as DOST recorded them.',
  },
  {
    title: 'Applications',
    detail:
      'Applications and the qualifying exam are handled on the DOST-SEI e-Application portal.',
  },
  {
    title: 'Return service',
    detail:
      'Service after graduation under the Return Service Obligation is not tracked.',
  },
] as const

export function HomepageScreen() {
  const { data, route, signInAsRole } = useStore()
  const totalScholars = data.schools.reduce((sum, s) => sum + (s.scholarsCount || 0), 0)
  const activeSchools = data.schools.filter((s) => s.scholarsCount > 0).length
  const stats = [
    { value: totalScholars, label: 'scholars in the demo' },
    { value: activeSchools, label: 'partner schools' },
    { value: data.regions.length, label: 'DOST Regional Offices' },
  ]
  // While the loading screen plays, the homepage under it is inert, so a Tab press cannot
  // land on a link nobody can see yet. 'leaving' is the loading screen's fade-out: the
  // homepage starts showing through it then.
  const [phase, setPhase] = useState<'intro' | 'leaving' | 'done'>(
    homeIntroPending ? 'intro' : 'done',
  )
  useEffect(() => {
    homeIntroPending = false
  }, [])

  // The homepage opens at its top, and again once the loading screen is gone. An
  // address still carrying ?section= (section links used to write it) is cleaned, so a
  // reload does not send the visitor down the page.
  const ready = phase === 'done'
  const staleSection = Boolean(route.params.section)
  useEffect(() => {
    if (staleSection) window.history.replaceState(null, '', '#/home')
    window.scrollTo(0, 0)
  }, [ready, staleSection])

  // Scroll reveal, after DOST-SEI's sei.dost.gov.ph: each [data-reveal] block shows when
  // a fifth of it is on screen, and resets once it has wholly left the screen, so it plays
  // again every time it scrolls back in, from above or below. It used to play only the
  // first time, and the team found the page static after one scroll (6 December 2026).
  // A block resets only when it is fully off screen, so nothing in view ever blinks out.
  // portal-home.css holds the look (a block fades in and rises a little); --d staggers
  // blocks that show together. Nothing is watched until the loading screen starts to
  // fade, so the hero shows as it clears.
  const pageRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (phase === 'intro') return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.intersectionRatio >= 0.2) entry.target.setAttribute('data-shown', '')
          else if (!entry.isIntersecting) entry.target.removeAttribute('data-shown')
        }
      },
      { threshold: [0, 0.2] },
    )
    pageRef.current
      ?.querySelectorAll('[data-reveal]')
      .forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [phase])

  const delay = (d: number) => ({ '--d': d }) as React.CSSProperties

  return (
    <>
      {phase !== 'done' && (
        <HomeIntro onLeave={() => setPhase('leaving')} onDone={() => setPhase('done')} />
      )}
      <div ref={pageRef} inert={!ready} data-phase={phase}>
        <PublicLayout isHome>
          <section
            id="ledger-overview"
            className="portal-home__hero"
            aria-labelledby="portal-home-title"
            tabIndex={-1}
          >
            <h1 id="portal-home-title" data-reveal="">
              Submit and track your scholarship requirements
            </h1>
            <p className="portal-home__intro" data-reveal="" style={delay(3)}>
              SEIskolar is the online filing system for DOST-SEI undergraduate scholars.
              Upload your Periodic Report each term, see when the DOST Regional Office has
              reviewed it, and follow the release of your stipend and tuition.
            </p>
            <HomeSectionLink
              section="workflow-steps"
              className="portal-home__learn"
              data-reveal=""
              style={delay(4)}
            >
              See how it works <ArrowDown aria-hidden="true" />
            </HomeSectionLink>
            <HomePhotos />
          </section>

          <section
            id="workflow-steps"
            aria-labelledby="workflow-title"
            tabIndex={-1}
            className="portal-home__workflow"
          >
            <div className="portal-home__workflow-intro">
              <h2 id="workflow-title" data-reveal="">
                How it works
              </h2>
              <p data-reveal="" style={delay(2)}>
                Every term follows the same steps. Once all your mandatory documents are
                verified, you are cleared, and the Regional Office can include you in a
                release batch.
              </p>
            </div>
            <ul className="portal-home__workflow-list">
              {WORKFLOW.map(({ icon: Icon, title, detail }, i) => (
                <li key={title} data-reveal="" style={delay(i + 1)}>
                  <span className="portal-home__workflow-icon">
                    <Icon aria-hidden="true" />
                  </span>
                  <div>
                    <h3>{title}</h3>
                    <p>{detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="status-title" className="portal-home__status">
            <div className="portal-home__section-head">
              <h2 id="status-title" data-reveal="">
                Document status
              </h2>
              <p data-reveal="" style={delay(2)}>
                Each requirement you submit has one of five statuses, and it changes as
                the Regional Office reviews your file.
              </p>
            </div>
            <ol className="portal-home__states" data-reveal="">
              {FILING_STATES.map(({ id, label, detail }, i) => (
                <li key={id} data-state={id} style={{ '--s': i } as React.CSSProperties}>
                  <span className="portal-home__state-dot" aria-hidden="true" />
                  <p>{label}</p>
                  <span>{detail}</span>
                </li>
              ))}
            </ol>
            <div className="portal-home__status-notes">
              <div data-reveal="">
                <h3>Reasons for returning a document</h3>
                <p>
                  The checker chooses one of these eight reasons. When the reason is
                  “Other”, they also write a short explanation.
                </p>
                <ul className="portal-home__reasons">
                  {RETURN_REASONS.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              </div>
              <div className="portal-home__deadline" data-reveal="" style={delay(1)}>
                <h3>Missed the deadline?</h3>
                <p>
                  You can still submit. Nothing is forfeited, and any amount due to you is
                  released in a later batch.
                </p>
              </div>
            </div>
          </section>

          <section aria-labelledby="why-title" className="portal-home__why">
            <div className="portal-home__section-head">
              <h2 id="why-title" data-reveal="">
                Replacing the shared folders
              </h2>
              <p data-reveal="" style={delay(2)}>
                Periodic Reports used to be submitted through shared Google Drive folders.
                SEIskolar keeps the same documents, but only the people who need them can
                open them.
              </p>
            </div>
            <ul className="portal-home__changes">
              {HOME_CHANGES.map(({ icon: Icon, title, before, now }, i) => (
                <li key={title} data-reveal="" style={delay(i)}>
                  <span className="portal-home__change-icon">
                    <Icon aria-hidden="true" />
                  </span>
                  <h3>{title}</h3>
                  <p className="portal-home__before">
                    <span>Before</span>
                    <s>{before}</s>
                  </p>
                  <p className="portal-home__now">
                    <span>Now</span>
                    {now}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section
            id="who-uses"
            aria-labelledby="roles-title"
            tabIndex={-1}
            className="portal-home__people-section"
          >
            <div className="portal-home__section-head">
              <h2 id="roles-title" data-reveal="">
                Who uses SEIskolar
              </h2>
              <p data-reveal="" style={delay(2)}>
                There are five roles. Each person signs in to the portal for their role
                and sees only the records that role is allowed to see.
              </p>
            </div>
            <ul className="portal-home__people">
              {HOME_ROLES.map(({ icon: Icon, name, role, portal, detail }, i) => (
                <li key={name} data-reveal="" style={delay(i)}>
                  <span className="portal-home__person-icon">
                    <Icon aria-hidden="true" />
                  </span>
                  <h3>{name}</h3>
                  <p
                    className="portal-home__person-portal"
                    data-portal={portal === 'School portal' ? 'school' : 'console'}
                  >
                    {portal}
                  </p>
                  <p>{detail}</p>
                  <button
                    type="button"
                    className="portal-home__person-try"
                    onClick={() => signInAsRole(role)}
                  >
                    Open the demo<span className="sr-only"> as the {name}</span>
                    <ArrowRight aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section
            id="dost-network"
            aria-labelledby="network-title"
            tabIndex={-1}
            className="portal-home__network"
          >
            <div className="portal-home__network-heading">
              <h2 id="network-title" data-reveal="">
                Offices and schools
              </h2>
              {/* The figures count up from zero as they show. A screen reader reads the
                  final figure; the counting digits are drawn by CSS and hidden from it. */}
              <dl className="portal-home__stats" data-reveal="" style={delay(2)}>
                {stats.map(({ value, label }) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>
                      <span className="sr-only">{value.toLocaleString('en-PH')}</span>
                      <span
                        aria-hidden="true"
                        className="portal-home__count"
                        style={{ '--to': value } as React.CSSProperties}
                      />
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <ul>
              {DOST_MARKS.map((mark, i) => (
                <li key={mark.id} data-reveal="" style={delay(i)}>
                  <DostNetworkLogo variant={mark.variant} />
                  <div>
                    <p>{mark.label}</p>
                    <span>{mark.sub}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="limits-title" className="portal-home__limits">
            <h2 id="limits-title" data-reveal="">
              What SEIskolar does not do
            </h2>
            <ul>
              {HOME_LIMITS.map(({ title, detail }, i) => (
                <li key={title} data-reveal="" style={delay(i)}>
                  <p>{title}</p>
                  <span>{detail}</span>
                </li>
              ))}
            </ul>
          </section>
        </PublicLayout>
      </div>
    </>
  )
}

export function NothingFoundScreen() {
  const { activeRole, navigate } = useStore()
  return (
    <div className="mx-auto max-w-lg py-10">
      <Card>
        <CardHeader className="space-y-2">
          <div className="flex size-10 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
            <ShieldAlert className="size-5" />
          </div>
          <CardTitle>
            <h1>Nothing to show here</h1>
          </CardTitle>
          <CardDescription>
            There is no record at this address that your account can see. If someone sent
            you the link, it may be for someone else's record.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button
            variant="outline"
            onClick={() => navigate(activeRole ? activeRole.homeScreen : 'sign-in')}
          >
            <ArrowLeft className="mr-1.5 size-4" />
            Back to Home
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
