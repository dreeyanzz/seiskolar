import React, { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  Palette,
  Users,
  Search,
} from 'lucide-react'
import { useStore } from '../context/StoreContext.jsx'
import { Mark } from '../components/Icons.jsx'
import {
  FilterChips,
  PageHeader,
  SearchField,
  StatCard,
  StatusBadge,
} from '../components/ui-helpers.tsx'
import { ConfirmAction } from '../components/ConfirmAction.tsx'
import {
  PAGE,
  WHITE,
  isHexColour,
  readableBrandText,
  readableTextOn,
} from '../lib/contrast.ts'
import { SCHOOL_ACCENT_FALLBACK, SCHOOL_PRIMARY_FALLBACK } from '../lib/brand.ts'
import { expandRemittanceScholars, formatPesos } from '../lib/money.ts'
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
import { Separator } from '@/components/ui/separator'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'

export function CoordinatorHome() {
  const { data, navigate, activeRole } = useStore()
  const schoolId = activeRole?.schoolId || 'citu'
  const citu = data.schools.find((s) => s.id === schoolId) || data.schools[0]
  const term =
    data.terms.find((t) => t.schoolId === citu.id) ||
    data.terms.find((t) => t.id === 'citu-2026-1') ||
    data.terms[0]

  const schoolScholars = data.scholars.filter((s) => s.schoolId === citu.id)
  const schoolFilings = data.filings.filter((f) => f.schoolId === citu.id)
  const clearedCount = schoolScholars.filter((scholar) => {
    const regFiling = schoolFilings.find(
      (f) => f.scholarId === scholar.id && f.requirementKey === 'reg',
    )
    const gradesFiling = schoolFilings.find(
      (f) => f.scholarId === scholar.id && f.requirementKey === 'grades',
    )
    const regState = regFiling?.state || (scholar.cleared ? 'verified' : 'not_started')
    const gradesState =
      gradesFiling?.state || (scholar.cleared ? 'verified' : 'not_started')
    return regState === 'verified' && gradesState === 'verified'
  }).length
  const totalScholars = schoolScholars.length
  const outstanding = Math.max(0, totalScholars - clearedCount)
  const unverified = schoolFilings.filter((f) => f.state !== 'verified').length
  const pct = totalScholars ? Math.round((clearedCount / totalScholars) * 100) : 0

  // The one thing waiting on the coordinator: a remittance to check against the school's
  // billing, or a matched one with scholars still to credit.
  const waitingRemittance = data.remittances.find(
    (r) =>
      r.schoolId === 'citu' &&
      (r.status === 'sent' ||
        (r.status === 'received' && r.creditedTotalBase < r.scholarCount)),
  )

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${citu.short} · ${term?.name || '1st Semester, AY 2026–2027'}`}
        title="How the school's scholars are doing"
        description={
          term?.deadline
            ? `Deadline ${term.deadline}, set by DOST-VII · ${term.daysLeftText || '10 days left'}`
            : 'No compliance deadline set by DOST-VII yet'
        }
        actions={
          <Button variant="outline" onClick={() => navigate('coordinator-scholars')}>
            View scholar roster
            <ArrowRight className="ml-1.5 size-4" aria-hidden="true" />
          </Button>
        }
      />

      {/* .portal-stagger: the cards come in one after another (index.css, Portal motion). */}
      <div className="portal-stagger grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Scholars this term" value={totalScholars} icon={Users} />
        <StatCard
          label="Cleared"
          value={clearedCount}
          hint={`${pct}% of scholars`}
          icon={CheckCircle2}
        />
        <StatCard
          label="Still outstanding"
          value={outstanding}
          hint={`of ${totalScholars} scholars`}
          icon={Clock}
        />
        <StatCard label="Documents not yet verified" value={unverified} icon={FileText} />
      </div>

      {waitingRemittance && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <CardTitle>Waiting for you</CardTitle>
                <CardDescription>
                  {waitingRemittance.number} · {waitingRemittance.term} · sent{' '}
                  {waitingRemittance.sentDate} by DOST-VII.{' '}
                  {waitingRemittance.status === 'sent'
                    ? "Check it against the school's billing."
                    : `${waitingRemittance.scholarCount - waitingRemittance.creditedTotalBase} scholars still to credit.`}
                </CardDescription>
              </div>
              <Button
                type="button"
                onClick={() =>
                  navigate('coordinator-remittances', {
                    remittance: waitingRemittance.id,
                  })
                }
              >
                {waitingRemittance.status === 'sent' ? 'Check it' : 'Credit scholars'}
                <ArrowRight className="ml-1.5 size-4" />
              </Button>
            </div>
          </CardHeader>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Cleared so far</CardTitle>
              <span className="font-mono text-sm font-medium tabular-nums">{pct}%</span>
            </div>
            <CardDescription>
              {clearedCount} of {totalScholars} scholars have every mandatory document
              verified
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={pct} className="h-2" />
            <Separator />
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Oldest document not yet filed</span>
              <span className="font-medium">
                <span className="font-mono tabular-nums">{citu.oldestNotFiledDays}</span>{' '}
                days since filing opened
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>This term</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Term</span>
                <span className="font-medium">
                  {term?.dates || '10 Aug to 12 Dec 2026'}
                </span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Filing opens</span>
                <span className="font-medium">{term?.filingOpens || '17 Aug'}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Deadline</span>
                <span className="font-medium">
                  {term?.deadline ? `${term.deadline} · DOST-VII` : 'Not set yet'}
                </span>
              </div>
            </div>
            <Button
              variant="outline"
              className="w-full justify-between"
              onClick={() => navigate('coordinator-terms')}
            >
              <span className="flex items-center gap-2">
                <CalendarDays className="size-4" />
                Open the calendar
              </span>
              <ArrowRight className="size-4" />
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export function CoordinatorScholars() {
  const { data, activeRole } = useStore()
  const schoolId = activeRole?.schoolId || 'citu'
  const school = data.schools.find((s: any) => s.id === schoolId) || data.schools[0]
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')

  const schoolScholars = data.scholars.filter((s: any) => s.schoolId === schoolId)
  const schoolFilings = data.filings.filter((f: any) => f.schoolId === schoolId)

  const evaluatedScholars = schoolScholars.map((scholar: any) => {
    const regFiling = schoolFilings.find(
      (f: any) => f.scholarId === scholar.id && f.requirementKey === 'reg',
    )
    const gradesFiling = schoolFilings.find(
      (f: any) => f.scholarId === scholar.id && f.requirementKey === 'grades',
    )
    const regState = regFiling?.state || (scholar.cleared ? 'verified' : 'not_started')
    const gradesState =
      gradesFiling?.state || (scholar.cleared ? 'verified' : 'not_started')
    // Cleared means every mandatory document for the term is verified (AGENTS.md /
    // SRS), so derive it from the actual filing states instead of a stale boolean.
    const isCleared = regState === 'verified' && gradesState === 'verified'
    const hasReturned = regState === 'returned' || gradesState === 'returned'
    return {
      ...scholar,
      regState,
      gradesState,
      cleared: isCleared,
      hasReturned,
    }
  })

  const rows = evaluatedScholars.filter((s: any) => {
    if (filter === 'cleared' && !s.cleared) return false
    if (filter === 'outstanding' && s.cleared) return false
    if (filter === 'returned' && !s.hasReturned) return false
    if (filter === 'not_signed_in' && s.signedIn) return false
    const q = search.trim().toLowerCase()
    if (
      q &&
      !s.name.toLowerCase().includes(q) &&
      !s.scholarNumber.toLowerCase().includes(q) &&
      !(s.programme || '').toLowerCase().includes(q)
    ) {
      return false
    }
    return true
  })

  const clearedCount = evaluatedScholars.filter((s: any) => s.cleared).length

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${school?.short || 'School'} · Scholar roster`}
        title="Enrolled scholars"
        description="Track each scholar's Periodic Report compliance and clearance for the current term"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Enrolled scholars"
          value={schoolScholars.length}
          hint={`Enrolled at ${school?.short || 'this school'}`}
          icon={Users}
        />
        <StatCard
          label="Cleared this term"
          value={clearedCount}
          hint="All mandatory documents verified"
          icon={CheckCircle2}
        />
        <StatCard
          label="Still outstanding"
          value={Math.max(0, schoolScholars.length - clearedCount)}
          hint="Needs filing or Regional review"
          icon={Clock}
        />
      </div>

      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SearchField
              id="coord-roster-search"
              label="Search scholars"
              placeholder="Search name, scholar number, or programme"
              value={search}
              onChange={setSearch}
            />
            <FilterChips
              label="Compliance status"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'outstanding', label: 'Outstanding' },
                { value: 'returned', label: 'Returned' },
                { value: 'cleared', label: 'Cleared' },
                { value: 'not_signed_in', label: 'Not signed in' },
              ]}
            />
          </div>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No scholars match this filter.
            </p>
          ) : (
            <div className="card-flush overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Scholar</TableHead>
                    <TableHead>Programme &amp; year</TableHead>
                    <TableHead>
                      {data.requirementNames?.reg?.schoolName || 'Study Load'}
                    </TableHead>
                    <TableHead>
                      {data.requirementNames?.grades?.schoolName || 'Grades'}
                    </TableHead>
                    <TableHead>Term status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((s: any) => (
                    <TableRow key={s.id}>
                      <TableCell>
                        <p className="font-medium">{s.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {s.scholarNumber}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm">{s.programme}</p>
                        <p className="text-xs text-muted-foreground">
                          {s.yearLevel} · {s.scholarshipType} ({s.awardYear})
                        </p>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={s.regState} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={s.gradesState} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={
                            s.cleared
                              ? 'verified'
                              : s.hasReturned
                                ? 'returned'
                                : 'submitted'
                          }
                          label={
                            s.cleared
                              ? 'Cleared'
                              : s.hasReturned
                                ? 'Needs correction'
                                : 'In progress'
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export function CoordinatorTerms() {
  const { data, addTerm, showToast } = useStore()
  const citu = data.schools.find((s) => s.id === 'citu') || data.schools[0]
  const cituTerms = data.terms.filter((t) => t.schoolId === 'citu')

  const [name, setName] = useState('')
  const [type, setType] = useState('Semester')
  const [starts, setStarts] = useState('')
  const [ends, setEnds] = useState('')
  const [filingOpens, setFilingOpens] = useState('')
  const [err, setErr] = useState('')

  const fmtDate = (iso: string) => {
    if (!iso) return ''
    const d = new Date(`${iso}T00:00:00`)
    if (Number.isNaN(d.getTime())) return iso
    return d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setErr('Enter a term name.')
      return
    }
    setErr('')
    const datesStr =
      starts && ends ? `${fmtDate(starts)} to ${fmtDate(ends)}` : 'Dates to be announced'
    addTerm({
      schoolId: 'citu',
      name: name.trim(),
      type,
      dates: datesStr,
      filingOpens: filingOpens ? fmtDate(filingOpens) : 'Not set',
    })
    setName('')
    setStarts('')
    setEnds('')
    setFilingOpens('')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={citu.short}
        title="Academic calendar"
        description="The school's terms, and when filing opens in each"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Terms</CardTitle>
            <CardDescription>
              Checklists and deadlines are configured by DOST-VII
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="card-flush overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Term</TableHead>
                    <TableHead>Dates</TableHead>
                    <TableHead>Filing opens</TableHead>
                    <TableHead>Deadline</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cituTerms.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-medium">{t.name}</TableCell>
                      <TableCell className="text-muted-foreground">{t.dates}</TableCell>
                      <TableCell>{t.filingOpens}</TableCell>
                      <TableCell>
                        {t.deadline ? (
                          <StatusBadge
                            status="verified"
                            label={`${t.deadline} · DOST-VII`}
                          />
                        ) : (
                          <StatusBadge status="off" label="Not set yet" />
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Add a term</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSave}>
              {err && (
                <Alert variant="destructive" role="alert">
                  <AlertCircle className="size-4" />
                  <AlertDescription>{err}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="term-name">Name</Label>
                <Input
                  id="term-name"
                  placeholder="e.g. 2nd Semester, AY 2026–2027"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="term-type">Type</Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger id="term-type" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Semester">Semester</SelectItem>
                    <SelectItem value="Trimester">Trimester</SelectItem>
                    <SelectItem value="Quarter">Quarter</SelectItem>
                    <SelectItem value="Mid-year">Mid-year</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Semester, trimester, quarter or mid-year
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="term-starts">Starts</Label>
                  <Input
                    type="date"
                    id="term-starts"
                    value={starts}
                    onChange={(e) => setStarts(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="term-ends">Ends</Label>
                  <Input
                    type="date"
                    id="term-ends"
                    value={ends}
                    onChange={(e) => setEnds(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="term-opens">Filing opens</Label>
                <Input
                  type="date"
                  id="term-opens"
                  value={filingOpens}
                  onChange={(e) => setFilingOpens(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="term-deadline-ro">Compliance deadline</Label>
                <Input
                  id="term-deadline-ro"
                  value="Set by DOST-VII for each term"
                  readOnly
                  className="bg-muted text-muted-foreground"
                />
              </div>

              <div className="space-y-2 pt-1">
                <Button type="submit" className="w-full">
                  Save the term
                </Button>
                <button
                  type="button"
                  className="w-full text-center text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline touch:-mx-1 touch:-my-3.5 touch:px-1 touch:py-3.5"
                  onClick={() =>
                    showToast(
                      'New terms appear immediately in Regional Office › Terms.',
                      'info',
                    )
                  }
                >
                  Where does this appear next?
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export function CoordinatorRequirementNames() {
  const { data, saveRequirementNames } = useStore()
  const citu = data.schools.find((s) => s.id === 'citu') || data.schools[0]
  const [regName, setRegName] = useState(data.requirementNames.reg.schoolName)
  const [regInst, setRegInst] = useState(data.requirementNames.reg.instructions)
  const [gradesName, setGradesName] = useState(data.requirementNames.grades.schoolName)
  const [gradesInst, setGradesInst] = useState(data.requirementNames.grades.instructions)

  const handleSave = () => {
    saveRequirementNames({
      reg: {
        ...data.requirementNames.reg,
        schoolName: regName.trim() || 'Study Load',
        instructions: regInst.trim(),
      },
      grades: {
        ...data.requirementNames.grades,
        schoolName: gradesName.trim() || 'Certified True Copy of Grades',
        instructions: gradesInst.trim(),
      },
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={citu.short}
        title="Requirement names"
        description="DOST's requirements in the school's own words. Scholars see your name, with DOST's under it."
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardDescription className="text-xs">DOST: Registration Form</CardDescription>
            <CardTitle>{regName || 'Study Load'}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="req-reg-name">{citu.short} calls it</Label>
              <Input
                id="req-reg-name"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="req-reg-inst">Instructions for scholars</Label>
              <Textarea
                rows={3}
                id="req-reg-inst"
                value={regInst}
                onChange={(e) => setRegInst(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription className="text-xs">
              DOST: Certified Report of Grades
            </CardDescription>
            <CardTitle>{gradesName || 'Certified True Copy of Grades'}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="req-grades-name">{citu.short} calls it</Label>
              <Input
                id="req-grades-name"
                value={gradesName}
                onChange={(e) => setGradesName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="req-grades-inst">Instructions for scholars</Label>
              <Textarea
                rows={3}
                id="req-grades-inst"
                value={gradesInst}
                onChange={(e) => setGradesInst(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div>
        <Button type="button" onClick={handleSave}>
          Save the names
        </Button>
      </div>
    </div>
  )
}

export function CoordinatorRemittances() {
  const {
    data,
    route,
    navigate,
    matchRemittance,
    disputeRemittance,
    creditRemittanceScholars,
  } = useStore()
  const cituRemittances = data.remittances.filter((r) => r.schoolId === 'citu')
  // The open remittance lives in the link (#/coordinator-remittances?remittance=…), so a
  // reload, Back and "Check it" on the coordinator's home all land on the same one. With no
  // remittance named, the newest opens.
  const active =
    cituRemittances.find((r) => r.id === route.params.remittance) || cituRemittances[0]

  const [disputeText, setDisputeText] = useState('')
  const [disputeErr, setDisputeErr] = useState('')
  // The dispute reason opens only when the coordinator chooses to dispute.
  const [disputing, setDisputing] = useState(false)
  // Nobody is ticked to start with: the coordinator ticks each scholar the school has
  // credited, so nothing is credited by default (the second critique's finding).
  const [checkedIds, setCheckedIds] = useState<string[]>([])
  // Search over the remittance's list of scholars, shown both before "It matches" (to
  // check against the school's billing) and while crediting.
  const [listQuery, setListQuery] = useState('')
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 10

  const openRemittance = (id: string) =>
    navigate('coordinator-remittances', { remittance: id })
  // Each remittance starts fresh: no ticks, no search, no dispute open, no draft reason
  // carried over from another remittance.
  useEffect(() => {
    setCheckedIds([])
    setListQuery('')
    setPage(1)
    setDisputing(false)
    setDisputeText('')
    setDisputeErr('')
  }, [active?.id])

  useEffect(() => {
    setPage(1)
  }, [listQuery])

  // Focus follows the dispute form, so a keyboard or screen-reader user is never left on
  // the page body: opening it focuses the reason box; Cancel returns to the button that
  // opened it; sending it (the button is then gone) moves to the page's content.
  const disputeOpenerRef = useRef<HTMLButtonElement>(null)
  const wasDisputing = useRef(false)
  useEffect(() => {
    if (disputing) {
      document
        .getElementById(active?.status === 'sent' ? 'dispute-reason' : 'dispute-late')
        ?.focus()
    } else if (wasDisputing.current && document.activeElement === document.body) {
      // Only when focus was lost with the form; a click elsewhere keeps its own focus.
      const target: HTMLElement | null =
        disputeOpenerRef.current || document.getElementById('main-content')
      target?.focus({ preventScroll: true })
    }
    wasDisputing.current = disputing
  }, [disputing])

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const allScholars = active ? expandRemittanceScholars(active) : []
  const totalScholarSum = allScholars.reduce((sum, s) => sum + s.amount, 0)
  const totalSumFormatted = formatPesos(totalScholarSum)
  const uncredited = allScholars.filter((s) => !s.creditedDate)
  const uncreditedSum = uncredited.reduce((sum, s) => sum + s.amount, 0)
  const selectedReady = checkedIds.filter((id) => uncredited.some((s) => s.id === id))
  const creditPct = active?.scholarCount
    ? Math.round((active.creditedTotalBase / active.scholarCount) * 100)
    : 0

  const query = listQuery.trim().toLowerCase()
  const shownScholars = allScholars.filter(
    (s) =>
      !query || s.name.toLowerCase().includes(query) || s.scholarNumber.includes(query),
  )
  const totalPages = Math.max(1, Math.ceil(shownScholars.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageStart = (currentPage - 1) * PAGE_SIZE
  const pagedScholars = shownScholars.slice(pageStart, pageStart + PAGE_SIZE)

  // The search box and the paginated footer + sum line, shared by both states so the
  // coordinator can inspect every scholar and verify that the rows sum to the total.
  const listSearch = active && (
    <div className="space-y-1.5">
      <Label htmlFor="remit-search">Find a scholar on this list</Label>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id="remit-search"
          type="search"
          className="pl-8"
          placeholder="Name or scholar number"
          value={listQuery}
          aria-describedby="remit-search-count"
          onChange={(e) => setListQuery(e.target.value)}
        />
      </div>
    </div>
  )
  const listCount = active && (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-4 py-2.5 text-sm">
        <span className="text-muted-foreground">
          Sum of {allScholars.length} {allScholars.length === 1 ? 'scholar' : 'scholars'}
        </span>
        <span className="font-semibold tabular-nums">{totalSumFormatted}</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          id="remit-search-count"
          className="text-xs text-muted-foreground tabular-nums"
          aria-live="polite"
        >
          {query && shownScholars.length === 0
            ? `No scholar on this list matches “${listQuery.trim()}”. Check the spelling, or search by scholar number.`
            : shownScholars.length === 0
              ? 'No scholars on this list.'
              : `Showing ${pageStart + 1}–${pageStart + pagedScholars.length} of ${shownScholars.length}${query ? ` matching (out of ${allScholars.length})` : ''}`}
        </p>
        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="px-1.5 text-xs text-muted-foreground tabular-nums">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  )

  const handleDispute = () => {
    if (!disputeText.trim()) {
      setDisputeErr(
        "Write why it doesn't match. DOST-VII reads it to correct the remittance.",
      )
      document
        .getElementById(active.status === 'sent' ? 'dispute-reason' : 'dispute-late')
        ?.focus()
      return
    }
    setDisputeErr('')
    disputeRemittance({ remittanceId: active.id, reason: disputeText.trim() })
    setDisputeText('')
    setDisputing(false)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="CIT-U"
        title="Tuition remittances"
        description="What DOST sends the school for its scholars' tuition"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {active && (
            <>
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <CardTitle className="font-mono text-lg">{active.number}</CardTitle>
                      <CardDescription>
                        {active.term} · sent {active.sentDate} by DOST-VII
                      </CardDescription>
                    </div>
                    <StatusBadge status={active.status} />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 gap-4 rounded-lg bg-muted/40 p-4 sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Amount</p>
                      <p className="font-display text-base font-semibold tabular-nums">
                        {active.amount}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Scholars on the list
                      </p>
                      <p className="font-mono text-base font-semibold tabular-nums">
                        {active.scholarCount}
                      </p>
                    </div>
                    {/* Plain text, not a link: the prototype has no proof file to open,
                        and a link that only showed "Opened" would claim something that
                        didn't happen. It says what DOST-VII attached. */}
                    <div>
                      <p className="text-xs text-muted-foreground">Proof</p>
                      <p className="text-sm font-medium">{active.proofLabel}</p>
                      <p className="text-xs text-muted-foreground">
                        attached by DOST-VII
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* A dispute is the coordinator doing their job, not an error, so it is a
                  plain note; the rose "Disputed" pill already marks the state. */}
              {active.status === 'disputed' && (
                <Alert>
                  <AlertTriangle className="size-4" />
                  <AlertTitle>Disputed on {active.disputeDate || '20 Sep'}</AlertTitle>
                  <AlertDescription>
                    “{active.disputeReason}” Waiting for DOST-VII to correct and resend
                    the remittance.
                  </AlertDescription>
                </Alert>
              )}

              {active.status === 'settled' && (
                <Alert variant="success">
                  <CheckCircle2 className="size-4" />
                  <AlertTitle>Settled</AlertTitle>
                  <AlertDescription>
                    All {active.scholarCount} scholars on this remittance have been
                    credited.
                  </AlertDescription>
                </Alert>
              )}

              {active.status === 'sent' && (
                <Card>
                  <CardHeader>
                    <CardTitle>Does it match the school's records?</CardTitle>
                    <CardDescription>
                      Check the amount, the term and every scholar on the list against the
                      school's billing.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* The list the coordinator is confirming, above the decision, so they
                        check the names they confirm rather than a list they can't see. */}
                    {listSearch}
                    <ul
                      className="card-flush divide-y"
                      aria-label={`Scholars on ${active.number}`}
                    >
                      {pagedScholars.map((s) => (
                        <li
                          key={s.id}
                          className="flex items-center justify-between gap-3 px-4 py-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium">{s.name}</p>
                            <p className="font-mono text-xs text-muted-foreground">
                              {s.scholarNumber}
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-semibold tabular-nums">
                            {s.amountFormatted}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {listCount}
                    <Separator />
                    {/* One send-back pattern: "It matches" stands alone; the dispute reason
                        opens only when you choose to dispute, then the red button sends it. */}
                    {!disputing ? (
                      <div className="flex flex-wrap gap-2.5">
                        <ConfirmAction
                          title={`Confirm ${active.number} matches?`}
                          description={`${active.amount} for ${active.scholarCount} scholars, ${active.term}. Confirm only after checking every scholar on the list against the school's billing. You can then credit each scholar's account.`}
                          confirmLabel="It matches"
                          onConfirm={() => {
                            setDisputeErr('')
                            setDisputeText('')
                            matchRemittance(active.id)
                          }}
                        >
                          <Button type="button">It matches</Button>
                        </ConfirmAction>
                        <Button
                          ref={disputeOpenerRef}
                          type="button"
                          variant="destructive"
                          onClick={() => setDisputing(true)}
                        >
                          Dispute it…
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <Label htmlFor="dispute-reason">
                            Why it doesn't match (needed)
                          </Label>
                          <Textarea
                            rows={3}
                            placeholder="e.g. Three scholars on our billing are not on the list."
                            id="dispute-reason"
                            value={disputeText}
                            aria-invalid={Boolean(disputeErr)}
                            aria-describedby={
                              disputeErr ? 'dispute-reason-err' : undefined
                            }
                            onChange={(e) => {
                              setDisputeText(e.target.value)
                              if (disputeErr) setDisputeErr('')
                            }}
                          />
                          {disputeErr && (
                            <p
                              id="dispute-reason-err"
                              role="alert"
                              className="text-xs font-medium text-destructive"
                            >
                              {disputeErr}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="destructive"
                            onClick={handleDispute}
                          >
                            Dispute it
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setDisputeErr('')
                              setDisputing(false)
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {active.status === 'received' && (
                <Card>
                  {/* The count says how far crediting has got; the bar draws the same
                      count, so no percentage repeats it a third time. The title takes
                      focus after crediting, so a keyboard user lands on the new count. */}
                  <CardHeader>
                    <CardTitle id="credit-title" tabIndex={-1} className="outline-none">
                      Credit scholars' accounts
                    </CardTitle>
                    <CardDescription>
                      {active.creditedTotalBase} of {active.scholarCount} credited
                    </CardDescription>
                    <Progress
                      value={creditPct}
                      aria-label="Scholars credited"
                      className="mt-2 h-1.5"
                    />
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {listSearch}
                    <div className="card-flush divide-y">
                      {pagedScholars.map((s) => {
                        const isDone = Boolean(s.creditedDate)
                        return (
                          <label
                            key={s.id}
                            className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${
                              isDone ? '' : 'cursor-pointer hover:bg-muted/40'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              {/* A credited scholar's box stays ticked and locked, so the
                                  box and its "Credited 20 Sep" pill say the same thing. */}
                              <Checkbox
                                disabled={isDone}
                                checked={isDone ? true : checkedIds.includes(s.id)}
                                onCheckedChange={() => toggleCheck(s.id)}
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-medium">{s.name}</p>
                                <p className="font-mono text-xs text-muted-foreground">
                                  {s.scholarNumber}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-sm font-semibold tabular-nums">
                                {s.amountFormatted}
                              </span>
                              {/* Not credited yet is a step not reached, so it is the grey
                                  not-started pill, not amber (amber means submitted or
                                  sent: DESIGN.md, the One Meaning Rule). */}
                              {isDone ? (
                                <StatusBadge
                                  status="verified"
                                  label={`Credited ${s.creditedDate}`}
                                />
                              ) : (
                                <StatusBadge status="not_started" label="Not yet" />
                              )}
                            </div>
                          </label>
                        )
                      })}
                    </div>
                    {listCount}

                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={selectedReady.length === 0}
                        onClick={() => {
                          creditRemittanceScholars({
                            remittanceId: active.id,
                            scholarIds: selectedReady,
                            scholarMeta: allScholars,
                            allRemaining: false,
                          })
                          setCheckedIds([])
                          // This button disables itself, so focus moves to the card's
                          // title and its new count rather than dropping to the body.
                          requestAnimationFrame(() =>
                            document
                              .getElementById('credit-title')
                              ?.focus({ preventScroll: true }),
                          )
                        }}
                      >
                        {selectedReady.length === 0
                          ? 'Credit the selected'
                          : `Credit the ${selectedReady.length} selected`}
                      </Button>
                      <ConfirmAction
                        title="Credit everyone left?"
                        description={`${active.scholarCount - active.creditedTotalBase} scholars (${formatPesos(uncreditedSum)}) on ${active.number} are not credited yet. Each sees "${active.schoolName} credited it to your account" today.`}
                        confirmLabel="Credit everyone left"
                        onConfirm={() =>
                          creditRemittanceScholars({
                            remittanceId: active.id,
                            scholarIds: [],
                            allRemaining: true,
                          })
                        }
                      >
                        <Button type="button">Credit everyone left</Button>
                      </ConfirmAction>
                    </div>

                    <Separator />

                    {!disputing ? (
                      <Button
                        ref={disputeOpenerRef}
                        type="button"
                        variant="destructive"
                        onClick={() => setDisputing(true)}
                      >
                        Found a mismatch? Dispute it…
                      </Button>
                    ) : (
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <Label htmlFor="dispute-late">
                            Why it doesn't match (needed)
                          </Label>
                          <Textarea
                            rows={3}
                            placeholder="e.g. Three scholars on our billing are not on the list."
                            id="dispute-late"
                            value={disputeText}
                            aria-invalid={Boolean(disputeErr)}
                            aria-describedby={disputeErr ? 'dispute-late-err' : undefined}
                            onChange={(e) => {
                              setDisputeText(e.target.value)
                              if (disputeErr) setDisputeErr('')
                            }}
                          />
                          {disputeErr && (
                            <p
                              id="dispute-late-err"
                              role="alert"
                              className="text-xs font-medium text-destructive"
                            >
                              {disputeErr}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="destructive"
                            onClick={handleDispute}
                          >
                            Dispute it
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setDisputeErr('')
                              setDisputing(false)
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>

        <aside aria-labelledby="remittances-list-title">
          <Card>
            <CardHeader>
              <CardTitle id="remittances-list-title">All remittances</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 p-3 pt-0">
              {cituRemittances.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  aria-current={active?.id === r.id ? 'true' : undefined}
                  onClick={() => openRemittance(r.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition-colors ${
                    active?.id === r.id
                      ? 'bg-accent text-accent-foreground'
                      : 'hover:bg-muted/50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-sm font-medium">{r.id}</p>
                    <p className="truncate text-xs text-muted-foreground">{r.term}</p>
                  </div>
                  <StatusBadge status={r.status} />
                </button>
              ))}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}

export function CoordinatorPortalSettings() {
  const { data, savePortalSettings, uploadSchoolLogo, syncing, showToast } = useStore()
  const citu = data.schools.find((s) => s.id === 'citu') || data.schools[0]
  const logoInputRef = useRef<HTMLInputElement>(null)
  const [uploadingLogo, setUploadingLogo] = useState(false)

  const [primaryColor, setPrimaryColor] = useState(citu.primaryColor)
  const [accentColor, setAccentColor] = useState(citu.accentColor)
  const [gradingLowest, setGradingLowest] = useState(citu.gradingLowest)
  const [gradingHighest, setGradingHighest] = useState(citu.gradingHighest)
  const [higherIsBetter, setHigherIsBetter] = useState(citu.higherIsBetter)
  const [passingGrade, setPassingGrade] = useState(citu.passingGrade)

  // What scholars will see on the chosen primary colour: the portal's buttons, active nav
  // item and progress bars use it, with white or near-black text (src/lib/contrast.ts).
  const primaryValid = isHexColour(primaryColor)
  const accentValid = isHexColour(accentColor)
  const previewPrimary = primaryValid ? primaryColor : SCHOOL_PRIMARY_FALLBACK
  const primaryText = readableTextOn(previewPrimary)
  // The same colour as link text on the page, and the darker shade the portal uses for
  // links when the colour itself is too light to read there.
  const primaryLink = readableBrandText(previewPrimary)

  const handleSave = () => {
    // A colour code that is not # plus six hex digits is not saved; the field says why.
    if (!primaryValid || !accentValid) {
      showToast('Nothing saved. Fix the colour code marked in red first.', 'info')
      return
    }
    savePortalSettings('citu', {
      primaryColor,
      accentColor,
      gradingLowest,
      gradingHighest,
      higherIsBetter,
      passingGrade,
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={citu.short}
        title="Portal settings"
        description="How the school's portal looks to its scholars, and how its grades read"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Palette className="size-4 text-muted-foreground" />
              <CardTitle>Branding</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center justify-between gap-4 rounded-lg bg-muted/30 p-3.5">
              <div className="flex items-center gap-3">
                <span className="size-11 shrink-0">
                  <Mark
                    kind="school"
                    schoolId={citu.id}
                    schoolName={citu.short}
                    logoUrl={citu.logoUrl}
                    primary={primaryColor}
                    accent={accentColor}
                  />
                </span>
                <div>
                  <p className="text-sm font-medium">{citu.short} Crest</p>
                  <p className="text-xs text-muted-foreground">
                    PNG, JPG, WebP, or SVG · up to 5 MB
                  </p>
                </div>
              </div>
              <input
                ref={logoInputRef}
                type="file"
                hidden
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (!file) return
                  setUploadingLogo(true)
                  await uploadSchoolLogo(citu.id, file)
                  setUploadingLogo(false)
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploadingLogo || syncing}
                onClick={() => logoInputRef.current?.click()}
              >
                {uploadingLogo ? 'Uploading…' : 'Upload logo'}
              </Button>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="brand-primary">Primary colour</Label>
              <div className="flex items-center gap-2.5">
                <input
                  type="color"
                  aria-label="Pick primary colour"
                  className="size-9 shrink-0 cursor-pointer rounded-md border bg-transparent p-0.5 touch:min-h-11 touch:min-w-11"
                  value={primaryValid ? primaryColor : SCHOOL_PRIMARY_FALLBACK}
                  onChange={(e) => setPrimaryColor(e.target.value.toUpperCase())}
                />
                <Input
                  id="brand-primary"
                  className="font-mono uppercase"
                  value={primaryColor}
                  aria-invalid={!primaryValid}
                  aria-describedby="brand-primary-note"
                  onChange={(e) => setPrimaryColor(e.target.value)}
                />
              </div>
              {primaryValid ? (
                // Two checks, one per line: the colour as a button fill (with the text
                // drawn on it) and the colour as link text on the page.
                <div id="brand-primary-note" className="space-y-2 pt-1">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-8 w-28 shrink-0 items-center justify-center rounded-lg text-sm font-medium"
                      style={{
                        backgroundColor: previewPrimary,
                        color: primaryText.color,
                      }}
                    >
                      Sample button
                    </span>
                    <p className="text-xs text-muted-foreground">
                      {primaryText.color === WHITE ? 'White' : 'Near-black'} text on it
                      reads at{' '}
                      <span className="font-mono tabular-nums">
                        {primaryText.ratio.toFixed(2)}:1
                      </span>
                      {primaryText.passes ? ', enough for WCAG AA.' : '.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {/* Drawn on the light portal page's own colour, so it previews the
                        link as scholars will see it even while this screen is dark. */}
                    <span
                      aria-hidden="true"
                      className="inline-flex h-8 w-28 shrink-0 items-center justify-center rounded-lg text-sm font-medium underline underline-offset-4 ring-1 ring-foreground/10"
                      style={{ color: primaryLink.color, backgroundColor: PAGE }}
                    >
                      Sample link
                    </span>
                    <p className="text-xs text-muted-foreground">
                      {primaryLink.adjusted ? (
                        <>
                          As link text on the page it reads at{' '}
                          <span className="font-mono tabular-nums">
                            {primaryLink.ownRatio.toFixed(2)}:1
                          </span>
                          , too faint, so links use a darker shade,{' '}
                          <span className="font-mono">
                            {primaryLink.color.toUpperCase()}
                          </span>{' '}
                          (
                          <span className="font-mono tabular-nums">
                            {primaryLink.ratio.toFixed(2)}:1
                          </span>
                          ).
                        </>
                      ) : (
                        <>
                          As link text on the page it reads at{' '}
                          <span className="font-mono tabular-nums">
                            {primaryLink.ratio.toFixed(2)}:1
                          </span>
                          , enough for WCAG AA.
                        </>
                      )}
                    </p>
                  </div>
                </div>
              ) : (
                <p
                  id="brand-primary-note"
                  className="text-xs font-medium text-destructive"
                >
                  Enter a colour as # and six hex digits, for example #800000.
                </p>
              )}
              {primaryValid && !primaryText.passes && (
                <Alert variant="destructive" className="mt-2">
                  <AlertTriangle className="size-4" />
                  <AlertTitle>Buttons in this colour will be hard to read</AlertTitle>
                  <AlertDescription>
                    Neither white nor near-black text reaches 4.5:1 on{' '}
                    {primaryColor.toUpperCase()}, the least WCAG AA allows. Pick a darker
                    or lighter shade so scholars can read the portal's buttons.
                  </AlertDescription>
                </Alert>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="brand-accent">Secondary colour</Label>
              <div className="flex items-center gap-2.5">
                <input
                  type="color"
                  aria-label="Pick secondary colour"
                  className="size-9 shrink-0 cursor-pointer rounded-md border bg-transparent p-0.5 touch:min-h-11 touch:min-w-11"
                  value={accentValid ? accentColor : SCHOOL_ACCENT_FALLBACK}
                  onChange={(e) => setAccentColor(e.target.value.toUpperCase())}
                />
                <Input
                  id="brand-accent"
                  className="font-mono uppercase"
                  value={accentColor}
                  aria-invalid={!accentValid}
                  aria-describedby={accentValid ? undefined : 'brand-accent-note'}
                  onChange={(e) => setAccentColor(e.target.value)}
                />
              </div>
              {!accentValid && (
                <p
                  id="brand-accent-note"
                  className="text-xs font-medium text-destructive"
                >
                  Enter a colour as # and six hex digits, for example #F2C200.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Grading scale</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="grade-low">Lowest grade</Label>
                <Input
                  id="grade-low"
                  className="font-mono tabular-nums"
                  value={gradingLowest}
                  onChange={(e) => setGradingLowest(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="grade-high">Highest grade</Label>
                <Input
                  id="grade-high"
                  className="font-mono tabular-nums"
                  value={gradingHighest}
                  onChange={(e) => setGradingHighest(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Which end is best?</Label>
              <RadioGroup
                value={higherIsBetter ? 'high' : 'low'}
                onValueChange={(v) => setHigherIsBetter(v === 'high')}
              >
                <label className="flex cursor-pointer items-center gap-2 text-sm touch:min-h-11">
                  <RadioGroupItem value="high" />
                  The highest grade
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm touch:min-h-11">
                  <RadioGroupItem value="low" />
                  The lowest grade
                </label>
              </RadioGroup>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="grade-pass">Passing grade</Label>
              <Input
                id="grade-pass"
                className="font-mono tabular-nums"
                value={passingGrade}
                onChange={(e) => setPassingGrade(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="grade-threshold-ro">Agreement §VII.A threshold</Label>
              <Input
                id="grade-threshold-ro"
                readOnly
                className="bg-muted text-muted-foreground"
                value={`${citu.threshold || 'Not set'}, set by DOST-SEI Central Office`}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div>
        <Button type="button" onClick={handleSave}>
          Save the settings
        </Button>
      </div>
    </div>
  )
}
