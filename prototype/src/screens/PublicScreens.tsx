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
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  FileCheck,
  GraduationCap,
  LogOut,
  Moon,
  ShieldAlert,
  Sun,
} from 'lucide-react'
import { useStore } from '../context/StoreContext.jsx'
import { Mark } from '../components/Icons.jsx'
import dostLogo from '../assets/dost-logo.png'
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
  { id: 'hei', label: 'CIT-U & HEIs', sub: 'School Portals', variant: 'school' as const },
]

const WORKFLOW = [
  {
    icon: FileCheck,
    title: 'Submit and follow a Periodic Report',
    detail:
      'Submit your registration and certified grades each term. See what the DOST Regional Office verifies or returns for correction.',
  },
  {
    icon: Banknote,
    title: 'Track your stipend release',
    detail:
      'Follow the recorded steps from clearance and the regional release batch through DOST Central Office approval and release.',
  },
  {
    icon: GraduationCap,
    title: 'Check your tuition status',
    detail:
      'See when DOST sends tuition to your school and when your School Coordinator credits it.',
  },
] as const

const HOME_SECTIONS = [
  { id: 'ledger-overview', label: 'Overview' },
  { id: 'workflow-steps', label: 'Workflow' },
  { id: 'dost-network', label: 'Regions & Schools' },
] as const

function focusHomeSection(id: string) {
  const section = document.getElementById(id)
  section?.focus({ preventScroll: true })
  section?.scrollIntoView()
}

function HomeSectionLink({
  section,
  ...props
}: Omit<React.ComponentProps<'a'>, 'href' | 'onClick'> & { section: string }) {
  return (
    <a
      {...props}
      href={`#/home?section=${section}`}
      onClick={(event) => {
        if (
          event.currentTarget.href === window.location.href &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.shiftKey &&
          !event.altKey
        ) {
          event.preventDefault()
          focusHomeSection(section)
        }
      }}
    />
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

  return (
    <div className={isHome ? 'portal-home' : 'portal-home portal-home--signin'}>
      <div className="portal-home__frame">
        <div className="portal-home__sky" aria-hidden="true" />

        <header className="portal-home__header">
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

        <footer className="portal-home__footer">
          <span>SEIskolar · Team Asph · Cebu Institute of Technology – University</span>
          <span>Prototype data is stored in this browser.</span>
        </footer>
      </div>
    </div>
  )
}

export function HomepageScreen() {
  const { data, route } = useStore()
  const section = HOME_SECTIONS.find(({ id }) => id === route.params.section)
  const totalScholars = data.schools.reduce((sum, s) => sum + (s.scholarsCount || 0), 0)
  const activeSchools = data.schools.filter((s) => s.scholarsCount > 0).length

  useEffect(() => {
    if (section) focusHomeSection(section.id)
    else window.scrollTo(0, 0)
  }, [section])

  return (
    <PublicLayout isHome>
      <section
        id="ledger-overview"
        className="portal-home__hero"
        aria-labelledby="portal-home-title"
        tabIndex={-1}
      >
        <h1 id="portal-home-title">
          Your <span className="whitespace-nowrap">DOST-SEI</span> scholarship,{' '}
          <em>in view.</em>
        </h1>
        <p className="portal-home__intro">
          Submit your Periodic Report, follow its review, and track your stipend release
          and tuition status in one place.
        </p>
        <HomeSectionLink section="workflow-steps" className="portal-home__learn">
          See how it works <ArrowDown aria-hidden="true" />
        </HomeSectionLink>
      </section>

      <section
        id="workflow-steps"
        aria-labelledby="workflow-title"
        tabIndex={-1}
        className="portal-home__workflow"
      >
        <div className="portal-home__workflow-intro">
          <h2 id="workflow-title">
            From filing to <em>scholarship benefits.</em>
          </h2>
          <p>
            See what happens at each step of the term, from the requirements you submit to
            the benefits you can track.
          </p>
        </div>
        <ul className="portal-home__workflow-list">
          {WORKFLOW.map(({ icon: Icon, title, detail }) => (
            <li key={title}>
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

      <section
        id="dost-network"
        aria-labelledby="network-title"
        tabIndex={-1}
        className="portal-home__network"
      >
        <div className="portal-home__network-heading">
          <h2 id="network-title">Regions and schools</h2>
          <p>
            The prototype includes {totalScholars.toLocaleString('en-PH')} demo scholars
            across {activeSchools} partner schools.
          </p>
        </div>
        <ul>
          {DOST_MARKS.map((mark) => (
            <li key={mark.id}>
              <DostNetworkLogo variant={mark.variant} />
              <div>
                <p>{mark.label}</p>
                <span>{mark.sub}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </PublicLayout>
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
