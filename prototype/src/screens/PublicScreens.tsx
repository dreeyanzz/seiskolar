// The screens a person sees before and after they are signed in: the homepage, Sign in,
// You're signed out, Your account isn't ready yet, and Nothing to show (which sits inside
// the app shell).
//
// The homepage (HomepageScreen and PublicLayout, near the end of this file, with
// portal-home.css) is the blue landing page from #17, kept as it was.
//
// Sign in, signed out and account-not-ready share PublicFrame, which puts them on the
// homepage's own page: its header (PublicLayout), its faces, its card and field colours
// (portal-home.css, .portal-home--signin), with the portal's colour on the card. They first had a look of their own, after DOST-SEI's science-scholarships.ph (a
// floating pill header, angled tabs, condensed uppercase headings, colour bands in a
// gradient); the team asked on 7 December 2026 for them to follow the homepage, because
// the two looked like different sites, and to keep the portal's colour (the school's red
// on the School portal). The portal a form signs in to is also named on the card, with the
// school's crest on the School portal (PortalName).
//
// Their motion follows a sliding sign-in panel the team chose as a reference: on a desktop
// the colour panel slides across the sign-in card to switch portal, while its words and the
// forms under it cross-fade and the portal's colour fades from one to the other. The keyframes and transitions are the pf- rules in
// src/index.css.
import React, { useEffect, useRef, useState } from 'react'
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
  useScroll,
  useSpring,
} from 'framer-motion'
import { cn } from 'cn'
import {
  SPRING_GENTLE,
  SPRING_SNAPPY,
  VIEWPORT_ONCE,
  disclosureVariants,
  fadeUpVariants,
  heroContainerVariants,
  staggerContainerVariants,
} from '../lib/motion.ts'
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
  ChevronDown,
  FileCheck,
  GraduationCap,
  Inbox,
  KeyRound,
  Landmark,
  LogOut,
  Moon,
  Pause,
  Play,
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
import { isHexColour, readableBrandText } from '../lib/contrast.ts'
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

// The page around the three screens is the homepage's own (PublicLayout, further down):
// its header, with the SEIskolar mark, the theme switch and "Back to homepage", drawn in
// ink on the homepage's pale page, then the screen centred below it. (A strip of colour
// behind the header, first a photo under the hero's blue glass and then flat, was taken
// out when the team found it off, 7 December 2026.) The faces, the card's frame and the
// field colours come from portal-home.css
// (.portal-home--signin), so the sign-in screens and the homepage read as one site.
// The portal's colour (--pf-fill, set here) is the school's own colour on the School
// portal (CIT-U's maroon) and Ledger Navy on the DOST console: the team asked to keep the
// school's red when the screens moved to the homepage's look (7 December 2026). It paints
// the card's colour panel, the chosen portal tab and the main buttons, flat, in both
// themes, and
// index.css registers it as a colour, so a portal switch fades it from one to the other.
function PublicFrame({
  portal,
  wide = false,
  children,
}: {
  portal: Portal
  wide?: boolean
  children: React.ReactNode
}) {
  const { data, theme } = useStore()
  const citu = data.schools.find((s) => s.id === 'citu') || data.schools[0]
  // In dark mode the console's Ledger Navy all but vanished on the homepage's dark navy
  // card (about 1.2:1), so it takes a brighter navy there that still holds white text at
  // 6:1 and stands apart from the card at about 2.6:1.
  const chosen =
    portal === 'console'
      ? theme === 'dark'
        ? '#2a64a8'
        : SEISKOLAR_NAVY
      : isHexColour(citu?.primaryColor)
        ? citu.primaryColor
        : SCHOOL_PRIMARY_FALLBACK
  // White text sits on this fill, so a pale school colour gives way to the darker shade of
  // it that reads (CIT-U's maroon and Ledger Navy are used as they are).
  const fill = readableBrandText(chosen).color

  return (
    <PublicLayout>
      <div
        className="pf-frame flex flex-col items-center px-4 pt-6 pb-12 sm:pt-8"
        style={{ '--pf-fill': fill } as React.CSSProperties}
      >
        <div
          className={cn(
            'pf-rise flex w-full max-w-[27rem] flex-col items-center gap-5',
            wide && 'md:max-w-[56rem]',
          )}
        >
          {children}
        </div>
      </div>
    </PublicLayout>
  )
}

// The homepage's panel: its pale edge, its soft blue shadow and its large radius
// (.portal-home__panel in portal-home.css). bg-card and border take the homepage's
// colours from .portal-home--signin.
const CARD =
  'w-full overflow-hidden rounded-[1.35rem] border bg-card text-card-foreground shadow-[0_0.7rem_2rem_rgb(5_48_104/0.19)] dark:shadow-[0_1rem_2.5rem_rgb(0_0_0/0.45)]'

// The portal a form signs in to, named at the top of the card with its mark: the school's
// crest and name on the School portal, SEIskolar's mark on the DOST console.
function PortalName({ portal }: { portal: Portal }) {
  const { data } = useStore()
  const citu = data.schools.find((s) => s.id === 'citu') || data.schools[0]
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full border bg-white p-1.5">
        <Mark
          kind={portal === 'console' ? 'seiskolar' : 'school'}
          primary={citu.primaryColor}
          accent={citu.accentColor}
        />
      </span>
      <div className="min-w-0 leading-tight">
        <p className="truncate text-xs text-muted-foreground">
          {portal === 'console'
            ? 'DOST-SEI Regional & Central Console'
            : 'Scholar Portal · Powered by SEIskolar'}
        </p>
        <p className="line-clamp-2 text-sm font-semibold">
          {portal === 'console' ? 'SEIskolar' : citu.name}
        </p>
      </div>
    </div>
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

// A colour band's contents: the screen's heading, in the homepage's Montserrat Bold and
// sentence case, and one line. No icon tile beside the heading: the team found a frosted
// icon square there generic, and the heading carries the band on its own.
function BandHeading({ title, lead }: { title: string; lead: React.ReactNode }) {
  return (
    <div className="relative px-6 pt-5 pb-4">
      <h1 className="text-[2rem] leading-[1.1] font-bold tracking-[-0.03em]">
        <RiseWords text={title} />
      </h1>
      <p className="pf-lead mt-2 text-sm text-white/85">{lead}</p>
    </div>
  )
}

// A card topped by a flat band in the portal's colour. The body follows on the card.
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
      <div className="relative bg-(--pf-fill) text-white">
        <BandHeading title={title} lead={lead} />
      </div>
      {children}
    </section>
  )
}

// The School portal / DOST console switch on phones and tablets: two round tabs, the
// chosen one filled with the portal's colour (white text) by a fill that slides across,
// the other ink text in a pale outline.
function PortalTabs({
  portal,
  onChange,
}: {
  portal: Portal
  onChange: (p: Portal) => void
}) {
  const tab =
    'relative z-10 h-11 w-36 flex-none rounded-full border-border bg-transparent px-0 text-sm font-bold text-foreground transition-colors duration-300 hover:text-foreground data-active:border-transparent data-active:bg-transparent data-active:text-white data-active:shadow-none dark:border-border dark:text-foreground dark:data-active:border-transparent dark:data-active:bg-transparent dark:data-active:text-white'
  return (
    <Tabs value={portal} onValueChange={(v) => onChange(v as Portal)}>
      <TabsList aria-label="Portal" className="relative h-auto gap-3 bg-transparent p-0">
        <span
          aria-hidden="true"
          className="pf-tab-fill absolute inset-y-0 left-0 w-36 rounded-full bg-(--pf-fill)"
          data-portal={portal}
        />
        <TabsTrigger value="school" className={tab}>
          School portal
        </TabsTrigger>
        <TabsTrigger value="console" className={tab}>
          DOST console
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
  'h-12 w-full justify-between rounded-full pr-2 pl-6 text-base font-bold active:scale-[0.98]'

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
      <div className="px-6 pt-5 md:px-8 md:pt-8">
        <PortalName portal={portal} />
      </div>

      {/* On a desktop the heading sits on the form's half; on phones the band carries it. */}
      <div className="hidden px-8 pt-5 md:block">
        <h1 className="text-[2.5rem] leading-[1.1] font-bold tracking-[-0.03em] text-foreground">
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
          <h2 className="text-sm font-bold">Prototype accounts</h2>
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
        {/* The colour panel, flat, in the portal's colour: the band at the top of the card on
            phones; on a desktop the half of the card over the portal that is not showing,
            sliding across on a switch. */}
        <div
          className={cn(
            'pf-panel relative bg-(--pf-fill) text-white md:absolute md:inset-y-0 md:left-1/2 md:z-10 md:w-1/2',
            portal === 'console' && 'md:-translate-x-full',
          )}
        >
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
                  <h2 className="text-[1.75rem] leading-[1.15] font-bold tracking-[-0.03em] text-balance">
                    <RiseWords text={COPY[p].otherTitle} />
                  </h2>
                  <p className="pf-lead max-w-[18rem] text-sm text-white/85">
                    {COPY[p].otherText}
                  </p>
                  <Button
                    variant="outline"
                    className="mt-2 h-11 gap-3 rounded-full border-white/70 bg-transparent pr-1.5 pl-5 text-sm font-bold text-white hover:border-white hover:bg-white/10 hover:text-white focus-visible:border-white focus-visible:ring-white/60 active:scale-[0.97] dark:border-white/70 dark:bg-transparent dark:hover:bg-white/10"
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
    label: 'CIT-U & Partner Universities',
    sub: 'Higher education institutions',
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

// A link to a part of the homepage. Normal clicks scroll smoothly without rewriting the
// hash; middle-click or copying the link preserves `#/home?section=<id>` so shared links
// and new tabs open directly at that section.
function HomeSectionLink({
  section,
  ...props
}: Omit<React.ComponentProps<'a'>, 'href' | 'onClick'> & { section: string }) {
  return (
    <a
      {...props}
      href={`#/home?section=${section}`}
      onClick={(event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        focusHomeSection(section)
      }}
    />
  )
}

// The photos behind the hero (photoLaptops is reserved for the closing CTA banner so the
// two bands never repeat the same image).
const HOME_PHOTOS = [photoTablet, photoRobotics]

// Hero background photography with a subtle 44x44px Pause/Play toggle (WCAG 2.2.2) so
// visitors can stop automatic crossfades at any time. With reduced motion, the first photo
// stays still and no toggle is shown.
function HomePhotos() {
  const [shown, setShown] = useState(0)
  const [reducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [paused, setPaused] = useState(false)
  const still = reducedMotion || paused

  useEffect(() => {
    if (still) return
    const timer = window.setInterval(
      () => setShown((i) => (i + 1) % HOME_PHOTOS.length),
      6000,
    )
    return () => window.clearInterval(timer)
  }, [still])

  return (
    <>
      <div className="portal-home__photos" aria-hidden="true">
        {HOME_PHOTOS.map((src, i) => (
          <img
            key={src}
            src={src}
            alt=""
            decoding="async"
            data-active={i === shown ? '' : undefined}
            data-leaving={
              !still && i === (shown + HOME_PHOTOS.length - 1) % HOME_PHOTOS.length
                ? ''
                : undefined
            }
          />
        ))}
      </div>
      {!reducedMotion && (
        <button
          type="button"
          className="portal-home__photo-toggle"
          aria-label={paused ? 'Play background photos' : 'Pause background photos'}
          aria-pressed={paused}
          onClick={() => setPaused((p) => !p)}
        >
          {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        </button>
      )}
    </>
  )
}

// Plain-language explanations for the eight SRS FR-CHK-004 return reasons, shown inside
// a progressive disclosure so scholars know what each status means without cluttering the
// main flow.
const RETURN_REASON_DETAILS: Record<string, string> = {
  Illegible: 'The scan or photo is blurry, cropped, or too dark to read.',
  'Wrong document': 'A different file was uploaded instead of the required form.',
  Incomplete: 'One or more pages, signatures, or required fields are missing.',
  'Wrong term': 'The document belongs to a different academic year or semester.',
  'Not certified': 'The copy lacks the registrar’s official seal or signature.',
  "Details don't match": 'Names, units, or grades differ from the scholar’s entered record.',
  Superseded: 'A newer version of this document replaces an older upload.',
  Other: 'Another issue applies; the checker includes a short written note.',
}

const DEMO_ACCOUNTS = [
  { role: 'scholar', label: 'Scholar · Bea Santiago' },
  { role: 'coordinator', label: 'Coordinator · Ruel Mendoza' },
  { role: 'regional', label: 'Regional · Ana Villareal' },
  { role: 'central', label: 'Central · Paolo Reyes' },
  { role: 'admin', label: 'Admin · Lara Domingo' },
] as const

function HomeProgressBar() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  })
  return (
    <motion.div
      className="portal-home__progress"
      style={{ scaleX }}
      aria-hidden="true"
    />
  )
}

// The foot of the homepage: a closing two-portal banner over a distinct photo under the
// same blue glass as the hero, then a dark panel whose top rises in one wide curve over
// the photo, with site links and a clearly separated prototype role switcher.
function HomeFooter() {
  const { signInAsRole } = useStore()
  const [demoOpen, setDemoOpen] = useState(false)

  return (
    <footer className="portal-home__footer">
      <div className="portal-home__closing">
        <div className="portal-home__closing-photo" aria-hidden="true">
          <img src={photoLaptops} alt="" decoding="async" loading="lazy" />
        </div>
        <motion.div
          variants={staggerContainerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
        >
          <motion.h2 variants={fadeUpVariants}>
            Sign in to <span className="portal-home__emph">SEIskolar</span>
          </motion.h2>
          <motion.p className="portal-home__closing-note" variants={fadeUpVariants}>
            Choose your university’s School portal or the DOST console to continue.
          </motion.p>
          <motion.div className="portal-home__hero-actions" variants={fadeUpVariants}>
            <motion.a
              className="portal-home__entry portal-home__entry--lg"
              href="#/sign-in?portal=school"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={SPRING_SNAPPY}
            >
              School portal <ArrowRight aria-hidden="true" />
            </motion.a>
            <motion.a
              className="portal-home__entry-secondary"
              href="#/sign-in?portal=console"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={SPRING_SNAPPY}
            >
              DOST console <ArrowRight aria-hidden="true" />
            </motion.a>
          </motion.div>
        </motion.div>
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
            and prototype data is saved only in your browser.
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

        <div className="portal-home__demo-bar">
          <button
            type="button"
            className="portal-home__demo-toggle"
            aria-expanded={demoOpen}
            aria-controls="prototype-demo-list"
            onClick={() => setDemoOpen((open) => !open)}
          >
            <span>Prototype quick sign-in</span>
            <ChevronDown
              aria-hidden="true"
              style={{ transform: demoOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
            />
          </button>
          <AnimatePresence initial={false}>
            {demoOpen && (
              <motion.div
                id="prototype-demo-list"
                key="demo-list"
                variants={disclosureVariants}
                initial="collapsed"
                animate="expanded"
                exit="collapsed"
                className="overflow-hidden"
              >
                <div className="portal-home__demo-list">
                  {DEMO_ACCOUNTS.map(({ role, label }) => (
                    <motion.button
                      key={role}
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => signInAsRole(role)}
                    >
                      {label} <ArrowRight aria-hidden="true" />
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </footer>
  )
}

function PublicLayout({
  isHome = false,
  activeSection = '',
  children,
}: {
  isHome?: boolean
  activeSection?: string
  children: React.ReactNode
}) {
  const { theme, toggleTheme } = useStore()
  const [scrolled, setScrolled] = useState(false)

  // The hero's photos reach up behind the header, so the two read as one panel.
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

  // Reliable sticky-header backdrop state for all browsers (including those without
  // CSS scroll-driven animations).
  useEffect(() => {
    if (!isHome) return
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [isHome])

  return (
    <MotionConfig reducedMotion="user">
      <div className={isHome ? 'portal-home' : 'portal-home portal-home--signin'}>
        <div className="portal-home__frame">
          {isHome && <HomeProgressBar />}

          <header
            ref={headerRef}
            className="portal-home__header"
            data-scrolled={isHome && scrolled ? '' : undefined}
          >
            <a className="portal-home__brand" href="#/home" aria-label="SEIskolar homepage">
              <span className="portal-home__brand-tile">
                <span className="portal-home__brand-crop">
                  <img src={dostLogo} alt="" width="447" height="447" />
                </span>
              </span>
              <span>SEIskolar</span>
            </a>

            {isHome && (
              <LayoutGroup id="home-nav">
                <nav aria-label="Homepage sections" className="portal-home__nav">
                  {HOME_SECTIONS.map(({ id, label }) => {
                    const isActive = activeSection === id
                    return (
                      <HomeSectionLink
                        key={id}
                        section={id}
                        aria-current={isActive ? 'location' : undefined}
                      >
                        <span>{label}</span>
                        {isActive && (
                          <motion.span
                            layoutId="home-nav-indicator"
                            className="portal-home__nav-indicator"
                            transition={SPRING_SNAPPY}
                            aria-hidden="true"
                          />
                        )}
                      </HomeSectionLink>
                    )
                  })}
                </nav>
              </LayoutGroup>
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
                <motion.a
                  className="portal-home__entry"
                  href="#/sign-in"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                >
                  Sign in <ArrowRight aria-hidden="true" />
                </motion.a>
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
    </MotionConfig>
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

// The loading screen before the homepage, after the loader on DOST-SEI's own site,
// sei.dost.gov.ph, which the team sent as a screen recording (6 December 2026): an
// emblem, a two-line statement and a line of small spaced capitals, centred, with one
// soft, slanted band of light crossing them from left to right. Plays once per page load
// on the homepage (#/ or #/home); coming back from sign-in does not replay it.
let homeIntroPending = /^#?\/?(home)?(\?|$)/.test(window.location.hash)

function HomeIntro({ onLeave, onDone }: { onLeave: () => void; onDone: () => void }) {
  return (
    <div
      aria-hidden="true"
      className="pf-intro fixed inset-0 z-100 grid place-items-center bg-background px-6"
      onAnimationStart={(e) => {
        if (e.target === e.currentTarget) onLeave()
      }}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) onDone()
      }}
    >
      <div className="pf-intro-sweep flex flex-col items-center gap-5 bg-background text-center">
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

export function HomepageScreen() {
  const { data, route } = useStore()
  const totalScholars = data.schools.reduce((sum, s) => sum + (s.scholarsCount || 0), 0)
  const activeSchools = data.schools.filter((s) => s.scholarsCount > 0).length
  const stats = [
    { value: totalScholars, label: 'undergraduate scholars' },
    { value: activeSchools, label: 'partner universities' },
    { value: data.regions.length, label: 'DOST Regional Offices' },
  ]
  const [phase, setPhase] = useState<'intro' | 'leaving' | 'done'>(
    homeIntroPending ? 'intro' : 'done',
  )
  useEffect(() => {
    homeIntroPending = false
  }, [])
  const ready = phase === 'done'
  const [activeSection, setActiveSection] = useState<string>(HOME_SECTIONS[0].id)
  const [reasonsOpen, setReasonsOpen] = useState(false)

  const targetSection = route.params.section
  useEffect(() => {
    if (!ready) return
    if (targetSection) {
      focusHomeSection(targetSection)
      return
    }
    window.scrollTo(0, 0)
  }, [ready, targetSection])

  // Track which top-level section is in view so the sticky nav glides its layoutId underline.
  useEffect(() => {
    const ids = HOME_SECTIONS.map((s) => s.id)
    const nodes = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el))
    if (!nodes.length) return
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)
        if (visible[0]?.target.id) setActiveSection(visible[0].target.id)
      },
      { rootMargin: '-20% 0px -55% 0px', threshold: [0, 0.25, 0.5] },
    )
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [])

  // Mark CSS-animated elements (status dots, strikethroughs, counters, top rules) once
  // they enter or pass above the viewport.
  const pageRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const nodes = Array.from(
      pageRef.current?.querySelectorAll<HTMLElement>('[data-css-reveal]') ?? [],
    )
    const pending = new Set(nodes)
    const show = (el: Element) => {
      el.setAttribute('data-shown', '')
      pending.delete(el as HTMLElement)
      observer.unobserve(el)
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            show(entry.target)
          }
        }
      },
      { threshold: 0 },
    )
    nodes.forEach((el) => observer.observe(el))
    const sweep = () => {
      for (const el of pending) {
        if (el.getBoundingClientRect().top < window.innerHeight) show(el)
      }
      if (pending.size === 0) window.removeEventListener('scroll', sweep)
    }
    sweep()
    window.addEventListener('scroll', sweep, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', sweep)
    }
  }, [])

  const schoolRoles = HOME_ROLES.filter((r) => r.portal === 'School portal')
  const consoleRoles = HOME_ROLES.filter((r) => r.portal === 'DOST console')

  return (
    <>
      {phase !== 'done' && (
        <HomeIntro onLeave={() => setPhase('leaving')} onDone={() => setPhase('done')} />
      )}
      <div ref={pageRef} inert={!ready} data-phase={phase}>
        <PublicLayout isHome activeSection={activeSection}>
          <section
            id="ledger-overview"
            className="portal-home__hero"
            aria-labelledby="portal-home-title"
            tabIndex={-1}
          >
            <motion.div
              className="portal-home__hero-inner"
              variants={heroContainerVariants}
              initial="hidden"
              animate={phase === 'intro' ? 'hidden' : 'visible'}
            >
              <div className="portal-home__hero-main">
                <motion.h1 id="portal-home-title" variants={fadeUpVariants}>
                  Submit and track your{' '}
                  <span className="portal-home__emph">scholarship requirements</span>
                </motion.h1>
                <motion.p className="portal-home__intro" variants={fadeUpVariants}>
                  SEIskolar is the online filing and benefits portal for DOST-SEI undergraduate
                  scholars, School Coordinators, and DOST offices. Upload your Periodic Report
                  each term, track verification, and follow stipend and tuition releases.
                </motion.p>
                <motion.div className="portal-home__hero-actions" variants={fadeUpVariants}>
                  <motion.a
                    className="portal-home__entry portal-home__entry--lg"
                    href="#/sign-in?portal=school"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    transition={SPRING_SNAPPY}
                  >
                    School portal <ArrowRight aria-hidden="true" />
                  </motion.a>
                  <motion.a
                    className="portal-home__entry-secondary"
                    href="#/sign-in?portal=console"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    transition={SPRING_SNAPPY}
                  >
                    DOST console <ArrowRight aria-hidden="true" />
                  </motion.a>
                </motion.div>
              </div>

              <div className="portal-home__hero-foot">
                <motion.p className="portal-home__portal-hint" variants={fadeUpVariants}>
                  Scholars &amp; School Coordinators use the School portal · DOST staff use the
                  DOST console
                </motion.p>
                <motion.div variants={fadeUpVariants}>
                  <HomeSectionLink
                    section="workflow-steps"
                    className="portal-home__learn-link"
                  >
                    See how it works <ArrowDown aria-hidden="true" />
                  </HomeSectionLink>
                </motion.div>
              </div>
            </motion.div>
          <HomePhotos />
        </section>

        <section
          id="workflow-steps"
          aria-labelledby="workflow-title"
          tabIndex={-1}
          className="portal-home__workflow"
        >
          <motion.div
            className="portal-home__workflow-intro"
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
          >
            <motion.h2 id="workflow-title" variants={fadeUpVariants}>
              How it works
            </motion.h2>
            <motion.p variants={fadeUpVariants}>
              Every term follows the same steps. Once all your mandatory documents are
              verified, you are cleared, and the Regional Office can include you in a
              release batch.
            </motion.p>
          </motion.div>
          <motion.ul
            className="portal-home__workflow-list"
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
          >
            {WORKFLOW.map(({ icon: Icon, title, detail }) => (
              <motion.li key={title} variants={fadeUpVariants} data-css-reveal="">
                <span className="portal-home__workflow-icon">
                  <Icon aria-hidden="true" />
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>{detail}</p>
                </div>
              </motion.li>
            ))}
          </motion.ul>
        </section>

        <section aria-labelledby="status-title" className="portal-home__status">
          <motion.div
            className="portal-home__section-head"
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
          >
            <motion.h2 id="status-title" variants={fadeUpVariants}>
              Document status
            </motion.h2>
            <motion.p variants={fadeUpVariants}>
              Each requirement you submit has one of five statuses, and it changes as the
              Regional Office reviews your file.
            </motion.p>
          </motion.div>
          <motion.ol
            className="portal-home__states"
            data-css-reveal=""
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
          >
            {FILING_STATES.map(({ id, label, detail }, i) => (
              <motion.li
                key={id}
                data-state={id}
                style={{ '--s': i } as React.CSSProperties}
                variants={fadeUpVariants}
              >
                <span className="portal-home__state-dot" aria-hidden="true" />
                <p>{label}</p>
                <span>{detail}</span>
              </motion.li>
            ))}
          </motion.ol>
          <motion.div
            className="portal-home__status-notes"
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
          >
            <motion.div variants={fadeUpVariants}>
              <h3>Reasons for returning a document</h3>
              <p>
                When a checker returns a file, they pick one of eight standard reasons.
                If “Other” is selected, they include a short explanation.
              </p>
              <div className="portal-home__reasons-disclosure">
                <button
                  type="button"
                  className="portal-home__reasons-toggle"
                  aria-expanded={reasonsOpen}
                  aria-controls="return-reasons-list"
                  onClick={() => setReasonsOpen((open) => !open)}
                >
                  <span>See all {RETURN_REASONS.length} return reasons</span>
                  <ChevronDown
                    aria-hidden="true"
                    style={{ transform: reasonsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {reasonsOpen && (
                    <motion.div
                      id="return-reasons-list"
                      key="reasons-list"
                      variants={disclosureVariants}
                      initial="collapsed"
                      animate="expanded"
                      exit="collapsed"
                      className="overflow-hidden"
                    >
                      <dl className="portal-home__reasons-list">
                        {RETURN_REASONS.map((reason) => (
                          <div key={reason}>
                            <dt>{reason}</dt>
                            <dd>{RETURN_REASON_DETAILS[reason] ?? ''}</dd>
                          </div>
                        ))}
                      </dl>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
            <motion.div
              className="portal-home__deadline"
              variants={fadeUpVariants}
              whileHover={{ y: -3 }}
              transition={SPRING_GENTLE}
            >
              <h3>Missed the deadline?</h3>
              <p>
                You can still submit. Nothing is forfeited, and any amount due to you is
                released in a later batch.
              </p>
            </motion.div>
          </motion.div>
        </section>

        <section aria-labelledby="why-title" className="portal-home__why">
          <motion.div
            className="portal-home__section-head"
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
          >
            <motion.h2 id="why-title" variants={fadeUpVariants}>
              Replacing the shared folders
            </motion.h2>
            <motion.p variants={fadeUpVariants}>
              Periodic Reports used to be submitted through shared Google Drive folders.
              SEIskolar keeps the same documents, but only the people who need them can
              open them.
            </motion.p>
          </motion.div>
          <motion.ul
            className="portal-home__changes"
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
          >
            {HOME_CHANGES.map(({ icon: Icon, title, before, now }) => (
              <motion.li
                key={title}
                data-css-reveal=""
                variants={fadeUpVariants}
                whileHover={{ y: -3 }}
                transition={SPRING_GENTLE}
              >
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
              </motion.li>
            ))}
          </motion.ul>
        </section>

        <section
          id="who-uses"
          aria-labelledby="roles-title"
          tabIndex={-1}
          className="portal-home__people-section"
        >
          <motion.div
            className="portal-home__section-head"
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
          >
            <motion.h2 id="roles-title" variants={fadeUpVariants}>
              Who uses SEIskolar
            </motion.h2>
            <motion.p variants={fadeUpVariants}>
              Five roles sign in through two portals, each seeing only the records they
              are authorized to manage.
            </motion.p>
          </motion.div>
          <div className="portal-home__portal-groups">
            <motion.div
              className="portal-home__portal-group"
              variants={fadeUpVariants}
              initial="hidden"
              whileInView="visible"
              viewport={VIEWPORT_ONCE}
            >
              <div className="portal-home__portal-group-head">
                <div>
                  <h3>School portal</h3>
                  <p>For university scholars and School Coordinators</p>
                </div>
                <motion.a
                  className="portal-home__group-cta"
                  href="#/sign-in?portal=school"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                >
                  Sign in <ArrowRight aria-hidden="true" />
                </motion.a>
              </div>
              <motion.ul
                className="portal-home__people"
                variants={staggerContainerVariants}
                initial="hidden"
                whileInView="visible"
                viewport={VIEWPORT_ONCE}
              >
                {schoolRoles.map(({ icon: Icon, name, detail }) => (
                  <motion.li key={name} variants={fadeUpVariants} data-css-reveal="">
                    <span className="portal-home__person-icon">
                      <Icon aria-hidden="true" />
                    </span>
                    <h4>{name}</h4>
                    <p>{detail}</p>
                  </motion.li>
                ))}
              </motion.ul>
            </motion.div>

            <motion.div
              className="portal-home__portal-group"
              variants={fadeUpVariants}
              initial="hidden"
              whileInView="visible"
              viewport={VIEWPORT_ONCE}
            >
              <div className="portal-home__portal-group-head">
                <div>
                  <h3>DOST console</h3>
                  <p>For DOST Regional, Central, and Admin staff</p>
                </div>
                <motion.a
                  className="portal-home__group-cta"
                  href="#/sign-in?portal=console"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                >
                  Sign in <ArrowRight aria-hidden="true" />
                </motion.a>
              </div>
              <motion.ul
                className="portal-home__people"
                variants={staggerContainerVariants}
                initial="hidden"
                whileInView="visible"
                viewport={VIEWPORT_ONCE}
              >
                {consoleRoles.map(({ icon: Icon, name, detail }) => (
                  <motion.li key={name} variants={fadeUpVariants} data-css-reveal="">
                    <span className="portal-home__person-icon">
                      <Icon aria-hidden="true" />
                    </span>
                    <h4>{name}</h4>
                    <p>{detail}</p>
                  </motion.li>
                ))}
              </motion.ul>
            </motion.div>
          </div>
        </section>

        <section
          id="dost-network"
          aria-labelledby="network-title"
          tabIndex={-1}
          className="portal-home__network"
        >
          <motion.div
            className="portal-home__network-heading"
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
          >
            <motion.h2 id="network-title" variants={fadeUpVariants}>
              Offices and schools
            </motion.h2>
            <motion.dl
              className="portal-home__stats"
              data-css-reveal=""
              variants={fadeUpVariants}
            >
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
            </motion.dl>
          </motion.div>
          <motion.ul
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
          >
            {DOST_MARKS.map((mark) => (
              <motion.li key={mark.id} variants={fadeUpVariants}>
                <DostNetworkLogo variant={mark.variant} />
                <div>
                  <p>{mark.label}</p>
                  <span>{mark.sub}</span>
                </div>
              </motion.li>
            ))}
          </motion.ul>
        </section>

        <section aria-labelledby="limits-title" className="portal-home__limits">
          <motion.h2
            id="limits-title"
            variants={fadeUpVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
          >
            What SEIskolar does not do
          </motion.h2>
          <motion.ul
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
          >
            {HOME_LIMITS.map(({ title, detail }) => (
              <motion.li key={title} variants={fadeUpVariants} data-css-reveal="">
                <p>{title}</p>
                <span>{detail}</span>
              </motion.li>
            ))}
          </motion.ul>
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
