import React from 'react'
import {
  LayoutGroup,
  animate,
  motion,
  useReducedMotion,
} from 'framer-motion'
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CircleX,
  Clock3,
  Inbox,
  RotateCcw,
  ScanSearch,
  Search,
  Send,
} from 'lucide-react'
import { cn } from 'cn'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  SPRING_BOUNCY,
  SPRING_PILL,
  SPRING_SNAPPY,
  fadeUpVariants,
  listContainerVariants,
  listItemVariants,
} from '../lib/motion.ts'

// Every status the prototype shows, as a small drawn icon plus a word in the status's
// colour: no tinted pill and no dot, which the team found generic (8 December 2026). The
// icon says what kind of state it is (done, waiting, being looked at, sent back, refused,
// not begun), so colour never carries the meaning alone.
//
// The colours follow the homepage's filing statuses (screens/portal-home.css, "Filing
// statuses"): a filing moving forward (submitted, under review) is blue, the homepage's
// accent; verified is green; returned is amber, as the homepage sets it apart. Waiting on
// someone else (a remittance sent, a proposal pending) is amber too, with a clock, and a
// refusal or dispute is red. Light mode uses the 700 shade (at least 4.5:1 on white cards
// and on the page, NFR-ACC-001) and dark mode the 300 shade (above 7:1 on the dark cards).
const TONES = {
  done: 'text-emerald-700 dark:text-emerald-300',
  moving: 'text-blue-700 dark:text-blue-300',
  waiting: 'text-amber-700 dark:text-amber-300',
  back: 'text-amber-700 dark:text-amber-300',
  refused: 'text-rose-700 dark:text-rose-300',
  idle: 'text-muted-foreground',
}

const STATUS_MAP = {
  verified: { label: 'Verified', tone: 'done', icon: CircleCheck },
  settled: { label: 'Settled', tone: 'done', icon: CircleCheck },
  released: { label: 'Released', tone: 'done', icon: CircleCheck },
  approved: { label: 'Approved', tone: 'done', icon: CircleCheck },
  ok: { label: 'Yes', tone: 'done', icon: CircleCheck },
  submitted: { label: 'Submitted', tone: 'moving', icon: Send },
  under_review: { label: 'Under review', tone: 'moving', icon: ScanSearch },
  sent: { label: 'Sent', tone: 'waiting', icon: Clock3 },
  received: { label: 'Received', tone: 'moving', icon: Inbox },
  pending: { label: 'Pending review', tone: 'waiting', icon: Clock3 },
  returned: { label: 'Returned', tone: 'back', icon: RotateCcw },
  disputed: { label: 'Disputed', tone: 'refused', icon: CircleAlert },
  rejected: { label: 'Rejected', tone: 'refused', icon: CircleX },
  bad: { label: 'No', tone: 'refused', icon: CircleX },
  not_started: { label: 'Not started', tone: 'idle', icon: CircleDashed },
  draft: { label: 'Draft', tone: 'idle', icon: CircleDashed },
  off: { label: 'Inactive', tone: 'idle', icon: CircleDashed },
}

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string
  label?: React.ReactNode
  className?: string
}) {
  const reduced = useReducedMotion()
  const meta = STATUS_MAP[status] || STATUS_MAP.off
  const IconComp = meta.icon
  return (
    <motion.span
      key={status}
      data-slot="status"
      data-status={status}
      initial={reduced ? false : { opacity: 0.7, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={SPRING_BOUNCY}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 text-xs leading-none font-semibold whitespace-nowrap',
        TONES[meta.tone],
        className,
      )}
    >
      <IconComp className="size-3.5 shrink-0" strokeWidth={2.25} aria-hidden="true" />
      {label || meta.label}
    </motion.span>
  )
}

// A screen's title, laid out after the inner pages of the CRM dashboard reel the team sent
// on 8 December 2026 (its Pipeline, Schedule and Growth pages): a quiet line of context
// above ("20 open commissions" there; the office, the term or a breadcrumb here), the
// title large, a line under it that sums up the page, and the page's one or
// two actions at the right. The context line was an uppercase label before; the reel sets
// it in plain sentence case, and so does this. eyebrow takes text or a node (the
// requirement screen passes its breadcrumb). The reel's tabs, when a page has them, go
// right under this (PageTabsList, below). The title is the homepage's heading: Raleway
// Bold with tight tracking (.portal-home__section-head h2 in portal-home.css).
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  badge,
}: {
  eyebrow?: React.ReactNode
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  badge?: React.ReactNode
}) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      variants={reduced ? undefined : fadeUpVariants}
      initial={reduced ? false : 'hidden'}
      animate="visible"
      className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
    >
      <div className="min-w-0 space-y-2">
        {eyebrow && <div className="text-sm text-muted-foreground">{eyebrow}</div>}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="font-heading text-[2rem] leading-[1.1] font-bold tracking-[-0.03em] text-foreground sm:text-[2.25rem]">
            {title}
          </h1>
          {badge}
        </div>
        {description && (
          <p className="max-w-[70ch] text-sm text-muted-foreground sm:text-[0.9375rem]">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:pb-0.5">
          {actions}
        </div>
      )}
    </motion.div>
  )
}

// The reel's page tabs: words on a hairline that runs the width of the page, the open one
// in the text colour with a 2px line under it, each with an optional count in a small
// pill ("Board 20"). They are shadcn's Tabs in its "line" style, so the screen keeps
// Radix's keyboard handling and its TabsContent panels:
//
//   <Tabs value={tab} onValueChange={setTab} className="gap-6">
//     <PageTabsList aria-label="…"><PageTab value="a" count={3}>A</PageTab>…</PageTabsList>
//     <TabsContent value="a">…</TabsContent>
//   </Tabs>
export function PageTabsList({
  className,
  ...props
}: React.ComponentProps<typeof TabsList>) {
  return (
    <TabsList
      variant="line"
      className={cn(
        // On a phone a long row of tabs scrolls sideways inside itself instead of widening
        // the page. The hairline is an inset shadow, not a border, so the open tab's line
        // (drawn at the bottom of the tab) still shows inside the scrolling row.
        'w-full justify-start gap-6 overflow-x-auto rounded-none p-0 shadow-[inset_0_-1px_0_var(--border)] [scrollbar-width:none] group-data-horizontal/tabs:h-auto touch:min-h-0',
        className,
      )}
      {...props}
    />
  )
}

export function PageTab({
  count,
  children,
  className,
  ...props
}: React.ComponentProps<typeof TabsTrigger> & { count?: number }) {
  return (
    <TabsTrigger
      className={cn(
        'h-11 flex-none rounded-none px-0.5 font-semibold text-muted-foreground group-data-horizontal/tabs:after:bottom-0 dark:text-muted-foreground',
        className,
      )}
      {...props}
    >
      {children}
      {count !== undefined && (
        <span className="text-xs leading-none font-medium text-muted-foreground tabular-nums">
          {count}
        </span>
      )}
    </TabsTrigger>
  )
}

// The reel's row of filter chips ("Everyone · Mira · Jonah …"): pills, the chosen one
// filled in the text colour. Each is a toggle button (aria-pressed) in a named group, so a
// screen reader says which one is on. Exactly one is on at a time.
export function FilterChips<T extends string>({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string
  value: T
  onChange: (value: T) => void
  options: { value: T; label: React.ReactNode; count?: number }[]
  className?: string
}) {
  const groupId = React.useId()
  const reduced = useReducedMotion()
  return (
    <LayoutGroup id={groupId}>
      <div
        role="group"
        aria-label={label}
        className={cn('flex flex-wrap gap-2', className)}
      >
        {options.map((o) => {
          const on = o.value === value
          return (
            <motion.button
              key={o.value}
              type="button"
              aria-pressed={on}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              transition={SPRING_SNAPPY}
              onClick={() => onChange(o.value)}
              className={cn(
                'relative isolate inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap transition-colors touch:min-h-11',
                on
                  ? 'text-background'
                  : 'bg-card text-muted-foreground ring-1 ring-border ring-inset hover:bg-muted hover:text-foreground',
              )}
            >
              {on && (
                <motion.span
                  layoutId={`${groupId}-active`}
                  transition={SPRING_PILL}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -z-10 rounded-full bg-foreground"
                />
              )}
              {o.label}
              {o.count !== undefined && (
                <span className={cn('tabular-nums', on ? 'opacity-75' : 'opacity-80')}>
                  {o.count}
                </span>
              )}
            </motion.button>
          )
        })}
      </div>
    </LayoutGroup>
  )
}

// The reel's search field, with the magnifier inside it, at the start of the filter row.
// Its corners are 10px like every other control (the unslop pass keeps pills for the filter
// chips only). Its label is for screen readers; the placeholder says what it searches.
export function SearchField({
  id,
  label,
  value,
  onChange,
  placeholder,
  className,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}) {
  return (
    <div className={cn('relative w-full sm:max-w-xs', className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        id={id}
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 rounded-[10px] bg-card pl-10"
      />
    </div>
  )
}

// A figure that counts up from zero when it first shows, as in the dashboard reel the team
// sent on 8 December 2026. Only plain figures count: a whole number ("370"), a number with
// a percent sign ("68%"), or a count of a total ("1 of 2"). Anything else (a date, a word)
// shows as it is. The count takes 0.9s and slows as it lands. With reduced motion, or
// before the first frame, the real value shows. Screen readers read the real value: the
// moving digits are hidden from them.
// An amount in pesos ("₱10,000") counts too, with its sign kept in front.
const COUNTABLE = /^(₱?)(\d{1,3}(?:,\d{3})*|\d+)(%| of \d+)?$/

export function CountUp({ value }: { value: React.ReactNode }) {
  const reduced = useReducedMotion()
  const text = typeof value === 'number' ? String(value) : value
  const match = typeof text === 'string' ? COUNTABLE.exec(text) : null
  const target = match ? Number(match[2].replace(/,/g, '')) : 0
  const [shown, setShown] = React.useState<number | null>(null)

  React.useEffect(() => {
    if (!match || reduced) {
      setShown(null)
      return
    }
    setShown(0)
    const controls = animate(0, target, {
      duration: 0.85,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setShown(Math.round(latest)),
    })
    return () => controls.stop()
    // Count again only when the figure itself or reduced-motion setting changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, typeof text === 'string' ? text : '', reduced])

  if (!match || shown === null) return <>{value}</>
  const digits = match[2].includes(',') ? shown.toLocaleString('en-US') : String(shown)
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {match[1]}
        {digits}
        {match[3] || ''}
      </span>
    </>
  )
}

// A statistic card, after the Vision UI dashboard's: the label, small and quiet; the
// figure, large, counting up as it shows; a line under it that says what the figure
// compares to ("of 6 required", "due 14 Feb"); and, when the screen gives one, an icon in
// a square of the brand blue at the right. The label and figure are set as the homepage's
// own figures are (.portal-home__stats in portal-home.css): the label in Raleway Light,
// the figure in Montserrat ExtraBold. An optional chip takes the icon's place. It lifts 3px
// under the pointer; not with reduced motion.
export function StatCard({
  label,
  value,
  hint,
  icon: IconComp,
  chip,
}: {
  label: React.ReactNode
  value: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ComponentType<{ className?: string }>
  chip?: React.ReactNode
}) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      variants={reduced ? undefined : fadeUpVariants}
      whileHover={reduced ? undefined : { y: -3 }}
      transition={SPRING_SNAPPY}
      className="group/stat h-full"
    >
      <Card className="h-full py-0 transition-shadow duration-300 ease-out group-hover/stat:shadow-[0_16px_32px_-16px_rgb(0_0_0/0.18)]">
        <CardContent className="relative flex h-full flex-col gap-1 p-5 sm:p-6">
          <div
            className={cn('flex items-start justify-between gap-3', IconComp && 'pr-14')}
          >
            <p className="font-heading text-[0.9375rem] font-light text-muted-foreground">
              {label}
            </p>
            {!IconComp && chip}
          </div>
          {IconComp && (
            <span
              aria-hidden="true"
              className="absolute top-5 right-5 grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground transition-transform duration-200 group-hover/stat:scale-105 motion-reduce:transition-none sm:top-6 sm:right-6"
            >
              <IconComp className="size-5" />
            </span>
          )}
          {/* A number or a short date takes the large size; a figure in words ("Documents
              outstanding") takes a smaller one, so it stays on one or two lines in a
              quarter-width card. mt-1 keeps the label and figure one group. With an icon,
              the figure keeps clear of it as the label does (pr-14): under a one-line label
              the figure sits level with the icon square, and a figure in words ran under it. */}
          <p
            className={cn(
              'mt-1 font-display leading-tight font-extrabold tracking-[-0.03em] tabular-nums',
              typeof value === 'string' && value.length > 12 ? 'text-xl' : 'text-[1.75rem]',
              IconComp && 'pr-14',
            )}
          >
            <CountUp value={value} />
          </p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </CardContent>
      </Card>
    </motion.div>
  )
}

// The SEIskolar mark's S, drawn as a line: the large graphic that bleeds off the corner of a
// feature card, as Spark's asterisk does. Decoration only.
function SparkMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
      <path
        d="M26.5 13.2c-1.5-1.8-3.8-2.8-6.5-2.8-4 0-6.7 2.1-6.7 5.1 0 6.6 13.6 3.9 13.6 10 0 3-2.9 5.1-6.9 5.1-3 0-5.5-1.1-7.2-3.1"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

// The feature card that leads a dashboard, in the place of Vision UI's welcome card: the
// one card filled with the brand blue, the same in every portal, with a small tag, a date
// line, a headline in the homepage's Raleway Bold, a line of detail and an optional link,
// all in white (about 7:1 on the light theme's blue, 5.7:1 on the dark theme's). The
// SEIskolar S bleeds off its lower right corner, faint.
export function FeatureCard({
  tag,
  tagIcon: TagIcon,
  meta,
  title,
  children,
  action,
  tone = 'primary',
  media,
  className,
}: {
  tag?: React.ReactNode
  tagIcon?: React.ComponentType<{ className?: string }>
  meta?: React.ReactNode
  title: React.ReactNode
  children?: React.ReactNode
  action?: { label: string; onClick: () => void }
  tone?: 'primary' | 'warning' | 'success'
  media?: React.ReactNode
  className?: string
}) {
  const reduced = useReducedMotion()
  const toneClass =
    tone === 'warning'
      ? 'bg-amber-700 text-white dark:bg-amber-800'
      : tone === 'success'
        ? 'bg-emerald-700 text-white dark:bg-emerald-800'
        : 'bg-primary text-white'

  return (
    <motion.section
      variants={reduced ? undefined : fadeUpVariants}
      className={cn(
        'relative isolate flex flex-col gap-3 overflow-hidden rounded-2xl p-6 shadow-[0_8px_24px_rgb(0_0_0/0.08)] sm:p-7',
        toneClass,
        className,
      )}
    >
      <SparkMark className="pointer-events-none absolute -right-9 -bottom-11 -z-10 size-36 text-white/15" />
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-2.5">
          {tag && (
            <p className="inline-flex w-fit items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold text-white">
              {TagIcon && <TagIcon className="size-3.5" aria-hidden="true" />}
              {tag}
            </p>
          )}
          {meta && <p className="text-xs text-white/85">{meta}</p>}
          <h2 className="max-w-[26ch] font-heading text-xl leading-snug font-bold tracking-[-0.015em]">
            {title}
          </h2>
          {children && (
            <div className="max-w-[40ch] text-sm text-white/90">{children}</div>
          )}
        </div>
        {media && <div className="shrink-0">{media}</div>}
      </div>
      {action && (
        <motion.button
          type="button"
          onClick={action.onClick}
          whileHover={reduced ? undefined : { scale: 1.02 }}
          whileTap={reduced ? undefined : { scale: 0.98 }}
          transition={SPRING_SNAPPY}
          className="group/action mt-auto inline-flex w-fit items-center gap-1.5 rounded-lg bg-white/15 px-3.5 py-2 text-left text-sm font-semibold text-white transition-colors hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none touch:min-h-11"
        >
          {action.label}
          <ArrowRight
            className="size-4 transition-transform group-hover/action:translate-x-0.5 motion-reduce:transition-none"
            aria-hidden="true"
          />
        </motion.button>
      )}
    </motion.section>
  )
}

// The scholar's view of a release or a tuition settlement. Each step's state is drawn (a
// check, a ringed dot, a hollow circle) and also said in words a screen reader reads before
// the title ("Done:", "Current step:", "To come:"); the current step also carries
// aria-current="step", so the list says where things stand without relying on the icons.
const STEP_STATE_WORDS = { done: 'Done: ', now: 'Current step: ', todo: 'To come: ' }

export function StepTimeline({ steps }) {
  const reduced = useReducedMotion()
  return (
    <motion.ol
      variants={reduced ? undefined : listContainerVariants}
      initial={reduced ? false : 'hidden'}
      animate="visible"
      className="relative space-y-5 border-l border-border pl-6"
    >
      {steps.map((step, idx) => {
        const isDone = step.status === 'done'
        const isNow = step.status === 'now'
        return (
          <motion.li
            key={idx}
            variants={reduced ? undefined : listItemVariants}
            className="relative"
            aria-current={isNow ? 'step' : undefined}
          >
            <span
              aria-hidden="true"
              className={cn(
                'absolute -left-[33px] top-0.5 flex size-4 items-center justify-center rounded-full bg-background',
                isDone && 'text-emerald-600 dark:text-emerald-400',
                isNow && 'text-primary-text',
                !isDone && !isNow && 'text-muted-foreground/50',
              )}
            >
              {/* The current step's ring is drawn in --primary-text, the school's colour or
                  a darker shade of it that stands out on the page (WCAG 1.4.11). */}
              {isDone ? (
                <CheckCircle2 className="size-4 fill-emerald-500/15" />
              ) : isNow ? (
                <span className="relative flex size-4 items-center justify-center rounded-full border-2 border-primary-text bg-primary-text/15">
                  {!reduced && (
                    <motion.span
                      className="absolute inset-0 rounded-full border border-primary-text"
                      animate={{ scale: [1, 1.65], opacity: [0.6, 0] }}
                      transition={{
                        duration: 1.8,
                        repeat: Infinity,
                        ease: 'easeOut',
                      }}
                    />
                  )}
                  <span className="size-1.5 rounded-full bg-primary-text" />
                </span>
              ) : (
                <Circle className="size-3.5" />
              )}
            </span>
            <p
              className={cn(
                'text-sm leading-snug',
                isNow
                  ? 'font-semibold text-foreground'
                  : isDone
                    ? 'font-medium text-foreground'
                    : 'text-muted-foreground',
              )}
            >
              <span className="sr-only">
                {STEP_STATE_WORDS[step.status] || STEP_STATE_WORDS.todo}
              </span>
              {step.title}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">{step.when}</p>
          </motion.li>
        )
      })}
    </motion.ol>
  )
}

export function Breadcrumbs({ items }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
    >
      {items.map((item, idx) => (
        <React.Fragment key={idx}>
          {idx > 0 && <span>/</span>}
          {item.onClick ? (
            <button
              type="button"
              onClick={item.onClick}
              className="font-medium text-foreground/80 underline-offset-4 hover:text-foreground hover:underline touch:-mx-1.5 touch:-my-3.5 touch:px-1.5 touch:py-3.5"
            >
              {item.label}
            </button>
          ) : (
            <span className="font-medium text-foreground">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  )
}
