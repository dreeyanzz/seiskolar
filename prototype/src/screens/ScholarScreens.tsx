import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  Banknote,
  CalendarClock,
  ExternalLink,
  FileCheck2,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  CircleCheck,
  Clock3,
  Clock,
  FileText,
  KeyRound,
  Maximize2,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  User,
} from 'lucide-react'
import { cn } from 'cn'
import { useStore } from '../context/StoreContext.jsx'
import { ConfirmAction } from '../components/ConfirmAction.tsx'
import { GradesDocument } from '../components/GradesDocument.jsx'
import { StaggerGroup } from '../components/MotionPrimitives.tsx'
import {
  Breadcrumbs,
  FeatureCard,
  FilterChips,
  PageHeader,
  PageTab,
  PageTabsList,
  StatCard,
  StatusBadge,
  StepTimeline,
} from '../components/ui-helpers.tsx'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

// Whether one grade line passes, as the status badge both grade-line layouts show
// (the stacked phone list and the table from 640px up). FR-ADM-003: a line may be shown
// as passing; the screen never declares standing.
function PassesBadge({ passes }: { passes: boolean | null }) {
  if (passes === null) return <StatusBadge status="off" label="Not yet" />
  return passes ? (
    <StatusBadge status="ok" label="Yes" />
  ) : (
    <StatusBadge status="bad" label="No" />
  )
}

function isDeadlineUrgent(daysLeftText?: string): boolean {
  if (!daysLeftText) return false
  const lower = daysLeftText.toLowerCase()
  if (lower.includes('past') || lower.includes('overdue') || lower.includes('today')) {
    return true
  }
  const match = lower.match(/(\d+)\s*day/)
  return match ? Number(match[1]) <= 3 : false
}

function buildDraftFiling({
  scholar,
  school,
  term,
  reqKey,
}: {
  scholar: any
  school: any
  term: any
  reqKey: 'reg' | 'grades'
}) {
  const scholarId = scholar?.id || 's-new'
  const termId = term?.id || 'term'
  return {
    id: `f-${scholarId}-${termId}-${reqKey}`,
    scholarId,
    scholarName: scholar?.name || 'Scholar',
    scholarNumber: scholar?.scholarNumber || '',
    schoolId: scholar?.schoolId || school?.id || 'citu',
    schoolName: school?.short || scholar?.school || 'CIT-U',
    term: term?.name || '1st Semester, AY 2026–2027',
    requirementKey: reqKey,
    mandatory: term?.checklist?.[reqKey]?.mandatory ?? true,
    state: 'not_started',
    claimedBy: '',
    filedDate: '',
    verifiedDate: '',
    deadlineLabel: term?.deadlineShort || term?.deadline || '',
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
    _draft: true,
  }
}

export function ScholarDashboard() {
  const { data, navigate, activeRole, session } = useStore()
  const myScholar =
    data.scholars.find(
      (s: any) => s.email?.toLowerCase() === (session?.email || '').toLowerCase(),
    ) || data.scholars.find((s: any) => s.id === 's-bea')
  const myScholarId = myScholar?.id || 's-bea'
  const mySchoolId = myScholar?.schoolId || 'citu'
  const mySchool = data.schools.find((s: any) => s.id === mySchoolId) || data.schools[0]
  const release = scholarRelease(data, myScholarId)

  const schoolTerms = data.terms.filter(
    (t: any) =>
      t.schoolId === mySchoolId &&
      (t.checklist?.reg?.enabled ||
        t.checklist?.grades?.enabled ||
        t.id === 'citu-2026-1' ||
        t.id === 'citu-2025-2' ||
        data.filings.some((f: any) => f.scholarId === myScholarId && f.term === t.name)),
  )
  const [selectedTermId, setSelectedTermId] = useState(
    () =>
      schoolTerms.find(
        (t: any) => t.checklist?.reg?.enabled || t.checklist?.grades?.enabled,
      )?.id ||
      schoolTerms[0]?.id ||
      '',
  )
  const term =
    schoolTerms.find((t: any) => t.id === selectedTermId) ||
    schoolTerms[0] ||
    data.terms.find((t: any) => t.schoolId === mySchoolId) ||
    data.terms[0]

  const existingFilings = data.filings.filter(
    (f: any) => f.scholarId === myScholarId && (!term || f.term === term.name),
  )
  const regReq = data.requirementNames.reg
  const gradesReq = data.requirementNames.grades

  // Ensure every enabled requirement for this term appears on the scholar's dashboard,
  // even for newly created scholar accounts that have no persisted filing rows yet.
  const enabledItems = (['reg', 'grades'] as const)
    .filter((reqKey) => {
      const cfg = term?.checklist?.[reqKey]
      return !cfg || cfg.enabled
    })
    .map(
      (reqKey) =>
        existingFilings.find((f: any) => f.requirementKey === reqKey) ||
        buildDraftFiling({ scholar: myScholar, school: mySchool, term, reqKey }),
    )
  const mandatoryItems = enabledItems.filter(
    (f) => term?.checklist?.[f.requirementKey]?.mandatory ?? f.mandatory,
  )
  const verifiedCount = mandatoryItems.filter((f) => f.state === 'verified').length
  const returnedFiling = enabledItems.find((f) => f.state === 'returned')
  const notStartedFiling = mandatoryItems.find((f) => f.state === 'not_started')
  const allCleared = mandatoryItems.length > 0 && verifiedCount === mandatoryItems.length
  const returnedName = returnedFiling
    ? data.requirementNames[returnedFiling.requirementKey]?.schoolName
    : ''
  const notStartedName = notStartedFiling
    ? data.requirementNames[notStartedFiling.requirementKey]?.schoolName
    : ''
  const fixReturned = returnedFiling
    ? () =>
        navigate('scholar-requirement', {
          req: returnedFiling.requirementKey,
          term: term?.name,
        })
    : undefined
  const startFiling = notStartedFiling
    ? () =>
        navigate('scholar-requirement', {
          req: notStartedFiling.requirementKey,
          term: term?.name,
        })
    : undefined
  const progressPct =
    mandatoryItems.length > 0
      ? Math.round((verifiedCount / mandatoryItems.length) * 100)
      : 0
  const deadlineUrgent = !allCleared && isDeadlineUrgent(term?.daysLeftText)

  // The title names the term, the period the screen is about; the greeting by the time of
  // day and the person's first name is the quiet line above it. The greeting was the title
  // until the unslop pass (unslop by @heydamir, 8 December 2026), which reads a greeting
  // headline as a template: the title should name the context. The award and programme go
  // under it.
  const hour = new Date().getHours()
  const greeting =
    hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const firstName = (activeRole?.who || 'Bea Santiago').split(' ')[0]

  // The dark feature card says what the term's deadline means for the scholar now, in the
  // words of the notice it replaced: everything cleared, something came back, not filed
  // yet, or filings waiting for DOST-VII. Shown only when the term has a deadline.
  const feature = !term?.deadline
    ? null
    : allCleared
      ? {
          tag: 'Cleared',
          title: 'Everything cleared for this term',
          body: `All mandatory documents are verified before ${term.deadline}. Your name is ready for DOST-VII's release list.`,
        }
      : returnedFiling
        ? {
            tag: 'Returned',
            title: `Your ${returnedName} came back for correction`,
            body: `Documents not cleared by ${term.deadline} are checked with a later batch.`,
          }
        : notStartedFiling
          ? {
              tag: 'Action needed',
              title: `Upload your ${notStartedName} to get started`,
              body: `File all mandatory documents by ${term.deadline} so DOST-VII can verify them for this term's release batch.`,
            }
          : {
              tag: 'Waiting',
              title: 'Your filings are waiting for DOST-VII to check',
              body: `Documents not cleared by ${term.deadline} are checked with a later batch.`,
            }

  // The deadline's day and month, for its statistic card ("30 Sep" from "30 Sep · 10 days
  // left"), and the days left under it.
  const deadlineDay = term?.deadline
    ? (term.deadlineShort || term.deadline).split(' · ')[0]
    : ''

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${greeting}, ${firstName}`}
        title={term?.name || '1st Semester, AY 2026–2027'}
        description={`${myScholar?.scholarshipType || 'RA 7687'} · Award batch ${myScholar?.awardYear || '2024'} · ${myScholar?.programme || 'BS Computer Science'}, ${myScholar?.yearLevel || '3rd year'}`}
        actions={
          <Button variant="outline" onClick={() => navigate('scholar-status')}>
            Open Status
          </Button>
        }
      />

      {schoolTerms.length > 1 && (
        <FilterChips
          label="Academic term"
          value={term?.id || selectedTermId}
          onChange={setSelectedTermId}
          options={schoolTerms.map((t: any) => ({ value: t.id, label: t.name }))}
        />
      )}

      {/* Primary row: the checklist beside the actionable feature card. When a document
          came back, the feature card wears amber, previews the returned copy, and acts
          as the single primary call to action. */}
      <StaggerGroup className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
        {feature && (
          <FeatureCard
            className="lg:col-start-3 lg:row-start-1"
            tone={allCleared ? 'success' : returnedFiling ? 'warning' : 'primary'}
            tag={feature.tag}
            tagIcon={allCleared ? CircleCheck : returnedFiling ? RotateCcw : Clock3}
            meta={`Deadline ${term.deadline}`}
            title={feature.title}
            action={
              fixReturned
                ? { label: `Fix and refile ${returnedName}`, onClick: fixReturned }
                : startFiling
                  ? { label: `Upload ${notStartedName}`, onClick: startFiling }
                  : undefined
            }
            media={
              returnedFiling ? (
                <div className="hidden w-20 overflow-hidden rounded-lg border border-white/25 bg-white shadow-sm sm:block">
                  <GradesDocument
                    kind={returnedFiling.docKind || 'grades-cut'}
                    lines={returnedFiling.gradeLines || []}
                  />
                </div>
              ) : undefined
            }
          >
            {returnedFiling?.returnRemarks ? (
              <p className="line-clamp-3">“{returnedFiling.returnRemarks}”</p>
            ) : (
              feature.body
            )}
          </FeatureCard>
        )}
        <Card
          className={cn(
            'lg:row-start-1',
            feature ? 'lg:col-span-2 lg:col-start-1' : 'lg:col-span-3',
          )}
        >
          <CardHeader>
            <CardTitle>What to file this term</CardTitle>
            <CardDescription>
              Select a requirement to upload a file or read why it came back
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {enabledItems.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No filings recorded for this term yet.
              </p>
            ) : (
              enabledItems.map((filing) => {
                const names = filing.requirementKey === 'reg' ? regReq : gradesReq
                const isMandatory =
                  term?.checklist?.[filing.requirementKey]?.mandatory ?? filing.mandatory
                const extra =
                  filing.state === 'returned' && filing.returnReason
                    ? `Returned ${filing.returnDateShort || '20 Sep'}: ${filing.returnReason.toLowerCase()}`
                    : filing.state === 'submitted'
                      ? `Filed ${filing.filedDate}`
                      : filing.state === 'under_review'
                        ? `Under review by ${filing.claimedBy}`
                        : null
                return (
                  <button
                    key={filing.id}
                    type="button"
                    onClick={() =>
                      navigate('scholar-requirement', {
                        req: filing.requirementKey,
                        term: term?.name,
                      })
                    }
                    className="flex w-full items-center gap-4 rounded-lg bg-muted/70 px-4 py-3.5 text-left transition-colors hover:bg-muted"
                  >
                    <span
                      aria-hidden="true"
                      className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-card text-muted-foreground ring-1 ring-border sm:flex"
                    >
                      <FileText className="size-[1.125rem]" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm font-semibold text-foreground">
                        {names.schoolName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        DOST calls it the {names.dostName} ·{' '}
                        {isMandatory ? 'Mandatory' : 'Optional'}
                        {extra ? ` · ${extra}` : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <StatusBadge status={filing.state} />
                      <ChevronRight className="size-4 text-muted-foreground" />
                    </div>
                  </button>
                )
              })
            )}
          </CardContent>
        </Card>
      </StaggerGroup>

      {/* One compact progress line replaces four repetitive stat cards: document
          clearance progress, deadline urgency, and stipend state in one calm strip. */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3 md:items-center">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-medium">Term clearance</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {verifiedCount} of {mandatoryItems.length} mandatory verified
                </span>
              </div>
              <Progress
                value={progressPct}
                aria-label="Mandatory documents verified"
                className="h-2"
              />
            </div>

            <div className="flex items-center gap-3 md:border-l md:pl-5">
              <CalendarClock
                className={cn(
                  'size-4 shrink-0',
                  deadlineUrgent ? 'text-destructive' : 'text-muted-foreground',
                )}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Filing deadline</p>
                <p className="text-sm font-semibold">
                  {deadlineDay || 'Not set'}
                  {term?.daysLeftText && (
                    <span
                      className={cn(
                        'ml-2 text-xs font-medium',
                        deadlineUrgent
                          ? 'rounded bg-destructive/10 px-1.5 py-0.5 text-destructive'
                          : 'text-muted-foreground',
                      )}
                    >
                      {term.daysLeftText}
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 md:border-l md:pl-5">
              <div className="flex min-w-0 items-center gap-3">
                <Banknote
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Your stipend</p>
                  <p className="truncate text-sm font-semibold">{release.statusLabel}</p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => navigate('scholar-status')}
              >
                Details
                <ChevronRight className="ml-1 size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export function ScholarRequirement() {
  const {
    data,
    route,
    navigate,
    submitFiling,
    showToast,
    getDocumentUrl,
    syncing,
    session,
  } = useStore()
  const reqKey = route.params.req === 'reg' ? 'reg' : 'grades'
  const myScholar =
    data.scholars.find(
      (s: any) => s.email?.toLowerCase() === (session?.email || '').toLowerCase(),
    ) || data.scholars.find((s: any) => s.id === 's-bea')
  const myScholarId = myScholar?.id || 's-bea'
  const mySchoolId = myScholar?.schoolId || 'citu'
  const citu = data.schools.find((s: any) => s.id === mySchoolId) || data.schools[0]
  const requestedTerm = route.params.term
  const activeSchoolTerm =
    (requestedTerm &&
      data.terms.find(
        (t: any) => t.schoolId === mySchoolId && t.name === requestedTerm,
      )) ||
    data.terms.find(
      (t: any) =>
        t.schoolId === mySchoolId &&
        (t.checklist?.reg?.enabled || t.checklist?.grades?.enabled),
    ) ||
    data.terms.find((t: any) => t.schoolId === mySchoolId) ||
    data.terms[0]

  const existingFiling =
    (requestedTerm &&
      data.filings.find(
        (f: any) =>
          f.scholarId === myScholarId &&
          f.requirementKey === reqKey &&
          f.term === requestedTerm,
      )) ||
    (activeSchoolTerm &&
      data.filings.find(
        (f: any) =>
          f.scholarId === myScholarId &&
          f.requirementKey === reqKey &&
          f.term === activeSchoolTerm.name,
      )) ||
    data.filings.find(
      (f: any) => f.scholarId === myScholarId && f.requirementKey === reqKey,
    )

  const filing =
    existingFiling ||
    buildDraftFiling({
      scholar: myScholar,
      school: citu,
      term: activeSchoolTerm,
      reqKey,
    })
  const names = data.requirementNames[reqKey]

  const initialLines = useMemo(() => {
    const existing = Array.isArray(filing.gradeLines) ? filing.gradeLines : []
    if (existing.length > 0) return existing.map((l: any) => ({ ...l }))
    return reqKey === 'grades' ? [{ code: '', units: '', grade: '' }] : []
  }, [filing.id, filing.gradeLines, reqKey])

  const [lines, setLines] = useState(() => initialLines.map((l: any) => ({ ...l })))
  const [selectedFile, setSelectedFile] = useState<{
    name: string
    sizeLabel: string
    fileObj?: File
  } | null>(null)
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [formError, setFormError] = useState('')
  const [fileError, setFileError] = useState('')
  const [attempted, setAttempted] = useState(false)
  const [openingFile, setOpeningFile] = useState(false)
  const [storedPreviewUrl, setStoredPreviewUrl] = useState<string | null>(null)
  const [justFiled, setJustFiled] = useState(false)
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const file = selectedFile?.fileObj
    if (!file || !file.type.startsWith('image/')) {
      setLocalPreviewUrl(null)
      return
    }
    const url = URL.createObjectURL(file)
    setLocalPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [selectedFile])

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
  const term =
    data.terms.find((t: any) => t.schoolId === mySchoolId && t.name === filing.term) ||
    activeSchoolTerm ||
    data.terms[0]

  const isDirty =
    Boolean(selectedFile) ||
    JSON.stringify(lines) !== JSON.stringify(initialLines)

  const lowest = parseFloat(citu.gradingLowest) || 1.0
  const highest = parseFloat(citu.gradingHighest) || 5.0
  const passing = parseFloat(citu.passingGrade) || 3.0
  const higherIsBetter = citu.higherIsBetter
  const threshold = parseFloat(citu.threshold)

  const computed = useMemo(() => {
    let totalUnits = 0
    let weightedSum = 0
    const evaluated = lines.map((line) => {
      const u = parseFloat(line.units)
      const g = parseFloat(line.grade)
      const validUnits = !Number.isNaN(u) && u > 0 && u <= 15
      const minBound = Math.min(lowest, highest)
      const maxBound = Math.max(lowest, highest)
      const validGrade = !Number.isNaN(g) && g >= minBound && g <= maxBound
      if (validUnits && validGrade) {
        totalUnits += u
        weightedSum += u * g
      }
      const passes = validGrade ? (higherIsBetter ? g >= passing : g <= passing) : null
      return { ...line, validUnits, validGrade, passes }
    })
    const avg = totalUnits > 0 ? weightedSum / totalUnits : null
    const meetsThreshold =
      avg !== null && !Number.isNaN(threshold)
        ? higherIsBetter
          ? avg >= threshold
          : avg <= threshold
        : null
    return { evaluated, totalUnits, avg, meetsThreshold }
  }, [lines, lowest, highest, passing, higherIsBetter, threshold])

  const isVerified = filing.state === 'verified'
  // A scholar can file while nothing is filed, after a return, or again while it still
  // waits unclaimed; not while DOST-VII holds the claim (FR-CHK-002) or once verified.
  const canEdit = !isVerified && filing.state !== 'under_review'

  const handleFilePick = (file?: File) => {
    if (!file) return
    const allowed = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/heic',
      'image/webp',
    ]
    const extOk = /\.(pdf|jpe?g|png|heic|webp)$/i.test(file.name)
    if (!allowed.includes(file.type) && !extOk) {
      setFileError(
        'Choose a PDF, JPEG, PNG, HEIC, or WebP scan (other file types are not accepted).',
      )
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setFileError('File exceeds 10 MB. Upload a smaller scan.')
      return
    }
    setFileError('')
    setFormError('')
    const mb = Math.max(0.1, file.size / (1024 * 1024)).toFixed(1)
    setSelectedFile({
      name: file.name,
      sizeLabel: `${file.name.split('.').pop()?.toUpperCase()} · ${mb} MB`,
      fileObj: file,
    })
  }

  const addLine = () => {
    if (lines.length >= 30) {
      showToast('At most 30 subject lines are allowed.', 'info')
      return
    }
    setLines((prev) => [...prev, { code: '', units: '', grade: '' }])
  }

  const updateLine = (idx: number, field: string, val: string) => {
    setLines((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row)))
  }

  const removeLine = (idx: number) => {
    if (lines.length <= 1) return
    setLines((prev) => prev.filter((_, i) => i !== idx))
  }

  // Puts the keyboard (and the screen) on the first visible field marked invalid, so a
  // scholar at the bottom of a long phone page sees what stopped "File it".
  const focusFirstInvalid = () => {
    window.setTimeout(() => {
      const fields = Array.from(
        document.querySelectorAll<HTMLElement>('main [aria-invalid="true"]'),
      )
      const first = fields.find((el) => el.offsetParent !== null)
      first?.focus()
      first?.scrollIntoView({ block: 'center' })
    }, 0)
  }

  const handleSubmitFiling = async () => {
    if (!selectedFile) {
      setFormError(
        'Choose the scan to file first: drop it in "The file" above, or use the sample scan.',
      )
      window.setTimeout(() => {
        document.getElementById('scan-drop-zone')?.scrollIntoView({ block: 'center' })
        document.getElementById('scan-choose')?.focus({ preventScroll: true })
      }, 0)
      return
    }
    if (reqKey === 'grades') {
      const hasInvalid =
        computed.evaluated.length === 0 ||
        computed.evaluated.some((l) => !l.code.trim() || !l.validUnits || !l.validGrade)
      if (hasInvalid) {
        setAttempted(true)
        setFormError(
          `Fix the subject lines marked in red: each needs a subject code, units between 0 and 15, and a grade within ${citu.short}'s ${citu.gradingLowest} to ${citu.gradingHighest} scale.`,
        )
        focusFirstInvalid()
        return
      }
    }
    setFormError('')
    setAttempted(false)
    const { _draft, ...cleanDraft } = filing as any
    const res = await submitFiling({
      filingId: filing.id,
      fileName: selectedFile.name,
      fileSize: selectedFile.sizeLabel,
      fileObj: selectedFile.fileObj,
      gradeLines: reqKey === 'grades' ? lines : [],
      draft: _draft ? cleanDraft : undefined,
    })
    if (res?.ok !== false) {
      setSelectedFile(null)
      setJustFiled(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const openStoredDocument = async () => {
    if (!filing.storagePath) return
    setOpeningFile(true)
    const url = await getDocumentUrl(filing.storagePath)
    setOpeningFile(false)
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer')
    } else {
      showToast('Could not generate a signed link for this file.', 'error')
    }
  }

  // Lines that can't count toward the weighted average yet (missing or out-of-scale).
  const notCounted = computed.evaluated.filter(
    (l) => !(l.validUnits && l.validGrade),
  ).length

  return (
    <div className="space-y-6">
      {/* The breadcrumb is the quiet line of context above the title, where the reel's
          inner pages put theirs. */}
      <PageHeader
        eyebrow={
          <Breadcrumbs
            items={[
              { label: 'Home', onClick: () => navigate('scholar-dashboard') },
              { label: filing.term || term?.name || '1st Semester, AY 2026–2027' },
              { label: names.schoolName },
            ]}
          />
        }
        title={names.schoolName}
        // The due date moved to the figures under the header, so it is said once.
        description={`DOST calls it the ${names.dostName} · ${filing.mandatory ? 'Mandatory' : 'Optional'}`}
        badge={<StatusBadge status={filing.state} />}
      />

      {/* The reel's row of figures under the title: when it is due, how many copies are on
          record, and (for grades) the weighted average as it stands, which follows the
          grade lines below as they are typed. */}
      <StaggerGroup className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:gap-6">
        <StatCard
          label="Due"
          value={
            isVerified
              ? 'Verified'
              : term?.deadline
                ? (term.deadlineShort || term.deadline).split(' · ')[0]
                : 'Not set'
          }
          hint={
            isVerified
              ? `On ${filing.verifiedDate || '20 September'} · nothing more to do`
              : term?.deadline
                ? term.daysLeftText || term.deadline
                : 'The Regional Office has not set a deadline yet'
          }
        />
        <StatCard
          label="Copies on record"
          value={filing.versions.length}
          hint="Every filed copy stays on record"
        />
        {reqKey === 'grades' ? (
          <StatCard
            label="Weighted average"
            value={computed.avg !== null ? computed.avg.toFixed(4) : 'Not yet'}
            hint={
              computed.avg !== null
                ? `${computed.totalUnits} units${citu.threshold ? ` · asks for ${citu.threshold} or ${higherIsBetter ? 'higher' : 'lower'}` : ''}`
                : 'Enter your grades below'
            }
          />
        ) : (
          <StatCard
            label="Requirement"
            value={filing.mandatory ? 'Mandatory' : 'Optional'}
            hint={`DOST calls it the ${names.dostName}`}
          />
        )}
      </StaggerGroup>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          {justFiled && (
            <Alert variant="success">
              <CheckCircle2 className="size-4" />
              <AlertTitle>Filed — waiting for DOST-VII to check</AlertTitle>
              <AlertDescription className="space-y-3">
                <p>
                  Your new copy is on record (earlier versions stay saved). Once DOST-VII
                  claims and verifies every mandatory document, you are cleared for the
                  next release batch.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => navigate('scholar-dashboard')}
                  >
                    Back to Home
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => navigate('scholar-status')}
                  >
                    View stipend status
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {filing.state === 'returned' && (
            <div className="space-y-3">
              <Alert variant="destructive">
                <AlertTriangle className="size-4" />
                <AlertTitle>
                  Returned on {filing.returnDate || '20 September'}:{' '}
                  {(filing.returnReason || 'illegible').toLowerCase()}
                </AlertTitle>
                <AlertDescription>
                  {filing.returnRemarks ? `“${filing.returnRemarks}” ` : ''}File a
                  corrected copy. Your earlier copy stays on record.
                </AlertDescription>
              </Alert>
              {/* On phones, show what was wrong right beside the return remark instead
                  of 2,000px down in the desktop aside. */}
              {!selectedFile && (
                <Card className="lg:hidden">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">
                      Returned copy ({filing.fileName})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="max-h-56 overflow-hidden rounded-lg border bg-muted">
                      {storedPreviewUrl ? (
                        <img
                          src={storedPreviewUrl}
                          alt={filing.fileName}
                          className="h-auto w-full object-contain"
                        />
                      ) : (
                        <GradesDocument kind={filing.docKind} lines={lines} />
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {filing.state === 'submitted' && (
            <Alert>
              <Clock className="size-4" />
              <AlertTitle>Submitted on {filing.filedDate}</AlertTitle>
              <AlertDescription>
                Waiting for DOST-VII to claim and check it. Filing again keeps earlier
                versions on record.
              </AlertDescription>
            </Alert>
          )}

          {filing.state === 'under_review' && (
            <Alert>
              <Clock className="size-4" />
              <AlertTitle>Under review by {filing.claimedBy}</AlertTitle>
              <AlertDescription>
                DOST-VII is currently checking this filing.
              </AlertDescription>
            </Alert>
          )}

          {isVerified && (
            <Alert variant="success">
              <CheckCircle2 className="size-4" />
              <AlertTitle>Verified on {filing.verifiedDate || '20 September'}</AlertTitle>
              <AlertDescription>
                Nothing more to do for this requirement. It can no longer be changed.
              </AlertDescription>
            </Alert>
          )}

          {canEdit && (
            <Card>
              <CardHeader>
                <CardTitle>The file</CardTitle>
                <CardDescription>
                  From {citu.short}: {names.instructions}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div
                  id="scan-drop-zone"
                  // The whole box opens the file picker for a mouse and takes a dropped
                  // file; keyboard and screen-reader users use the Choose a file button
                  // inside it, so no button sits inside another button.
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDragOver(true)
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setDragOver(false)
                    handleFilePick(e.dataTransfer.files?.[0])
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
                    dragOver
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-muted/30 hover:border-muted-foreground/50 hover:bg-muted/50'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    hidden
                    accept=".pdf,.jpg,.jpeg,.png,.heic,.webp"
                    onChange={(e) => handleFilePick(e.target.files?.[0])}
                  />
                  <div className="flex size-11 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-xs">
                    <Upload className="size-5" />
                  </div>
                  <p className="text-sm font-medium">
                    {selectedFile
                      ? `Selected: ${selectedFile.name}`
                      : 'Choose a file or drop a scan here'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {selectedFile
                      ? selectedFile.sizeLabel
                      : 'PDF, JPEG, PNG, HEIC or WebP · up to 10 MB'}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                    <Button
                      id="scan-choose"
                      type="button"
                      size="sm"
                      aria-describedby={fileError ? 'scan-file-error' : undefined}
                      onClick={(e) => {
                        e.stopPropagation()
                        fileInputRef.current?.click()
                      }}
                    >
                      <Upload className="mr-1.5 size-3.5" />
                      Choose a file
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        setFormError('')
                        setFileError('')
                        setSelectedFile({
                          name:
                            reqKey === 'grades'
                              ? 'ctc-grades-v2-clear.pdf'
                              : 'study-load-2026-1.pdf',
                          sizeLabel: 'PDF · 2.1 MB',
                        })
                        showToast('Attached sample clear scan for prototype.')
                      }}
                    >
                      <FileText className="mr-1.5 size-3.5" />
                      Use clear sample scan
                    </Button>
                  </div>
                </div>
                {fileError && (
                  <p
                    id="scan-file-error"
                    role="alert"
                    className="mt-2 text-xs font-medium text-destructive"
                  >
                    {fileError}
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {reqKey === 'grades' && (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>Your grades, subject by subject</CardTitle>
                    <CardDescription>
                      {citu.short}'s scale: {citu.gradingLowest} to {citu.gradingHighest},{' '}
                      {higherIsBetter ? 'higher is better' : 'lower is better'}
                    </CardDescription>
                  </div>
                  {canEdit && (
                    <Button type="button" variant="outline" size="sm" onClick={addLine}>
                      <Plus className="mr-1 size-3.5" />
                      Add a subject
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Phones (under 640px): one stacked block per grade line, so the subject,
                    units, grade and "passes?" all fit without scrolling sideways. The
                    table below takes over from 640px up. Both read and write the same lines. */}
                <ol className="card-flush divide-y sm:hidden" aria-label="Grade lines">
                  {computed.evaluated.map((row, idx) => (
                    <li key={idx} className="space-y-3 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="w-5 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                          {idx + 1}
                        </span>
                        {canEdit ? (
                          <Input
                            value={row.code}
                            aria-label={`Line ${idx + 1}, subject code`}
                            aria-invalid={attempted && !row.code.trim()}
                            placeholder="Subject code"
                            className="flex-1 font-mono uppercase"
                            onChange={(e) => updateLine(idx, 'code', e.target.value)}
                          />
                        ) : (
                          <span className="flex-1 font-mono text-sm">{row.code}</span>
                        )}
                        {canEdit && lines.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Remove line ${idx + 1}`}
                            onClick={() => removeLine(idx)}
                          >
                            <Trash2 className="size-4 text-muted-foreground" />
                          </Button>
                        )}
                      </div>
                      <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-3 pl-7">
                        <div className="space-y-1">
                          <Label
                            htmlFor={`grade-line-${idx}-units`}
                            className="text-xs font-normal text-muted-foreground"
                          >
                            Units
                          </Label>
                          {canEdit ? (
                            <Input
                              id={`grade-line-${idx}-units`}
                              inputMode="decimal"
                              value={row.units}
                              aria-invalid={attempted && !row.validUnits}
                              className="text-right font-mono tabular-nums"
                              onChange={(e) => updateLine(idx, 'units', e.target.value)}
                            />
                          ) : (
                            <p
                              id={`grade-line-${idx}-units`}
                              className="font-mono text-sm tabular-nums"
                            >
                              {row.units}
                            </p>
                          )}
                        </div>
                        <div className="space-y-1">
                          <Label
                            htmlFor={`grade-line-${idx}-grade`}
                            className="text-xs font-normal text-muted-foreground"
                          >
                            Grade
                          </Label>
                          {canEdit ? (
                            <Input
                              id={`grade-line-${idx}-grade`}
                              inputMode="decimal"
                              value={row.grade}
                              aria-invalid={attempted && !row.validGrade}
                              className="text-right font-mono tabular-nums"
                              onChange={(e) => updateLine(idx, 'grade', e.target.value)}
                            />
                          ) : (
                            <p
                              id={`grade-line-${idx}-grade`}
                              className="font-mono text-sm tabular-nums"
                            >
                              {row.grade}
                            </p>
                          )}
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground">Passes?</p>
                          <div className="flex h-11 items-center">
                            <PassesBadge passes={row.passes} />
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>

                <div className="hidden card-flush overflow-x-auto sm:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">#</TableHead>
                        <TableHead>Subject code</TableHead>
                        <TableHead className="w-24 text-right">Units</TableHead>
                        <TableHead className="w-28 text-right">Grade</TableHead>
                        <TableHead className="w-24">Passes?</TableHead>
                        {canEdit && <TableHead className="w-10" />}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {computed.evaluated.map((row, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                            {idx + 1}
                          </TableCell>
                          <TableCell>
                            {canEdit ? (
                              <Input
                                value={row.code}
                                aria-label={`Line ${idx + 1}, subject code`}
                                aria-invalid={attempted && !row.code.trim()}
                                className="h-8 min-w-28 font-mono text-xs uppercase"
                                onChange={(e) => updateLine(idx, 'code', e.target.value)}
                              />
                            ) : (
                              <span className="font-mono text-sm">{row.code}</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {canEdit ? (
                              <Input
                                inputMode="decimal"
                                value={row.units}
                                aria-invalid={attempted && !row.validUnits}
                                aria-label={`Line ${idx + 1}, units`}
                                className="ml-auto h-8 w-20 text-right font-mono text-xs tabular-nums"
                                onChange={(e) => updateLine(idx, 'units', e.target.value)}
                              />
                            ) : (
                              <span className="font-mono text-sm tabular-nums">
                                {row.units}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {canEdit ? (
                              <Input
                                inputMode="decimal"
                                value={row.grade}
                                aria-invalid={attempted && !row.validGrade}
                                aria-label={`Line ${idx + 1}, grade`}
                                className="ml-auto h-8 w-24 text-right font-mono text-xs tabular-nums"
                                onChange={(e) => updateLine(idx, 'grade', e.target.value)}
                              />
                            ) : (
                              <span className="font-mono text-sm tabular-nums">
                                {row.grade}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            <PassesBadge passes={row.passes} />
                          </TableCell>
                          {canEdit && (
                            <TableCell className="text-right">
                              {lines.length > 1 && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-xs"
                                  aria-label={`Remove line ${idx + 1}`}
                                  onClick={() => removeLine(idx)}
                                >
                                  <Trash2 className="size-3.5 text-muted-foreground" />
                                </Button>
                              )}
                            </TableCell>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium">Weighted average</p>
                    <p className="text-xs text-muted-foreground">
                      {/* Says what the threshold is in plain words. It compares the
                          average only; it never declares standing (FR-ADM-003). */}
                      {citu.threshold
                        ? `Your scholarship asks for an average of ${citu.threshold} or ${
                            higherIsBetter ? 'higher' : 'lower'
                          } (Agreement §VII.A). ${
                            computed.meetsThreshold === null
                              ? 'Enter your grades to compare.'
                              : computed.meetsThreshold
                                ? 'This average meets it.'
                                : 'This average is below it.'
                          }`
                        : `DOST-SEI Central Office has not set the minimum average for ${citu.short} yet.`}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-base font-semibold tabular-nums">
                      {computed.avg !== null
                        ? `${computed.avg.toFixed(4)} · ${computed.totalUnits} units`
                        : 'Not yet'}
                    </span>
                    {notCounted > 0 && computed.avg !== null && (
                      <p className="text-xs text-muted-foreground">
                        {notCounted === 1
                          ? '1 line not counted yet'
                          : `${notCounted} lines not counted yet`}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* On phones this bar stays pinned to the bottom of the screen while the
              scholar scrolls the long requirement page, so "File it" and anything that
              stopped it are always in reach. On wider screens it sits in the flow. */}
          {canEdit && (
            <div
              data-sticky-actions
              className="space-y-3 max-sm:sticky max-sm:bottom-0 max-sm:z-10 max-sm:-mx-4 max-sm:border-t max-sm:bg-background/95 max-sm:px-4 max-sm:pt-3 max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-sm:backdrop-blur"
            >
              {formError && (
                <Alert variant="destructive" role="alert">
                  <AlertTriangle className="size-4" />
                  <AlertTitle>Not filed yet</AlertTitle>
                  <AlertDescription>{formError}</AlertDescription>
                </Alert>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  className="max-sm:flex-1"
                  disabled={syncing}
                  onClick={handleSubmitFiling}
                >
                  {syncing ? 'Uploading and filing…' : 'File it'}
                </Button>
                {isDirty ? (
                  <ConfirmAction
                    open={confirmCancelOpen}
                    onOpenChange={setConfirmCancelOpen}
                    title="Discard your unsaved changes?"
                    description="Your edited grade lines and chosen file have not been filed yet. Leaving this page will discard them."
                    confirmLabel="Discard changes"
                    destructive
                    onConfirm={() => navigate('scholar-dashboard')}
                  >
                    <Button type="button" variant="outline">
                      Cancel
                    </Button>
                  </ConfirmAction>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate('scholar-dashboard')}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>

        <aside className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Versions</CardTitle>
              <CardDescription>Every filed copy stays on record.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {filing.versions.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing filed yet.</p>
              ) : (
                <ol className="card-flush divide-y" aria-label="Versions">
                  {filing.versions.map((v) => (
                    <li
                      key={v.version}
                      className="flex items-start justify-between gap-3 px-4 py-3"
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-medium">Version {v.version}</p>
                        <p className="text-xs text-muted-foreground">{v.summary}</p>
                      </div>
                      <StatusBadge status={v.state} />
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">File preview</CardTitle>
                  <CardDescription className="font-mono text-xs">
                    {selectedFile ? selectedFile.sizeLabel : filing.fileSize}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-1">
                  {filing.storagePath && (
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      disabled={openingFile || syncing}
                      title="Open uploaded file"
                      aria-label="Open uploaded file"
                      onClick={openStoredDocument}
                    >
                      <ExternalLink className="size-3.5" />
                    </Button>
                  )}
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        title="Expand scan"
                        aria-label="Expand scan"
                      >
                        <Maximize2 className="size-3.5" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>
                          {selectedFile ? selectedFile.name : filing.fileName}
                        </DialogTitle>
                      </DialogHeader>
                      <div className="overflow-hidden rounded-lg border bg-muted">
                        {localPreviewUrl ? (
                          <img
                            src={localPreviewUrl}
                            alt={selectedFile?.name || 'Selected file'}
                            className="h-auto w-full object-contain"
                          />
                        ) : !selectedFile && storedPreviewUrl ? (
                          <img
                            src={storedPreviewUrl}
                            alt={filing.fileName}
                            className="h-auto w-full object-contain"
                          />
                        ) : !selectedFile && filing.state === 'not_started' ? (
                          <p className="px-4 py-12 text-center text-sm text-muted-foreground">
                            Choose a file to preview it here.
                          </p>
                        ) : (
                          <GradesDocument
                            kind={
                              selectedFile
                                ? reqKey === 'grades'
                                  ? 'grades'
                                  : 'registration'
                                : filing.docKind
                            }
                            lines={lines}
                          />
                        )}
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-lg border bg-muted">
                {localPreviewUrl ? (
                  <img
                    src={localPreviewUrl}
                    alt={selectedFile?.name || 'Selected file'}
                    className="h-auto w-full object-contain"
                  />
                ) : !selectedFile && storedPreviewUrl ? (
                  <img
                    src={storedPreviewUrl}
                    alt={filing.fileName}
                    className="h-auto w-full object-contain"
                  />
                ) : !selectedFile && filing.state === 'not_started' ? (
                  <p className="px-4 py-10 text-center text-xs text-muted-foreground">
                    Choose a file to preview it here.
                  </p>
                ) : (
                  <GradesDocument
                    kind={
                      selectedFile
                        ? reqKey === 'grades'
                          ? 'grades'
                          : 'registration'
                        : filing.docKind
                    }
                    lines={lines}
                  />
                )}
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}

// Where Bea's current-term release stands, worked out from the same records every other
// role sees: her filings (cleared only when every mandatory one is verified), the current
// DOST-VII batch, and CIT-U's tuition remittance. Used by Status and by the dashboard, so
// the two never disagree. No step predicts a date (FR-REL-003).
function scholarRelease(data, scholarId = 's-bea') {
  const batchCurrent =
    data.releaseBatches.find((b) => b.id === 'VII-2026-014') || data.releaseBatches[0]
  const beaInBatch = batchCurrent?.scholars.find((s) => s.id === scholarId)
  const remittanceCurrent = data.remittances.find((r) => r.id === '2026-09-0412')
  const beaTuition = remittanceCurrent?.scholars.find((s) => s.id === scholarId)

  const mandatory = data.filings.filter((f) => f.scholarId === scholarId && f.mandatory)
  const cleared = mandatory.length > 0 && mandatory.every((f) => f.state === 'verified')
  const returned = mandatory.find((f) => f.state === 'returned')
  const returnedName = returned
    ? data.requirementNames[returned.requirementKey]?.schoolName
    : ''
  const verifiedDates = mandatory.map((f) => f.verifiedDate).filter(Boolean)
  const clearedDate = cleared ? verifiedDates[verifiedDates.length - 1] || '20 Sep' : ''
  const listedDate = (batchCurrent?.startedMeta || '').match(/\d{1,2} [A-Z][a-z]{2}/)?.[0]

  const inList = Boolean(beaInBatch) && !beaInBatch?.removed
  const isSent = inList && ['sent', 'approved', 'released'].includes(batchCurrent?.status)
  const isApproved = inList && ['approved', 'released'].includes(batchCurrent?.status)
  const isReleased = inList && batchCurrent?.status === 'released'

  const statusKey = beaInBatch?.removed
    ? 'off'
    : isReleased
      ? 'released'
      : isApproved
        ? 'approved'
        : isSent
          ? 'sent'
          : inList
            ? 'draft'
            : cleared
              ? 'verified'
              : 'pending'
  const statusLabel = beaInBatch?.removed
    ? 'Moved to a later batch'
    : isReleased
      ? 'Released'
      : isApproved
        ? 'Approved by Central Office'
        : isSent
          ? 'Sent to Central Office'
          : inList
            ? "In the Regional Office's list"
            : cleared
              ? 'Cleared'
              : 'Documents outstanding'

  const steps = [
    {
      status: cleared ? 'done' : 'now',
      title: 'Documents outstanding',
      when: cleared
        ? `Until ${clearedDate}`
        : returned
          ? `Your ${returnedName} came back on ${returned.returnDateShort || '20 Sep'}. File a corrected copy by 30 September.`
          : 'Due 30 September',
    },
    {
      status: cleared ? 'done' : 'todo',
      title: 'Cleared',
      when: cleared ? `${clearedDate} · every mandatory document verified` : 'Not yet',
    },
    {
      status: inList ? 'done' : cleared ? 'now' : 'todo',
      title: "In the Regional Office's list",
      when: inList ? `${listedDate || 'Recorded'} · recorded by DOST-VII` : 'Not yet',
    },
    {
      status: isApproved ? 'done' : isSent ? 'now' : 'todo',
      title: 'Sent to Central Office',
      when: isSent ? `${batchCurrent.sentDate} · recorded by DOST-VII` : 'Not yet',
    },
    {
      status: isReleased ? 'done' : isApproved ? 'now' : 'todo',
      title: 'Approved by Central Office',
      when: isApproved
        ? `${batchCurrent.approvedDate} · ${batchCurrent.approvedBy}`
        : 'Not yet',
    },
    {
      status: isReleased ? 'done' : 'todo',
      title: 'Released by Central Office',
      when: isReleased
        ? `${batchCurrent.releasedDate} · LandBank credits your account after this`
        : 'Not yet',
    },
  ]
  const current = steps.find((s) => s.status === 'now') || steps[steps.length - 1]

  const tuitionSteps = [
    {
      status: remittanceCurrent?.sentDate ? 'done' : 'todo',
      title: 'DOST sent your 1st Semester tuition to CIT-U',
      when: remittanceCurrent?.sentDate || 'Not yet',
    },
    {
      status: beaTuition?.creditedDate ? 'done' : 'todo',
      title: 'CIT-U credited it to your account',
      when: beaTuition?.creditedDate || 'Not credited yet',
    },
  ]

  return {
    batchCurrent,
    beaInBatch,
    inList,
    statusKey,
    statusLabel,
    steps,
    current,
    tuitionSteps,
  }
}

export function ScholarStatus() {
  const { data, session } = useStore()
  const myScholar =
    data.scholars.find(
      (s: any) => s.email?.toLowerCase() === (session?.email || '').toLowerCase(),
    ) || data.scholars.find((s: any) => s.id === 's-bea')
  const myScholarId = myScholar?.id || 's-bea'
  const {
    batchCurrent,
    beaInBatch,
    inList,
    statusKey: batchStatusKey,
    statusLabel: batchStatusLabel,
    steps: releaseSteps,
    tuitionSteps,
  } = scholarRelease(data, myScholarId)
  const [tab, setTab] = useState('term')

  // Earlier released batches from the database for this scholar (never hard-coded).
  const earlierReleases = data.releaseBatches
    .filter(
      (b: any) =>
        b.status === 'released' &&
        (b.scholars || []).some((s: any) => s.id === myScholarId && !s.removed),
    )
    .map((b: any) => ({
      batch: b,
      entry: (b.scholars || []).find((s: any) => s.id === myScholarId && !s.removed),
    }))
  const latestRelease = earlierReleases[0] || null

  // The figures across the top of "This term", as the reel's Growth page leads with four.
  // Each one repeats what a card below says in full, so none is new information.
  const requested = inList ? beaInBatch?.amount : ''
  const tuitionCredited = tuitionSteps[1]?.status === 'done'
  const tuitionSent = tuitionSteps[0]?.status === 'done'

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Recorded by DOST-VII, Central Office and CIT-U"
        title="Stipend and tuition"
        description="Where your money is, step by step. Each step shows the date someone recorded it; no step predicts a date."
      />

      {/* The reel's tabs under the title: this term's release and tuition, and the terms
          already released. */}
      <Tabs value={tab} onValueChange={setTab} className="gap-6">
        <PageTabsList aria-label="Which term">
          <PageTab value="term">This term</PageTab>
          <PageTab value="earlier" count={earlierReleases.length}>
            Earlier terms
          </PageTab>
        </PageTabsList>

        <TabsContent value="term" className="space-y-6">
          <StaggerGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-6 xl:grid-cols-4">
            <StatCard
              label="Your stipend"
              value={batchStatusLabel}
              hint={releaseSteps.find((s) => s.status === 'now')?.when}
            />
            <StatCard
              label="Requested for you"
              value={requested || 'Not yet'}
              hint={
                requested
                  ? 'As the Regional Office recorded it'
                  : 'Added once every mandatory document is verified'
              }
            />
            <StatCard
              label="Tuition"
              value={
                tuitionCredited
                  ? 'Credited'
                  : tuitionSent
                    ? 'Sent to CIT-U'
                    : 'Not sent yet'
              }
              hint={tuitionCredited ? tuitionSteps[1].when : tuitionSteps[0]?.when}
            />
            <StatCard
              label="Last release"
              value={
                latestRelease?.batch?.releasedDate
                  ? latestRelease.batch.releasedDate
                      .split(' ')
                      .slice(0, 2)
                      .map((p: string, i: number) => (i === 1 ? p.slice(0, 3) : p))
                      .join(' ')
                  : 'None yet'
              }
              hint={
                latestRelease
                  ? `${latestRelease.batch.term} · ${latestRelease.entry?.amount || ''}`
                  : 'No released batches on record'
              }
            />
          </StaggerGroup>

          {/* The reel's wide card beside a narrower one: the release, step by step, then
              tuition and the benefits in the side column. */}
          <StaggerGroup className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <CardTitle>Release for {batchCurrent?.term}</CardTitle>
                    <CardDescription>
                      {(batchCurrent?.benefits || []).join('; ')}
                    </CardDescription>
                  </div>
                  <StatusBadge status={batchStatusKey} label={batchStatusLabel} />
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {beaInBatch?.removed && (
                  <Alert>
                    <AlertTitle>Moved to a later batch</AlertTitle>
                    <AlertDescription>
                      {beaInBatch.removeReason} Nothing is forfeited — your allowance
                      stays owed in a later batch.
                    </AlertDescription>
                  </Alert>
                )}

                <StepTimeline steps={releaseSteps} />

                <Separator />

                {inList ? (
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">Requested by DOST-VII</p>
                      <p className="text-xs text-muted-foreground">
                        As the Regional Office recorded it.
                      </p>
                    </div>
                    <span className="font-mono text-lg font-semibold tabular-nums">
                      {beaInBatch?.amount}
                    </span>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No amount is requested for you yet. The Regional Office adds you to
                    its list once every mandatory document for the term is verified.
                  </p>
                )}
              </CardContent>
            </Card>

            <div className="space-y-4 lg:space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Tuition</CardTitle>
                  <CardDescription>
                    The amount is settled between DOST and CIT-U, so only the dates show
                    here.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <StepTimeline steps={tuitionSteps} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Your benefits</CardTitle>
                  <CardDescription>
                    Each a ceiling, payable subject to availability of funds (Agreement
                    §VI).
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {data.benefits.slice(0, 3).map((b) => (
                    <div
                      className="flex items-center justify-between gap-2 rounded-lg bg-muted/70 px-4 py-3"
                      key={b.id}
                    >
                      <span className="text-sm font-medium">{b.name}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        Up to <span className="font-mono tabular-nums">{b.ceiling}</span>{' '}
                        {b.frequency === 'Monthly'
                          ? '/ mo'
                          : b.frequency === 'Each academic year'
                            ? '/ yr'
                            : b.frequency.toLowerCase()}
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </StaggerGroup>
        </TabsContent>

        <TabsContent value="earlier" className="space-y-6">
          {earlierReleases.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No earlier releases recorded for your account yet.
              </CardContent>
            </Card>
          ) : (
            earlierReleases.map(({ batch: relBatch, entry }) => (
              <Card key={relBatch.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <CardTitle>Release for {relBatch.term}</CardTitle>
                      <CardDescription>
                        {(relBatch.benefits || []).join('; ')}
                      </CardDescription>
                    </div>
                    <StatusBadge status="released" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Released by Central Office on {relBatch.releasedDate}. LandBank
                    credits your account after this; SEIskolar can't see that step.
                  </p>
                  <div className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-3 text-sm">
                    <span className="font-medium">
                      Batch <span className="font-mono">{relBatch.id}</span> ·{' '}
                      {(relBatch.benefits || []).join(', ')}
                    </span>
                    <span className="font-display text-base font-semibold tabular-nums">
                      {entry?.amount || '—'}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

// Scholar Profile, Contact Details & Security (SRS §2.2 & StudentAid / GOV.UK standards).
export function ScholarAccount() {
  const { data, session, activeRole, updateOwnProfile, updateOwnPassword, syncing } =
    useStore()
  const myScholar =
    data.scholars.find(
      (s: any) => s.email?.toLowerCase() === (session?.email || '').toLowerCase(),
    ) || data.scholars.find((s: any) => s.id === 's-bea')

  const [fullName, setFullName] = useState(activeRole?.who || session?.who || '')
  const [phone, setPhone] = useState(session?.phone || '')
  const [profileErr, setProfileErr] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwErr, setPwErr] = useState('')
  const [savingPw, setSavingPw] = useState(false)

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!fullName.trim()) {
      setProfileErr('Enter your full name.')
      return
    }
    setProfileErr('')
    setSavingProfile(true)
    await updateOwnProfile({ fullName, phone })
    setSavingProfile(false)
  }

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassword.length < 8) {
      setPwErr('Password must be at least 8 characters long.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPwErr('Passwords do not match.')
      return
    }
    setPwErr('')
    setSavingPw(true)
    const res = await updateOwnPassword(newPassword)
    setSavingPw(false)
    if (res?.ok) {
      setNewPassword('')
      setConfirmPassword('')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Scholar account"
        title="Profile & security"
        description="Update your contact details or change your password. Scholarship details are maintained by your DOST Regional Office."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="size-4 text-primary-text" aria-hidden="true" />
              Scholarship record
            </CardTitle>
            <CardDescription>Read-only official award details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Scholar number</span>
              <span className="font-mono font-medium">
                {myScholar?.scholarNumber || '2024-07-00001'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">School</span>
              <span className="font-medium">{myScholar?.school || 'CIT-U'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Programme</span>
              <span className="text-right font-medium">
                {myScholar?.programme || 'BS Computer Science'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Scholarship type</span>
              <span className="font-medium">
                {myScholar?.scholarshipType || 'RA 7687'} ·{' '}
                {myScholar?.awardYear || '2024'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Year level</span>
              <span className="font-medium">{myScholar?.yearLevel || '3rd year'}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Contact details</CardTitle>
            <CardDescription>Saved directly to your Supabase profile</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSaveProfile} noValidate>
              {profileErr && (
                <Alert variant="destructive" role="alert">
                  <AlertTriangle className="size-4" />
                  <AlertDescription>{profileErr}</AlertDescription>
                </Alert>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="acct-email">Email (read-only)</Label>
                <Input
                  id="acct-email"
                  value={activeRole?.email || session?.email || ''}
                  readOnly
                  className="bg-muted text-muted-foreground"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="acct-name">Full name</Label>
                <Input
                  id="acct-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="acct-phone">Mobile number</Label>
                <Input
                  id="acct-phone"
                  type="tel"
                  placeholder="09XX XXX XXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={savingProfile || syncing}
              >
                {savingProfile ? 'Saving…' : 'Save contact details'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="size-4 text-primary-text" aria-hidden="true" />
              Change password
            </CardTitle>
            <CardDescription>Updates your Supabase sign-in credentials</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSavePassword} noValidate>
              {pwErr && (
                <Alert variant="destructive" role="alert">
                  <AlertTriangle className="size-4" />
                  <AlertDescription>{pwErr}</AlertDescription>
                </Alert>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="acct-new-pw">New password</Label>
                <Input
                  id="acct-new-pw"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value)
                    if (pwErr) setPwErr('')
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="acct-confirm-pw">Confirm new password</Label>
                <Input
                  id="acct-confirm-pw"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Re-enter your new password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value)
                    if (pwErr) setPwErr('')
                  }}
                />
              </div>
              <Button type="submit" className="w-full" disabled={savingPw || syncing}>
                {savingPw ? 'Updating password…' : 'Update password'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
