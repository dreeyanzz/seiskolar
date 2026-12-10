import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  History,
  Inbox,
  Maximize2,
  Users,
} from 'lucide-react'
import { useStore } from '../context/StoreContext.jsx'
import { Mark } from '../components/Icons.jsx'
import { RETURN_REASONS } from '../data/initialState.js'
import { GradesDocument } from '../components/GradesDocument.jsx'
import {
  DEMO_TODAY_ISO,
  countdownText,
  daysFromToday,
  isoToLong,
  longToIso,
} from '../lib/dates.ts'
import {
  Breadcrumbs,
  FilterChips,
  PageHeader,
  PageTab,
  PageTabsList,
  SearchField,
  StatCard,
  StatusBadge,
} from '../components/ui-helpers.tsx'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

export function RegionalHome() {
  const { data, navigate } = useStore()
  const totalScholars = data.schools.reduce((acc, s) => acc + s.scholarsCount, 0)
  const beaCleared = data.scholars.find((s) => s.id === 's-bea')?.cleared
  const totalCleared =
    data.schools.reduce((acc, s) => acc + s.clearedCount, 0) + (beaCleared ? 1 : 0)
  const activeQueueCount = data.filings.filter(
    (f) => f.state === 'submitted' || f.state === 'under_review',
  ).length

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="DOST-VII · 20 September 2026"
        title="Schools in the region"
        description="Each school's current term: who is cleared, and who is not yet"
        actions={
          <Button onClick={() => navigate('regional-queue')}>Open the queue</Button>
        }
      />

      {/* .portal-stagger: the cards come in one after another (index.css, Portal motion). */}
      <div className="portal-stagger grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Scholars this term" value={totalScholars} icon={Users} />
        <StatCard
          label="Cleared"
          value={totalCleared}
          hint={`${totalScholars ? Math.round((totalCleared / totalScholars) * 100) : 0}% of region`}
          icon={CheckCircle2}
        />
        <StatCard
          label="Filings waiting for a check"
          value={activeQueueCount}
          icon={Inbox}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>By school</CardTitle>
          <CardDescription>
            Click a school to open its pending filings in the queue
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="card-flush overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>School</TableHead>
                  <TableHead>Term and deadline</TableHead>
                  <TableHead>Cleared</TableHead>
                  <TableHead className="text-right">Outstanding</TableHead>
                  <TableHead className="text-right">Not verified</TableHead>
                  <TableHead className="text-right">Oldest not filed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.schools.map((school) => {
                  const term = data.terms.find((t) => t.schoolId === school.id)
                  const cleared =
                    school.id === 'citu' && beaCleared
                      ? school.clearedCount + 1
                      : school.clearedCount
                  const outstanding = Math.max(0, school.scholarsCount - cleared)
                  const notVerified =
                    school.id === 'citu' && beaCleared
                      ? Math.max(0, school.notYetVerifiedCount - 1)
                      : school.notYetVerifiedCount
                  const pct = school.scholarsCount
                    ? Math.round((cleared / school.scholarsCount) * 100)
                    : 0
                  return (
                    <TableRow key={school.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2.5">
                          <span className="size-7 shrink-0">
                            <Mark
                              kind="school"
                              schoolId={school.id}
                              schoolName={school.short}
                              logoUrl={school.logoUrl}
                              primary={school.primaryColor}
                              accent={school.accentColor}
                            />
                          </span>
                          {school.scholarsCount > 0 ? (
                            <button
                              type="button"
                              className="text-left font-medium text-primary-text underline-offset-4 hover:underline touch:-mx-1 touch:-my-3.5 touch:px-1 touch:py-3.5"
                              onClick={() =>
                                navigate('regional-queue', { school: school.id })
                              }
                            >
                              {school.short}
                            </button>
                          ) : (
                            <span>{school.short}</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {term
                          ? `${term.name.split(',')[0]} · ${term.deadlineShort}`
                          : 'No term on its calendar yet'}
                      </TableCell>
                      <TableCell>
                        {school.scholarsCount > 0 ? (
                          <div className="flex min-w-32 items-center gap-2.5">
                            <Progress value={pct} className="h-1.5 w-16" />
                            <span className="font-mono text-xs tabular-nums">
                              {cleared}/{school.scholarsCount}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            No scholars yet
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {school.scholarsCount > 0 ? outstanding : '–'}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {school.scholarsCount > 0 ? notVerified : '–'}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {school.oldestNotFiledDays !== null
                          ? `${school.oldestNotFiledDays} days`
                          : '–'}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export function RegionalTermSetup() {
  const { data, saveTermSetup } = useStore()
  const [schoolId, setSchoolId] = useState('citu')
  const schoolTerms = data.terms.filter((t) => t.schoolId === schoolId)
  const [termId, setTermId] = useState(schoolTerms[0]?.id || '')

  const selectedSchool = data.schools.find((s) => s.id === schoolId)
  const activeTerm = schoolTerms.find((t) => t.id === termId) || schoolTerms[0] || null

  const [checklist, setChecklist] = useState(
    activeTerm?.checklist || {
      reg: { enabled: true, mandatory: true },
      grades: { enabled: true, mandatory: true },
    },
  )
  // The deadline is picked as a real date (ISO in the input) and saved in the long form
  // the other screens show. A new deadline can't be in the past; a past one that was
  // already saved is kept as it is, so opening an old term doesn't flag it.
  const savedDeadlineIso = longToIso(activeTerm?.deadline || '')
  const [deadline, setDeadline] = useState(savedDeadlineIso)
  const [deadlineError, setDeadlineError] = useState('')

  useEffect(() => {
    if (activeTerm) {
      setChecklist(
        activeTerm.checklist || {
          reg: { enabled: false, mandatory: true },
          grades: { enabled: false, mandatory: true },
        },
      )
      setDeadline(longToIso(activeTerm.deadline || ''))
      setDeadlineError('')
    }
  }, [activeTerm?.id])

  const handleSchoolChange = (nextSchoolId: string) => {
    setSchoolId(nextSchoolId)
    const first = data.terms.find((t) => t.schoolId === nextSchoolId)
    setTermId(first?.id || '')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="DOST-VII"
        title="Terms: checklist and deadline"
        description="Each school adds its own terms. For each one, choose what scholars file, and by when."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {activeTerm ? (
            <Card>
              <CardHeader>
                <CardTitle>
                  {selectedSchool?.short} · {activeTerm.name}
                </CardTitle>
                <CardDescription>
                  {activeTerm.dates} · filing opens {activeTerm.filingOpens} · from{' '}
                  {selectedSchool?.short}'s calendar
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label>The checklist</Label>
                  <div className="card-flush divide-y">
                    {(['reg', 'grades'] as const).map((key) => {
                      const req = data.requirementNames[key]
                      const item = checklist[key] || {
                        enabled: false,
                        mandatory: true,
                      }
                      return (
                        <div
                          className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5"
                          key={key}
                        >
                          <label className="flex cursor-pointer items-start gap-3">
                            <Checkbox
                              checked={item.enabled}
                              onCheckedChange={(checked) =>
                                setChecklist((prev) => ({
                                  ...prev,
                                  [key]: { ...item, enabled: Boolean(checked) },
                                }))
                              }
                            />
                            <div className="space-y-0.5">
                              <p className="text-sm font-medium">{req.dostName}</p>
                              <p className="text-xs text-muted-foreground">
                                {selectedSchool?.short} calls it {req.schoolName}
                                {key === 'grades'
                                  ? ' · scholars type their grade lines'
                                  : ''}
                              </p>
                            </div>
                          </label>

                          <label className="flex cursor-pointer items-center gap-2 text-sm touch:min-h-11">
                            <Checkbox
                              disabled={!item.enabled}
                              checked={item.mandatory}
                              onCheckedChange={(checked) =>
                                setChecklist((prev) => ({
                                  ...prev,
                                  [key]: {
                                    ...item,
                                    mandatory: Boolean(checked),
                                  },
                                }))
                              }
                            />
                            Mandatory
                          </label>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="term-setup-deadline">Compliance deadline</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      type="date"
                      id="term-setup-deadline"
                      className="w-auto"
                      min={DEMO_TODAY_ISO}
                      value={deadline}
                      aria-invalid={deadlineError ? true : undefined}
                      aria-describedby="term-setup-deadline-help"
                      onChange={(e) => {
                        setDeadline(e.target.value)
                        setDeadlineError('')
                      }}
                    />
                    {deadline && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setDeadline('')
                          setDeadlineError('')
                        }}
                      >
                        No deadline
                      </Button>
                    )}
                  </div>
                  {deadlineError ? (
                    <p
                      id="term-setup-deadline-help"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {deadlineError}
                    </p>
                  ) : (
                    <p
                      id="term-setup-deadline-help"
                      className="text-xs text-muted-foreground"
                    >
                      {deadline
                        ? `In Philippine time. Scholars see a countdown to it: ${countdownText(deadline)}.`
                        : 'No deadline: scholars see the checklist without a countdown.'}
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  onClick={() => {
                    if (
                      deadline &&
                      deadline !== savedDeadlineIso &&
                      daysFromToday(deadline) < 0
                    ) {
                      setDeadlineError(
                        `Pick ${isoToLong(DEMO_TODAY_ISO)} or later. A deadline that has passed can't be met.`,
                      )
                      document.getElementById('term-setup-deadline')?.focus()
                      return
                    }
                    saveTermSetup({
                      termId: activeTerm.id,
                      checklist,
                      deadline: isoToLong(deadline),
                    })
                  }}
                >
                  Save the checklist and deadline
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>No terms on {selectedSchool?.short}'s calendar yet</CardTitle>
                <CardDescription>
                  The school's coordinator adds terms on their Academic calendar screen
                  first.
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </div>

        <aside>
          <Card>
            <CardHeader>
              <CardTitle>Terms on the calendars</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="term-setup-school">School</Label>
                <Select value={schoolId} onValueChange={handleSchoolChange}>
                  <SelectTrigger id="term-setup-school" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {data.schools.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.short}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                {schoolTerms.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No terms added yet.</p>
                ) : (
                  schoolTerms.map((t) => {
                    const isSet =
                      t.checklist?.reg?.enabled || t.checklist?.grades?.enabled
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTermId(t.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                          activeTerm?.id === t.id
                            ? 'border-primary/40 bg-accent'
                            : 'hover:bg-muted/50'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="line-clamp-2 text-sm font-medium" title={t.name}>
                            {t.name}
                          </p>
                          <p className="line-clamp-2 text-xs text-muted-foreground">
                            {t.deadline ? `Deadline ${t.deadline}` : t.addedLabel}
                          </p>
                        </div>
                        <StatusBadge
                          status={isSet ? 'verified' : 'off'}
                          label={isSet ? 'Set' : 'No checklist'}
                        />
                      </button>
                    )
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}

// The states the queue's tabs offer, in order. "To check" is what the queue opened on
// before (submitted and under review together); the others were the State list's options.
const QUEUE_TABS = [
  { value: 'active', label: 'To check' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'under_review', label: 'Under review' },
  { value: 'returned', label: 'Returned' },
  { value: 'verified', label: 'Verified' },
  { value: 'all', label: 'All' },
]

const inQueueState = (state: string, tab: string) =>
  tab === 'all' ||
  (tab === 'active' ? state === 'submitted' || state === 'under_review' : state === tab)

export function RegionalQueue() {
  const { data, route, navigate, claimFiling, activeRole } = useStore()
  const [search, setSearch] = useState('')
  const [schoolFilter, setSchoolFilter] = useState(route.params.school || 'all')
  const [stateFilter, setStateFilter] = useState('active')
  const [reqFilter, setReqFilter] = useState('all')
  const [onlyUnclear, setOnlyUnclear] = useState(true)
  const [onlyMine, setOnlyMine] = useState(false)

  // Every filter but the state, so each tab can say how many filings it holds.
  const inScope = useMemo(() => {
    const q = search.trim().toLowerCase()
    const myName = (activeRole?.who || '').toLowerCase()
    return data.filings.filter((f: any) => {
      if (
        q &&
        !f.scholarName.toLowerCase().includes(q) &&
        !f.scholarNumber.toLowerCase().includes(q)
      ) {
        return false
      }
      if (schoolFilter !== 'all' && f.schoolId !== schoolFilter) return false
      if (reqFilter !== 'all' && f.requirementKey !== reqFilter) return false
      if (onlyUnclear && f.cleared) return false
      if (onlyMine && (f.claimedBy || '').toLowerCase() !== myName) return false
      return true
    })
  }, [
    data.filings,
    search,
    schoolFilter,
    reqFilter,
    onlyUnclear,
    onlyMine,
    activeRole?.who,
  ])
  const filtered = inScope.filter((f) => inQueueState(f.state, stateFilter))

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="DOST-VII · 20 September 2026"
        title="Queue"
        description="Filings from the region's schools, oldest first"
      />

      {/* Laid out as the reel's Pipeline page: tabs under the title (here, the filing's
          state, each with its count), then a row with the search field and a chip for
          each school, then the list. */}
      <Tabs value={stateFilter} onValueChange={setStateFilter} className="gap-5">
        <PageTabsList aria-label="Filing state">
          {QUEUE_TABS.map((t) => (
            <PageTab
              key={t.value}
              value={t.value}
              count={inScope.filter((f) => inQueueState(f.state, t.value)).length}
            >
              {t.label}
            </PageTab>
          ))}
        </PageTabsList>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <SearchField
            id="q-search"
            label="Search scholar"
            placeholder="Search scholars"
            value={search}
            onChange={setSearch}
          />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Select value={reqFilter} onValueChange={setReqFilter}>
              <SelectTrigger
                aria-label="Requirement"
                className="h-9 w-auto rounded-[10px] bg-card px-4"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All requirements</SelectItem>
                <SelectItem value="reg">Registration Form</SelectItem>
                <SelectItem value="grades">Certified Report of Grades</SelectItem>
              </SelectContent>
            </Select>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium touch:min-h-11">
              <Checkbox
                checked={onlyUnclear}
                onCheckedChange={(v) => setOnlyUnclear(Boolean(v))}
              />
              Not yet cleared only
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium touch:min-h-11">
              <Checkbox
                checked={onlyMine}
                onCheckedChange={(v) => setOnlyMine(Boolean(v))}
              />
              Claimed by me
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <FilterChips
            label="School"
            value={schoolFilter}
            onChange={setSchoolFilter}
            options={[
              { value: 'all', label: 'All schools' },
              ...data.schools.map((s) => ({ value: s.id, label: s.short })),
            ]}
          />
          <p className="text-xs text-muted-foreground">
            {filtered.length} {filtered.length === 1 ? 'filing' : 'filings'} · Oldest
            first
          </p>
        </div>

        <TabsContent value={stateFilter}>
          {/* The queue's rows are tiles inside the card, like every table in a card
              (card-flush in index.css). */}
          <Card>
            <CardContent>
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  No filings match. Try the “All” tab, or another school.
                </div>
              ) : (
                <div className="card-flush overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Filed</TableHead>
                        <TableHead>Scholar</TableHead>
                        <TableHead>School</TableHead>
                        <TableHead>Requirement</TableHead>
                        <TableHead>State</TableHead>
                        <TableHead>Deadline</TableHead>
                        <TableHead className="text-right" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map((f) => {
                        const dostName = data.requirementNames[f.requirementKey]?.dostName
                        const stateLabel =
                          f.state === 'under_review'
                            ? `Under review: ${f.claimedBy}`
                            : undefined
                        return (
                          <TableRow key={f.id}>
                            <TableCell className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                              {f.filedDate}
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              <div className="flex items-center gap-3">
                                {/* The reel's cards lead with a person's initials in a
                                    small circle. */}
                                <span
                                  aria-hidden="true"
                                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-card text-xs font-medium text-foreground"
                                >
                                  {f.scholarName
                                    .split(' ')
                                    .map((p) => p.charAt(0))
                                    .join('')
                                    .slice(0, 2)}
                                </span>
                                <div>
                                  <p className="font-medium">{f.scholarName}</p>
                                  <p className="font-mono text-xs text-muted-foreground">
                                    {f.scholarNumber}
                                  </p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>{f.schoolName}</TableCell>
                            <TableCell>{dostName}</TableCell>
                            <TableCell>
                              <StatusBadge status={f.state} label={stateLabel} />
                            </TableCell>
                            <TableCell className="text-sm whitespace-nowrap text-muted-foreground">
                              {f.deadlineLabel?.toLowerCase().includes('past') ? (
                                <span className="inline-flex items-center gap-1 rounded-md bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive">
                                  {f.deadlineLabel}
                                </span>
                              ) : (
                                f.deadlineLabel
                              )}
                            </TableCell>
                            <TableCell className="text-right whitespace-nowrap">
                              <Button
                                size="sm"
                                variant={f.state === 'submitted' ? 'default' : 'outline'}
                                onClick={() => {
                                  // "Claim" claims the filing and opens it in one step
                                  // (FR-CHK-002), so the checker doesn't claim it twice.
                                  if (f.state === 'submitted') claimFiling(f.id)
                                  navigate('regional-review', { filingId: f.id })
                                }}
                              >
                                {f.state === 'submitted' ? 'Claim' : 'View'}
                              </Button>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

// The V, R and Esc hints on the decision buttons. They show only while focus is inside the
// decision panel (the group/decision wrapper), which is exactly when those keys work, and
// only from 768px, where a keyboard is likely.
const KEY_HINT =
  'ml-1.5 hidden rounded border border-current/30 px-1 font-mono text-[10px] leading-4 opacity-80 md:group-focus-within/decision:inline-block'

export function RegionalReview() {
  const {
    data,
    activeRole,
    route,
    navigate,
    claimFiling,
    releaseClaim,
    verifyFiling,
    returnFiling,
    getDocumentUrl,
    showToast,
    syncing,
  } = useStore()
  const filing =
    data.filings.find((f) => f.id === route.params.filingId) ||
    data.filings.find((f) => f.id === 'f-bea-grades') ||
    data.filings[0]

  const [returningMode, setReturningMode] = useState(false)
  // Starts empty for every filing, as the high-fidelity screen shows: no reason is
  // preselected and no remark is carried over from another scholar's filing.
  const [reason, setReason] = useState('')
  const [remarks, setRemarks] = useState('')
  const [err, setErr] = useState('')
  const [storedPreviewUrl, setStoredPreviewUrl] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    if (!filing?.storagePath) {
      setStoredPreviewUrl(null)
      return
    }
    getDocumentUrl(filing.storagePath).then((url) => {
      if (active) setStoredPreviewUrl(url || null)
    })
    return () => {
      active = false
    }
  }, [filing?.storagePath, getDocumentUrl])

  const names = data.requirementNames[filing.requirementKey]
  const school = data.schools.find((s) => s.id === filing.schoolId)
  // Grades and a weighted average belong only to the Certified Report of Grades
  // (FR-SCH-003); a Registration Form is checked by its subjects and units.
  const isGradesFiling = filing.requirementKey === 'grades'

  const avgStats = useMemo(() => {
    let units = 0
    let sum = 0
    filing.gradeLines.forEach((l) => {
      const u = parseFloat(l.units)
      const g = parseFloat(l.grade)
      if (!Number.isNaN(u) && !Number.isNaN(g) && u > 0) {
        units += u
        sum += u * g
      }
    })
    return {
      units,
      avg: units > 0 ? (sum / units).toFixed(4) : '–',
    }
  }, [filing.gradeLines])

  const claimedByYou =
    filing.state === 'under_review' &&
    filing.claimedBy === (activeRole?.who || 'Ana Villareal')

  // Filings still waiting to be claimed besides this one; after a decision the next of
  // them opens by itself.
  const waitingCount = data.filings.filter(
    (f) => f.state === 'submitted' && f.id !== filing.id,
  ).length

  // Keys for the claim holder: V verifies, R opens the return form, Esc closes it. They
  // work only while focus is inside the decision panel (WCAG 2.1.4): a stray key press
  // elsewhere on the page, or in another window's text, never decides a filing. The panel
  // takes focus when a filing you hold opens, so the keys are ready without a click, and
  // their hints show only while they work. Ignored while typing in a field and when a
  // modifier key is held.
  const decisionRef = useRef<HTMLDivElement>(null)
  const onDecisionKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!claimedByYou) return
    const el = e.target as HTMLElement
    if (e.ctrlKey || e.metaKey || e.altKey) return
    // Letters typed in the remarks box are text, not shortcuts. Esc still closes the
    // form from there, as its hint says; what was typed is kept for next time.
    const inField = el.closest('input, textarea, select, [contenteditable="true"]')
    if (inField && e.key !== 'Escape') return
    const key = e.key.toLowerCase()
    if (key === 'v' && !returningMode) {
      e.preventDefault()
      verifyFiling(filing.id)
    } else if (key === 'r' && !returningMode) {
      e.preventDefault()
      setReturningMode(true)
    } else if (e.key === 'Escape' && returningMode) {
      e.preventDefault()
      setErr('')
      setReturningMode(false)
    }
  }

  // Where focus goes as the decision changes, so a keyboard user never lands on the page
  // body: an unclaimed filing focuses "Claim it"; a filing you hold focuses the panel (V and
  // R then work); opening the return form focuses its first reason; closing it focuses the
  // panel again. preventScroll keeps the document in view on a phone.
  useEffect(() => {
    const panel = decisionRef.current
    if (!panel) return
    const focusInPanel = panel.contains(document.activeElement)
    if (filing.state === 'submitted') {
      if (!focusInPanel)
        panel.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })
    } else if (claimedByYou && returningMode) {
      panel.querySelector<HTMLElement>('[role="radio"]')?.focus({ preventScroll: true })
    } else if (claimedByYou && !focusInPanel) {
      panel.focus({ preventScroll: true })
    }
  }, [filing.id, filing.state, claimedByYou, returningMode])

  // FR-CHK-004: a reason is required; remarks are required only for "Other", at least
  // 10 characters. Remarks for any other reason are optional.
  // Each message sits under the field it is about, and focus moves there.
  const handleReturnSubmit = () => {
    if (!reason) {
      setErr('Choose the reason the scholar will see.')
      document
        .querySelector<HTMLElement>(
          '[aria-labelledby="review-reason-label"] [role="radio"]',
        )
        ?.focus()
      return
    }
    if (reason === 'Other' && remarks.trim().length < 10) {
      setErr('When choosing “Other”, enter remarks of at least 10 characters.')
      document.getElementById('review-remarks')?.focus()
      return
    }
    setErr('')
    returnFiling({
      filingId: filing.id,
      reason,
      remarks: remarks.trim(),
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Breadcrumbs
          items={[
            { label: 'Queue', onClick: () => navigate('regional-queue') },
            { label: filing.scholarName },
          ]}
        />
        {/* "The next opens after you decide" is true only while this filing waits for a
            decision; on a verified or returned filing the line just counts the queue. */}
        <p className="text-xs text-muted-foreground">
          {waitingCount === 0
            ? 'Nothing else is waiting in the queue'
            : filing.state === 'submitted' || filing.state === 'under_review'
              ? `${waitingCount} more waiting · the next opens after you decide`
              : `${waitingCount} waiting in the queue`}
        </p>
      </div>

      {/* One context line: the breadcrumb above. The school and term were a second line
          over the title until the unslop pass (8 December 2026); they now lead the
          description, so the header has one line of context, as every other screen does. */}
      <PageHeader
        title={`${filing.scholarName}: ${names.dostName}`}
        description={
          <>
            {filing.schoolName} · {filing.term} · {filing.schoolName} calls it{' '}
            {names.schoolName} · version {filing.versions.length}, filed{' '}
            {filing.filedDate} ·{' '}
            {/* The scholar number never breaks at its hyphens ("2024-07-" / "00019"). */}
            <span className="font-mono whitespace-nowrap tabular-nums">
              {filing.scholarNumber}
            </span>
          </>
        }
        badge={
          <StatusBadge
            status={filing.state}
            label={
              filing.state === 'under_review'
                ? `Under review: ${claimedByYou ? 'claimed by you' : filing.claimedBy}`
                : undefined
            }
          />
        }
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('record-history', { filingId: filing.id })}
          >
            <History className="mr-1.5 size-4" />
            History of this filing
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>The document</CardTitle>
                <CardDescription className="font-mono text-xs">
                  {filing.fileSize} · {filing.fileName}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                {filing.storagePath && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      const url = await getDocumentUrl(filing.storagePath)
                      if (url) window.open(url, '_blank', 'noopener,noreferrer')
                      else showToast('Could not open stored file.', 'error')
                    }}
                  >
                    <ExternalLink className="mr-1.5 size-3.5" aria-hidden="true" />
                    Open file
                  </Button>
                )}
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Maximize2 className="mr-1.5 size-3.5" />
                      Zoom
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>{filing.fileName}</DialogTitle>
                    </DialogHeader>
                    <div className="overflow-hidden rounded-lg border bg-muted">
                      {storedPreviewUrl ? (
                        <img
                          src={storedPreviewUrl}
                          alt={filing.fileName}
                          className="h-auto w-full object-contain"
                        />
                      ) : (
                        <GradesDocument
                          kind={filing.docKind}
                          scholarName={filing.scholarName}
                          lines={filing.gradeLines}
                        />
                      )}
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="overflow-hidden rounded-lg border bg-muted">
              {storedPreviewUrl ? (
                <img
                  src={storedPreviewUrl}
                  alt={filing.fileName}
                  className="h-auto w-full object-contain"
                />
              ) : (
                <GradesDocument
                  kind={filing.docKind}
                  scholarName={filing.scholarName}
                  lines={filing.gradeLines}
                />
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Opened through a signed link that lasts five minutes.
            </p>
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>What {filing.scholarName.split(' ')[0]} typed</CardTitle>
              <CardDescription>
                {isGradesFiling
                  ? `${school?.short || filing.schoolName}'s scale: ${school?.gradingLowest || '1.00'} to ${school?.gradingHighest || '5.00'}, ${school?.higherIsBetter ? 'higher is better' : 'lower is better'}`
                  : `Subjects and units, to compare with the ${names.schoolName}.`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="card-flush overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">#</TableHead>
                      <TableHead>Subject code</TableHead>
                      <TableHead className="text-right">Units</TableHead>
                      {isGradesFiling && (
                        <TableHead className="text-right">Grade</TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filing.gradeLines.map((row, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {idx + 1}
                        </TableCell>
                        <TableCell className="font-mono">{row.code}</TableCell>
                        <TableCell className="text-right font-mono tabular-nums">
                          {row.units}
                        </TableCell>
                        {isGradesFiling && (
                          <TableCell className="text-right font-mono tabular-nums">
                            {row.grade}
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {isGradesFiling && (
                <div className="flex items-center justify-between rounded-lg bg-muted/40 px-4 py-3 text-sm">
                  <span className="font-medium">Weighted average</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {avgStats.avg} · {avgStats.units} units
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {(filing.state === 'submitted' || filing.state === 'under_review') && (
            // The decision panel: V, R and Esc work only while focus is inside it.
            <div
              ref={decisionRef}
              role="group"
              aria-labelledby="decision-title"
              tabIndex={-1}
              onKeyDown={onDecisionKey}
              className="group/decision rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {filing.state === 'submitted' && (
                <Card>
                  <CardHeader>
                    <CardTitle id="decision-title">Claim it to decide</CardTitle>
                    <CardDescription>
                      Claiming it stops anyone else in the office deciding it at the same
                      time.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button
                      type="button"
                      className="w-full"
                      disabled={syncing}
                      onClick={() => claimFiling(filing.id)}
                    >
                      {syncing ? 'Claiming…' : 'Claim it'}
                    </Button>
                  </CardContent>
                </Card>
              )}

              {filing.state === 'under_review' && !returningMode && (
                <Card>
                  <CardHeader>
                    <CardTitle id="decision-title">Your decision</CardTitle>
                    <CardDescription>
                      {claimedByYou
                        ? 'Compare the document with the typed lines. Verify can be undone for a few seconds, then it is final.'
                        : `Claimed by ${filing.claimedBy}. Only the claim holder decides.`}
                    </CardDescription>
                  </CardHeader>
                  {claimedByYou && (
                    <CardContent className="space-y-3">
                      <div className="flex flex-wrap gap-2.5">
                        <Button
                          type="button"
                          aria-keyshortcuts="V"
                          disabled={syncing}
                          onClick={() => verifyFiling(filing.id)}
                        >
                          {syncing ? 'Saving…' : 'Verify'}
                          <kbd aria-hidden="true" className={KEY_HINT}>
                            V
                          </kbd>
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          aria-keyshortcuts="R"
                          disabled={syncing}
                          onClick={() => setReturningMode(true)}
                        >
                          Return it
                          <kbd aria-hidden="true" className={KEY_HINT}>
                            R
                          </kbd>
                        </Button>
                      </div>
                      <button
                        type="button"
                        disabled={syncing}
                        className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-50 touch:-mx-1 touch:-my-3.5 touch:px-1 touch:py-3.5"
                        onClick={() => releaseClaim(filing.id)}
                      >
                        Release the claim without deciding
                      </button>
                    </CardContent>
                  )}
                </Card>
              )}

              {filing.state === 'under_review' && returningMode && (
                <Card>
                  <CardHeader>
                    <CardTitle id="decision-title">
                      Return it to {filing.scholarName.split(' ')[0]}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label id="review-reason-label">Reason</Label>
                      <RadioGroup
                        value={reason}
                        onValueChange={(v) => {
                          setReason(v)
                          if (err && !reason) setErr('')
                        }}
                        aria-labelledby="review-reason-label"
                        aria-required="true"
                        aria-invalid={err && !reason ? true : undefined}
                        aria-describedby={
                          err && !reason ? 'review-reason-err' : undefined
                        }
                      >
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {RETURN_REASONS.map((r) => (
                            <label
                              key={r}
                              className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-muted/40 touch:min-h-11"
                            >
                              <RadioGroupItem value={r} />
                              {r}
                            </label>
                          ))}
                        </div>
                      </RadioGroup>
                      {err && !reason && (
                        <p
                          id="review-reason-err"
                          role="alert"
                          className="text-xs font-medium text-destructive"
                        >
                          {err}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="review-remarks">Remarks</Label>
                      <Textarea
                        rows={3}
                        id="review-remarks"
                        value={remarks}
                        aria-invalid={err && reason ? true : undefined}
                        aria-describedby={
                          err && reason ? 'review-remarks-err' : 'review-remarks-hint'
                        }
                        onChange={(e) => {
                          setRemarks(e.target.value)
                          if (err && reason) setErr('')
                        }}
                      />
                      {err && reason ? (
                        <p
                          id="review-remarks-err"
                          role="alert"
                          className="text-xs font-medium text-destructive"
                        >
                          {err}
                        </p>
                      ) : (
                        <p
                          id="review-remarks-hint"
                          className="text-xs text-muted-foreground"
                        >
                          Needed for “Other”: 10 characters or more.
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="destructive"
                        disabled={syncing}
                        onClick={handleReturnSubmit}
                      >
                        {syncing ? 'Returning…' : 'Return it'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        aria-keyshortcuts="Escape"
                        onClick={() => {
                          setErr('')
                          setReturningMode(false)
                        }}
                      >
                        Cancel
                        <kbd aria-hidden="true" className={KEY_HINT}>
                          Esc
                        </kbd>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {filing.state === 'verified' && (
            <Alert variant="success">
              <CheckCircle2 className="size-4" />
              <AlertTitle>Verified</AlertTitle>
              <AlertDescription>
                Verified is final and can no longer be changed.
              </AlertDescription>
            </Alert>
          )}

          {filing.state === 'returned' && (
            <Alert variant="destructive">
              <AlertTriangle className="size-4" />
              <AlertTitle>
                Returned: {(filing.returnReason || 'illegible').toLowerCase()}
              </AlertTitle>
              <AlertDescription>
                {filing.returnRemarks ? `“${filing.returnRemarks}” ` : ''}Waiting for{' '}
                {filing.scholarName} to file a corrected version.
              </AlertDescription>
            </Alert>
          )}
        </div>
      </div>
    </div>
  )
}

export function RecordHistory() {
  const { data, route, navigate } = useStore()
  const filing =
    data.filings.find((f) => f.id === route.params.filingId) ||
    data.filings.find((f) => f.id === 'f-bea-grades') ||
    data.filings[0]
  const names = data.requirementNames[filing.requirementKey]
  const [selectedIdx, setSelectedIdx] = useState(filing.history.length - 1)
  const selectedLine =
    filing.history[selectedIdx] || filing.history[filing.history.length - 1]

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Queue', onClick: () => navigate('regional-queue') },
          {
            label: filing.scholarName,
            onClick: () => navigate('regional-review', { filingId: filing.id }),
          },
          { label: 'History' },
        ]}
      />

      <PageHeader
        title={`History: ${filing.scholarName}'s ${names.dostName}`}
        description={`${filing.schoolName} · ${filing.term} · every change to this filing, oldest first, written by SEIskolar itself`}
      />

      <Card>
        <CardContent className="pt-6">
          <div className="card-flush overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>Who</TableHead>
                  <TableHead>What</TableHead>
                  <TableHead>State before → after</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filing.history.map((entry, idx) => (
                  <TableRow
                    key={idx}
                    data-state={idx === selectedIdx ? 'selected' : undefined}
                    className="cursor-pointer"
                    onClick={() => setSelectedIdx(idx)}
                  >
                    {/* The row is clickable with a mouse; the time is a real button, so a
                        keyboard or screen-reader user can open a line in full too. */}
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      <button
                        type="button"
                        aria-current={idx === selectedIdx ? 'true' : undefined}
                        aria-label={`Show in full: ${entry.when}, ${entry.what}`}
                        className="rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none touch:-mx-1 touch:-my-3.5 touch:px-1 touch:py-3.5"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedIdx(idx)
                        }}
                      >
                        {entry.when}
                      </button>
                    </TableCell>
                    <TableCell className="font-medium">{entry.who}</TableCell>
                    <TableCell>{entry.what}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {entry.stateChange}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {selectedLine && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>One line in full</CardTitle>
              <span className="font-mono text-xs text-muted-foreground">
                {selectedLine.when} · {selectedLine.who}
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Plain text, not read-only text boxes, so screen readers don't announce
                  the recorded values as fields someone could edit. */}
              <div className="space-y-1.5">
                <p className="text-sm font-medium">Before</p>
                <pre className="rounded-lg bg-muted p-3 font-mono text-xs whitespace-pre-wrap">
                  {selectedLine.before}
                </pre>
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-medium">After</p>
                <pre className="rounded-lg bg-muted p-3 font-mono text-xs whitespace-pre-wrap">
                  {selectedLine.after}
                </pre>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
