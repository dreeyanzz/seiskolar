import React, { useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Banknote,
  FileCheck,
  GraduationCap,
  LockKeyhole,
  Moon,
  ShieldAlert,
  Sun,
} from 'lucide-react'
import { useStore } from '../context/StoreContext.jsx'
import { Mark } from '../components/Icons.jsx'
import dostLogo from '../assets/dost-logo.png'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import './portal-home.css'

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

export function SignInScreen() {
  const { data, route, session, setPortalPreview, signInAsRole } = useStore()
  const portal =
    (route.params.portal || session.portalPreview) === 'console' ? 'console' : 'school'
  const citu = data.schools.find((s) => s.id === 'citu') || data.schools[0]

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const demoEmail =
    portal === 'console' ? 'ana.villareal@example.test' : 'bea.santiago@example.test'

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

  const quickRoles =
    portal !== 'console'
      ? [
          {
            roleId: 'scholar',
            label: 'Scholar · Bea',
            onSelect: () => signInAsRole('scholar'),
          },
          {
            roleId: 'coordinator',
            label: 'School Coordinator · Ruel',
            onSelect: () => signInAsRole('coordinator'),
          },
          {
            roleId: 'unassigned',
            label: 'Unassigned account',
            onSelect: () =>
              signInAsRole('unassigned', { email: 'bea.santiago@example.test' }),
          },
        ]
      : [
          {
            roleId: 'regional',
            label: 'Regional · Ana',
            onSelect: () => signInAsRole('regional'),
          },
          {
            roleId: 'central',
            label: 'Central · Paolo',
            onSelect: () => signInAsRole('central'),
          },
          {
            roleId: 'admin',
            label: 'Admin · Lara',
            onSelect: () => signInAsRole('admin'),
          },
        ]

  useEffect(() => {
    document.getElementById('sign-in-title')?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [])

  const form = (
    <>
      <div className="portal-home__panel-header">
        <div className="portal-home__panel-context">
          {portal === 'school' && (
            <span className="size-8 shrink-0">
              <Mark kind="school" primary={citu.primaryColor} accent={citu.accentColor} />
            </span>
          )}
          <div>
            <p>
              {portal === 'console' ? 'DOST-SEI Console' : `${citu.short} Scholar Portal`}
            </p>
            <span>AY 2026–2027</span>
          </div>
        </div>
        <button
          type="button"
          className="portal-home__preview"
          onClick={() => {
            setEmail(demoEmail)
            setPassword('wrong')
            setErrorMsg('Wrong email or password.')
          }}
        >
          Preview error
        </button>
      </div>

      {errorMsg && (
        <Alert variant="destructive" role="alert" className="mb-4">
          <AlertCircle className="size-4" />
          <AlertTitle>Sign-in failed</AlertTitle>
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit}>
        <div className="portal-home__fields">
          <div>
            <Label htmlFor="signin-email">Email</Label>
            <Input
              id="signin-email"
              type="email"
              autoComplete="username"
              aria-invalid={Boolean(errorMsg)}
              placeholder={demoEmail}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="signin-password">Password</Label>
            <Input
              id="signin-password"
              type="password"
              autoComplete="current-password"
              aria-invalid={Boolean(errorMsg)}
              placeholder="Enter password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          <Button type="submit" className="portal-home__submit">
            Sign in <ArrowRight aria-hidden="true" />
          </Button>
        </div>
      </form>

      <div className="portal-home__roles" role="group" aria-label="Demo roles">
        <p aria-hidden="true">Demo roles</p>
        {quickRoles.map((item) => (
          <button key={item.roleId} type="button" onClick={item.onSelect}>
            {item.label}
          </button>
        ))}
      </div>
    </>
  )

  return (
    <PublicLayout>
      <section className="portal-home__signin" aria-labelledby="sign-in-title">
        <div className="portal-home__signin-heading">
          <h1 id="sign-in-title" tabIndex={-1}>
            Sign in to SEIskolar
          </h1>
          <p>Choose your portal to continue.</p>
        </div>
        <div className="portal-home__panel">
          <Tabs
            value={portal}
            onValueChange={(value) => {
              setEmail('')
              setPassword('')
              setErrorMsg('')
              setPortalPreview(value)
            }}
          >
            <TabsList aria-label="Portal" className="portal-home__tabs">
              <TabsTrigger value="school">School Portal</TabsTrigger>
              <TabsTrigger value="console">DOST Console</TabsTrigger>
            </TabsList>
            <TabsContent value="school">{portal === 'school' && form}</TabsContent>
            <TabsContent value="console">{portal === 'console' && form}</TabsContent>
          </Tabs>
        </div>
      </section>
    </PublicLayout>
  )
}

export function NoAccessScreen() {
  const { data, session, signOut } = useStore()
  const citu = data.schools.find((s) => s.id === 'citu') || data.schools[0]

  // Rendered outside AppShell, so it brings its own <main> and <h1> (WCAG 1.3.1, 2.4.6).
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="size-9 shrink-0">
              <Mark kind="school" primary={citu.primaryColor} accent={citu.accentColor} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{citu.name}</p>
              <p className="text-xs text-muted-foreground">Scholar Portal</p>
            </div>
          </div>
          <div className="flex size-10 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
            <LockKeyhole className="size-5" />
          </div>
          <CardTitle className="text-xl">
            <h1>Your account isn't ready yet</h1>
          </CardTitle>
          <CardDescription className="font-mono text-xs">
            Signed in as {session.email || 'bea.santiago@example.test'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p className="text-foreground">
            Your account has no role, region or school yet, so there is nothing to show
            you.
          </p>
          <p>Your DOST Regional Office sets up scholar accounts.</p>
        </CardContent>
        <CardFooter>
          <Button variant="outline" className="w-full" onClick={() => signOut('school')}>
            Sign out
          </Button>
        </CardFooter>
      </Card>
    </main>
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
