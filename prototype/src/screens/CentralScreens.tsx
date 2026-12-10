import React, { useEffect, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Layers,
  Shield,
  Users,
} from 'lucide-react'
import { useStore } from '../context/StoreContext.jsx'
import {
  Breadcrumbs,
  FilterChips,
  PageHeader,
  PageTab,
  PageTabsList,
  StatCard,
  StatusBadge,
} from '../components/ui-helpers.tsx'
import { ConfirmAction } from '../components/ConfirmAction.tsx'
import { Mark } from '../components/Icons.jsx'
import { StaggerGroup } from '../components/MotionPrimitives.tsx'
import { DEMO_TODAY_ISO, isoToLong, longToIso } from '../lib/dates.ts'
import {
  computeBatchTotals,
  expandBatchScholars,
  formatPesos,
  parsePesos,
} from '../lib/money.ts'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { Tabs, TabsContent } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

// The tabs on Central Office's list of batches: the Status list's options, in order.
const BATCH_TABS = [
  { value: 'all', label: 'All' },
  { value: 'sent', label: 'Sent' },
  { value: 'approved', label: 'Approved' },
  { value: 'returned', label: 'Returned' },
  { value: 'released', label: 'Released' },
]

export function CentralHome() {
  const { data, navigate } = useStore()
  const nonDraftBatches = data.releaseBatches.filter((b: any) => b.status !== 'draft')
  const batchesWaiting = nonDraftBatches.filter(
    (b: any) => b.status === 'sent' || b.status === 'approved',
  )
  const pendingProposals = data.proposals.filter((p: any) => p.status === 'pending')
  const disputedRemittances = data.remittances.filter((r: any) => r.status === 'disputed')

  // Derive each region's scholar count from one consistent source: school totals when
  // school rows exist for that region, falling back to the largest non-draft batch
  // submitted by that region so DOST-VI / DOST-X never display 0 beside active batches.
  const regionStats = data.regions.map((r: any) => {
    const regCode = `DOST-${r.code}`
    const regSchools = data.schools.filter((s: any) => s.region === regCode)
    const schoolScholars = regSchools.reduce(
      (sum: number, s: any) => sum + (s.scholarsCount || 0),
      0,
    )
    const schoolCleared = regSchools.reduce(
      (sum: number, s: any) => sum + (s.clearedCount || 0),
      0,
    )
    const maxBatchScholars = nonDraftBatches
      .filter((b: any) => b.region === regCode)
      .reduce((max: number, b: any) => Math.max(max, b.totalCount || 0), 0)
    const regScholars =
      regSchools.length > 0
        ? Math.max(schoolScholars, maxBatchScholars)
        : maxBatchScholars
    const regCleared =
      regSchools.length > 0 ? Math.max(schoolCleared, maxBatchScholars) : maxBatchScholars
    return {
      region: r,
      regCode,
      schoolsCount: regSchools.length,
      regScholars,
      regCleared,
    }
  })

  const totalScholars = regionStats.reduce((sum, r) => sum + r.regScholars, 0)
  const totalCleared = regionStats.reduce((sum, r) => sum + r.regCleared, 0)
  const totalWaitingPesos = batchesWaiting.reduce(
    (sum: number, b: any) => sum + computeBatchTotals(b).totalAmount,
    0,
  )
  const clearedPct = totalScholars ? Math.round((totalCleared / totalScholars) * 100) : 0

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="DOST-SEI Central Office"
        title="National overview"
        description="Cross-region release pipeline, pending benefit proposals, and tuition disputes"
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('admin-audit-log')}>
              <Shield className="mr-1.5 size-4" aria-hidden="true" />
              Audit log
            </Button>
            <Button onClick={() => navigate('central-batches')}>
              Review batches
              <ArrowRight className="ml-1.5 size-4" aria-hidden="true" />
            </Button>
          </>
        }
      />

      <StaggerGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Scholars nationwide"
          value={totalScholars}
          hint={`${totalCleared} cleared (${clearedPct}%)`}
          icon={Users}
        />
        <StatCard
          label="Batches awaiting action"
          value={batchesWaiting.length}
          hint={`${formatPesos(totalWaitingPesos)} total · ${nonDraftBatches.filter((b: any) => b.status === 'sent').length} to approve · ${nonDraftBatches.filter((b: any) => b.status === 'approved').length} to release`}
          icon={Layers}
        />
        <StatCard
          label="Pending proposals"
          value={pendingProposals.length}
          hint="Submitted by Regional Offices"
          icon={FileCheck2}
        />
        <StatCard
          label="Disputed remittances"
          value={disputedRemittances.length}
          hint={`${data.remittances.length} total remittances tracked`}
          icon={AlertTriangle}
        />
      </StaggerGroup>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>Batches waiting on Central Office</CardTitle>
              <CardDescription>
                Approve sent batches or record LandBank release dates for approved batches
              </CardDescription>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate('central-batches')}
            >
              All batches
            </Button>
          </CardHeader>
          <CardContent>
            {batchesWaiting.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                All submitted batches have been handled.
              </p>
            ) : (
              <div className="card-flush overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Batch</TableHead>
                      <TableHead>Region</TableHead>
                      <TableHead className="text-right">Scholars</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {batchesWaiting.map((b: any) => {
                      const totals = computeBatchTotals(b)
                      return (
                        <TableRow key={b.id}>
                          <TableCell className="font-mono font-medium">{b.id}</TableCell>
                          <TableCell>{b.region}</TableCell>
                          <TableCell className="text-right tabular-nums">
                            {b.totalCount}
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {formatPesos(totals.totalAmount)}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={b.status} />
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              onClick={() => navigate('central-batch', { batchId: b.id })}
                            >
                              {b.status === 'sent' ? 'Review' : 'Record release'}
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

        <Card>
          <CardHeader>
            <CardTitle>Regional proposals</CardTitle>
            <CardDescription>
              {pendingProposals.length} waiting for Central Office decision
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {pendingProposals.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No pending proposals.
              </p>
            ) : (
              <div className="card-flush divide-y">
                {pendingProposals.slice(0, 4).map((p: any) => (
                  <div key={p.id} className="px-3.5 py-3">
                    <p className="text-sm font-semibold">{p.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {p.region} · {p.sentDate}
                    </p>
                  </div>
                ))}
              </div>
            )}
            <Button
              variant="outline"
              className="w-full justify-between"
              onClick={() => navigate('central-proposals')}
            >
              <span>Open proposals queue</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Active regions &amp; schools</CardTitle>
            <CardDescription>
              Regional Offices supervising partner schools across the country
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('admin-regions')}>
            Manage regions
            <ArrowRight className="ml-1.5 size-3.5" aria-hidden="true" />
          </Button>
        </CardHeader>
        <CardContent>
          <div className="card-flush overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Region</TableHead>
                  <TableHead>Supervising Office</TableHead>
                  <TableHead className="text-right">Schools</TableHead>
                  <TableHead className="text-right">Scholars</TableHead>
                  <TableHead className="text-right">Cleared</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {regionStats.map(
                  ({ region: r, regCode, schoolsCount, regScholars, regCleared }) => (
                    <TableRow key={r.code}>
                      <TableCell className="font-mono font-medium">{regCode}</TableCell>
                      <TableCell>
                        <p className="font-medium">{r.name}</p>
                        <p className="text-xs text-muted-foreground">{r.office}</p>
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {schoolsCount > 0 ? schoolsCount : '—'}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {regScholars}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {regCleared}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={r.inUse ? 'ok' : 'off'}
                          label={r.inUse ? 'Active' : 'Inactive'}
                        />
                      </TableCell>
                    </TableRow>
                  ),
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export function CentralBatches() {
  const { data, navigate } = useStore()
  const [regionFilter, setRegionFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  // Central Office never sees a Regional Office's draft. The region narrows the list; each
  // status tab counts what the region leaves.
  const inRegion = data.releaseBatches.filter(
    (b) => b.status !== 'draft' && (regionFilter === 'all' || b.region === regionFilter),
  )
  const visibleBatches = inRegion.filter(
    (b) => statusFilter === 'all' || b.status === statusFilter,
  )

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="DOST-SEI Central Office"
        title="Release batches"
        description="What the Regional Offices send for release"
      />

      {/* As the reel's Pipeline page: the status as tabs under the title, each with its
          count, then a chip for each region, then the list. */}
      <Tabs value={statusFilter} onValueChange={setStatusFilter} className="gap-5">
        <PageTabsList aria-label="Batch status">
          {BATCH_TABS.map((t) => (
            <PageTab
              key={t.value}
              value={t.value}
              count={
                inRegion.filter((b) => t.value === 'all' || b.status === t.value).length
              }
            >
              {t.label}
            </PageTab>
          ))}
        </PageTabsList>

        <FilterChips
          label="Region"
          value={regionFilter}
          onChange={setRegionFilter}
          options={[
            { value: 'all', label: 'All regions' },
            { value: 'DOST-VII', label: 'DOST-VII' },
            { value: 'DOST-VI', label: 'DOST-VI' },
            { value: 'DOST-X', label: 'DOST-X' },
          ]}
        />

        <TabsContent value={statusFilter}>
          <Card>
            <CardContent>
              {visibleBatches.length === 0 ? (
                <div className="py-14 text-center text-sm text-muted-foreground">
                  No batches here. Try the “All” tab, or another region.
                </div>
              ) : (
                <div className="card-flush overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Batch</TableHead>
                        <TableHead>Region</TableHead>
                        <TableHead>Benefits</TableHead>
                        <TableHead className="text-right">Scholars</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                        <TableHead>Sent</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visibleBatches.map((b) => {
                        const totals = computeBatchTotals(b)
                        const statusLabel =
                          b.status === 'approved'
                            ? `Approved ${b.approvedDate}`
                            : b.status === 'released'
                              ? `Released ${b.releasedDate}`
                              : undefined
                        const actionLabel =
                          b.status === 'sent'
                            ? 'Review'
                            : b.status === 'approved'
                              ? 'Record the release'
                              : 'View'
                        return (
                          <TableRow key={b.id}>
                            <TableCell className="font-mono font-medium">
                              {b.id}
                            </TableCell>
                            <TableCell>{b.region}</TableCell>
                            <TableCell className="text-muted-foreground">
                              {b.benefits.length > 1
                                ? `${b.benefits.length} benefits`
                                : b.benefits[0]}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {b.totalCount}
                            </TableCell>
                            <TableCell className="text-right font-semibold tabular-nums">
                              {formatPesos(totals.totalAmount)}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              {b.sentDate || '–'}
                            </TableCell>
                            <TableCell>
                              <StatusBadge status={b.status} label={statusLabel} />
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                size="sm"
                                variant={
                                  b.status === 'sent' || b.status === 'approved'
                                    ? 'default'
                                    : 'outline'
                                }
                                onClick={() =>
                                  navigate('central-batch', { batchId: b.id })
                                }
                              >
                                {actionLabel}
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

export function CentralBatch() {
  const {
    data,
    route,
    navigate,
    removeBatchScholarCentral,
    approveBatchCentral,
    returnBatchCentral,
    releaseBatchCentral,
  } = useStore()
  // Central Office only ever sees batches a Regional Office has sent. Opened without a
  // batch (from ⌘K, say), it shows the first one waiting, then the latest approved or
  // released one; never a Regional Office draft. That choice is made once, when the screen
  // opens: approving or releasing the batch then keeps the screen on it, instead of moving
  // to the next waiting batch, which may be another region's.
  const reachedCentral = (b) => ['sent', 'approved', 'released'].includes(b.status)
  // A batch Central Office returned has been here too: its link ("View" on Release batches)
  // opens it read-only, with the reason it went back. It is never opened by default.
  const viewable = (b) => reachedCentral(b) || b.status === 'returned'
  const [openedWithId] = useState(
    () =>
      (
        data.releaseBatches.find((b) => b.status === 'sent') ||
        data.releaseBatches.find(reachedCentral)
      )?.id,
  )
  const requestedId = route.params.batchId
  const requested = requestedId
    ? data.releaseBatches.find((b) => b.id === requestedId && viewable(b))
    : undefined
  const batch =
    requested ||
    data.releaseBatches.find((b) => b.id === openedWithId && viewable(b)) ||
    data.releaseBatches.find((b) => b.status === 'sent') ||
    data.releaseBatches.find(reachedCentral) ||
    data.releaseBatches[0]
  // A link to a batch Central Office can't see (a Regional Office draft, or no such batch)
  // goes to "Nothing to show", never to some other batch with its Approve button.
  useEffect(() => {
    if (requestedId && !requested) navigate('nothing-found')
  }, [requestedId, Boolean(requested)])

  const [removingId, setRemovingId] = useState<string | null>(null)
  // Starts empty each time: a reason typed for one scholar never carries over to another.
  const [removeReason, setRemoveReason] = useState('')
  const [removeErr, setRemoveErr] = useState('')
  const closeRemove = () => {
    setRemovingId(null)
    setRemoveReason('')
    setRemoveErr('')
  }
  const [returnReason, setReturnReason] = useState('')
  const [returningBatch, setReturningBatch] = useState(false)
  // "Funds released on" is a real date: no later than today (20 September 2026), since a
  // release is recorded after it happens, and no earlier than the day the batch was approved.
  const [releaseIso, setReleaseIso] = useState(DEMO_TODAY_ISO)
  const [releaseRef, setReleaseRef] = useState('')
  const [releaseRefTouched, setReleaseRefTouched] = useState(false)
  const [showAllScholars, setShowAllScholars] = useState(false)
  const [scholarQuery, setScholarQuery] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    setShowAllScholars(false)
    setScholarQuery('')
    setReleaseRef('')
    setReleaseRefTouched(false)
    setReturningBatch(false)
    setReturnReason('')
    setErr('')
  }, [batch?.id])

  if (!batch) return null

  const allScholars = expandBatchScholars(batch)
  const totals = computeBatchTotals(batch)
  const totalFormatted = formatPesos(totals.totalAmount)
  const queryNorm = scholarQuery.trim().toLowerCase()
  const filteredScholars = queryNorm
    ? allScholars.filter(
        (s) =>
          s.name.toLowerCase().includes(queryNorm) ||
          s.school.toLowerCase().includes(queryNorm) ||
          s.scholarNumber.toLowerCase().includes(queryNorm),
      )
    : allScholars
  const PREVIEW_LIMIT = 5
  const displayedScholars =
    showAllScholars || queryNorm
      ? filteredScholars
      : filteredScholars.slice(0, PREVIEW_LIMIT)
  const hiddenCount = Math.max(0, filteredScholars.length - displayedScholars.length)

  // Batch records keep short dates ("15 Sep"); every batch in the prototype is from 2026.
  const approvedIso = longToIso(`${batch.approvedDate || ''} 2026`)
  const releaseDate = isoToLong(releaseIso)
  const releaseError = !releaseIso
    ? 'Enter the date the funds were released.'
    : releaseIso > DEMO_TODAY_ISO
      ? `A release is recorded after it happens. Pick ${isoToLong(DEMO_TODAY_ISO)} or earlier.`
      : approvedIso && releaseIso < approvedIso
        ? `Pick ${isoToLong(approvedIso)} or later: the batch was approved then.`
        : ''
  const releaseRefError = !releaseRef.trim()
    ? 'Enter the LDDAP-ADA or advice reference number for this release.'
    : ''
  const canRecordRelease = !releaseError && !releaseRefError

  const badgeLabel =
    batch.status === 'sent'
      ? 'Sent to Central Office'
      : batch.status === 'released'
        ? `Released ${batch.releasedDate}`
        : undefined

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          {
            label: 'Release batches',
            onClick: () => navigate('central-batches'),
          },
          { label: batch.id },
        ]}
      />

      {/* One context line, the breadcrumb: the region and term lead the description
          instead of sitting in a second line over the title (unslop pass, 8 December 2026). */}
      <PageHeader
        title={`Batch ${batch.id}`}
        description={`${batch.region} · ${batch.term} · ${batch.totalCount} scholars · ${batch.startedMeta}`}
        badge={<StatusBadge status={batch.status} label={badgeLabel} />}
      />

      {/* Financial summary strip: Central Office always sees the peso total and
          per-benefit breakdown before approving or recording a release. */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Batch total</p>
              <p className="mt-1 font-display text-2xl font-semibold tracking-tight tabular-nums">
                {totalFormatted}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {totals.activeCount} {totals.activeCount === 1 ? 'scholar' : 'scholars'}
                {totals.removedCount > 0 ? ` · ${totals.removedCount} removed` : ''}
                {' · '}as {batch.region} recorded them
              </p>
            </div>
            {totals.perBenefit.length > 0 && (
              <div className="flex flex-wrap gap-x-6 gap-y-2 border-t pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
                {totals.perBenefit.map((item) => (
                  <div key={item.benefit}>
                    <p className="text-xs text-muted-foreground">{item.benefit}</p>
                    <p className="mt-0.5 font-display text-base font-semibold tabular-nums">
                      {formatPesos(item.amount)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Scholars and amounts</CardTitle>
              <span className="text-xs text-muted-foreground tabular-nums">
                {totals.activeCount} active · {totalFormatted}
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {allScholars.length > PREVIEW_LIMIT && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Input
                  type="search"
                  aria-label="Filter scholars in this batch"
                  placeholder="Filter by name, school, or scholar number"
                  className="max-w-sm"
                  value={scholarQuery}
                  onChange={(e) => setScholarQuery(e.target.value)}
                />
                {!queryNorm && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAllScholars((v) => !v)}
                  >
                    {showAllScholars
                      ? `Show first ${PREVIEW_LIMIT}`
                      : `Show all ${allScholars.length} scholars`}
                  </Button>
                )}
              </div>
            )}
            <div className="card-flush divide-y">
              {displayedScholars.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No scholar in this batch matches “{scholarQuery.trim()}”.
                </div>
              ) : (
                displayedScholars.map((s) => (
                  <div key={s.id} className="space-y-3 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{s.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {s.school} ·{' '}
                          {s.removed ? (
                            s.removeReason
                          ) : (
                            <span className="font-mono tabular-nums">
                              {s.scholarNumber}
                            </span>
                          )}
                        </p>
                      </div>
                      {s.removed ? (
                        <StatusBadge status="off" label="Removed" />
                      ) : (
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-semibold tabular-nums">
                            {s.amount}
                          </span>
                          {batch.status === 'sent' && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-muted-foreground hover:text-destructive"
                              onClick={() => {
                                closeRemove()
                                setRemovingId(s.id)
                              }}
                            >
                              Remove
                            </Button>
                          )}
                        </div>
                      )}
                    </div>

                    {removingId === s.id && batch.status === 'sent' && (
                      <div className="space-y-2 rounded-lg bg-muted/40 p-3">
                        <Label htmlFor={`remove-reason-${s.id}`}>
                          Why remove this scholar? (needed)
                        </Label>
                        <Input
                          id={`remove-reason-${s.id}`}
                          value={removeReason}
                          aria-invalid={Boolean(removeErr)}
                          aria-describedby={removeErr ? `remove-err-${s.id}` : undefined}
                          placeholder="The reason the Regional Office and the scholar will see"
                          onChange={(e) => {
                            setRemoveReason(e.target.value)
                            if (removeErr) setRemoveErr('')
                          }}
                        />
                        {removeErr && (
                          <p
                            id={`remove-err-${s.id}`}
                            className="text-xs font-medium text-destructive"
                          >
                            {removeErr}
                          </p>
                        )}
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={() => {
                              if (!removeReason.trim()) {
                                setRemoveErr(
                                  'Enter a reason. The scholar sees it on their status.',
                                )
                                return
                              }
                              removeBatchScholarCentral({
                                batchId: batch.id,
                                scholarId: s.id,
                                scholarRow: s,
                                reason: removeReason.trim(),
                              })
                              closeRemove()
                            }}
                          >
                            Remove from the batch
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={closeRemove}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
            {/* Footer shows how many rows are visible and lets Central Office expand
                the full list inline right where they read the count. */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="text-xs text-muted-foreground">
                Showing {displayedScholars.filter((s) => !s.removed).length} of{' '}
                {totals.activeCount} {totals.activeCount === 1 ? 'scholar' : 'scholars'}
                {totals.removedCount > 0 && ` · ${totals.removedCount} removed`}
                {' · '}total {totalFormatted}
              </p>
              {hiddenCount > 0 && !queryNorm && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAllScholars(true)}
                >
                  Show all {allScholars.length} scholars ({hiddenCount} more)
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <aside className="space-y-4">
          {batch.status === 'sent' && (
            <Card>
              <CardHeader>
                <CardTitle>Your decision</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <ConfirmAction
                  title={`Approve ${batch.id} (${totalFormatted})?`}
                  description={`${totalFormatted} for ${totals.activeCount} ${totals.activeCount === 1 ? 'scholar' : 'scholars'} (${batch.benefits.join(' and ')}), with the amounts ${batch.region} recorded. ${batch.region} and these scholars see "Approved by Central Office" today. Next, you record the release.`}
                  confirmLabel={`Approve ${totalFormatted}`}
                  onConfirm={() => {
                    setErr('')
                    approveBatchCentral(batch.id)
                  }}
                >
                  <Button type="button" className="w-full">
                    Approve the batch ({totalFormatted})
                  </Button>
                </ConfirmAction>
                <Separator />
                {/* Same send-back pattern as every screen: the reason opens only when you
                    choose to return, and the final button is the red one. */}
                {!returningBatch ? (
                  <Button
                    variant="destructive"
                    type="button"
                    className="w-full"
                    onClick={() => setReturningBatch(true)}
                  >
                    Return it to {batch.region}…
                  </Button>
                ) : (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="cb-return-reason">Why return it? (needed)</Label>
                      <Textarea
                        rows={3}
                        placeholder="e.g. The amounts for two scholars don't match…"
                        id="cb-return-reason"
                        value={returnReason}
                        aria-invalid={Boolean(err)}
                        aria-describedby={err ? 'cb-return-err' : undefined}
                        onChange={(e) => {
                          setReturnReason(e.target.value)
                          if (err) setErr('')
                        }}
                      />
                      {err && (
                        <p
                          id="cb-return-err"
                          role="alert"
                          className="text-xs font-medium text-destructive"
                        >
                          {err}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="destructive"
                        type="button"
                        className="flex-1"
                        onClick={() => {
                          if (!returnReason.trim()) {
                            setErr(
                              `Enter a reason. ${batch.region} reads it to fix the batch.`,
                            )
                            return
                          }
                          setErr('')
                          returnBatchCentral({
                            batchId: batch.id,
                            reason: returnReason.trim(),
                          })
                          setReturningBatch(false)
                        }}
                      >
                        Return it
                      </Button>
                      <Button
                        variant="outline"
                        type="button"
                        onClick={() => {
                          setErr('')
                          setReturningBatch(false)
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

          {batch.status === 'approved' && (
            <Card>
              <CardHeader>
                <CardTitle>Approved {batch.approvedDate || '20 Sep'}</CardTitle>
                <CardDescription>By {batch.approvedBy || 'Paolo Reyes'}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="cb-rel-date">Funds released on</Label>
                  <Input
                    type="date"
                    id="cb-rel-date"
                    className="w-auto"
                    min={approvedIso || undefined}
                    max={DEMO_TODAY_ISO}
                    value={releaseIso}
                    aria-invalid={releaseError ? true : undefined}
                    aria-describedby={releaseError ? 'cb-rel-date-error' : undefined}
                    onChange={(e) => setReleaseIso(e.target.value)}
                  />
                  {releaseError && (
                    <p
                      id="cb-rel-date-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {releaseError}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cb-rel-ref">LDDAP-ADA reference (needed)</Label>
                  <Input
                    id="cb-rel-ref"
                    className="font-mono"
                    placeholder="e.g. LDDAP-ADA 2026-09-0518"
                    value={releaseRef}
                    aria-invalid={releaseRefTouched && Boolean(releaseRefError)}
                    aria-describedby={
                      releaseRefTouched && releaseRefError
                        ? 'cb-rel-ref-error'
                        : undefined
                    }
                    onChange={(e) => setReleaseRef(e.target.value)}
                    onBlur={() => setReleaseRefTouched(true)}
                  />
                  {releaseRefTouched && releaseRefError && (
                    <p
                      id="cb-rel-ref-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {releaseRefError}
                    </p>
                  )}
                </div>
                {!canRecordRelease ? (
                  <Button
                    type="button"
                    className="w-full"
                    onClick={() => {
                      setReleaseRefTouched(true)
                      if (releaseError) {
                        document.getElementById('cb-rel-date')?.focus()
                      } else if (releaseRefError) {
                        document.getElementById('cb-rel-ref')?.focus()
                      }
                    }}
                  >
                    Record the release
                  </Button>
                ) : (
                  <ConfirmAction
                    title={`Record the release of ${batch.id} (${totalFormatted})?`}
                    description={`${totalFormatted} for ${totals.activeCount} ${totals.activeCount === 1 ? 'scholar' : 'scholars'} under ${releaseRef.trim()}. Each scholar sees "Released by Central Office · ${releaseDate}" on their status. Record it only once the funds are released.`}
                    confirmLabel="Record the release"
                    onConfirm={() =>
                      releaseBatchCentral({
                        batchId: batch.id,
                        releasedDate: releaseDate,
                        releaseRef: releaseRef.trim(),
                      })
                    }
                  >
                    <Button type="button" className="w-full">
                      Record the release
                    </Button>
                  </ConfirmAction>
                )}
                <p className="text-xs text-muted-foreground">
                  Record it once the funds are released.
                </p>
              </CardContent>
            </Card>
          )}

          {batch.status === 'released' && (
            <Alert variant="success">
              <CheckCircle2 className="size-4" />
              <AlertTitle>Released on {batch.releasedDate}</AlertTitle>
              <AlertDescription>
                {totalFormatted} for {totals.activeCount}{' '}
                {totals.activeCount === 1 ? 'scholar' : 'scholars'}
                {batch.releaseRef ? ` · Ref: ${batch.releaseRef}` : ''}. LandBank credits
                scholars' accounts after this; SEIskolar cannot see that step.
              </AlertDescription>
            </Alert>
          )}

          {batch.status === 'returned' && (
            <Alert variant="destructive">
              <AlertTriangle className="size-4" />
              <AlertTitle>Returned to {batch.region}</AlertTitle>
              <AlertDescription>“{batch.returnReason}”</AlertDescription>
            </Alert>
          )}
        </aside>
      </div>
    </div>
  )
}

const BENEFIT_CEILING_MIN = 500
const BENEFIT_CEILING_MAX = 200000

export function CentralBenefits() {
  const { data, saveBenefit, addBenefitRule, changeScholarBenefit } = useStore()
  const [tab, setTab] = useState('benefits')

  const [selectedBenefit, setSelectedBenefit] = useState(
    'Learning materials and connectivity',
  )
  const currentBenefit = data.benefits.find((b) => b.name === selectedBenefit)
  const [ceilingNum, setCeilingNum] = useState(() => {
    const initial = data.benefits.find(
      (b) => b.name === 'Learning materials and connectivity',
    )
    const parsed = parsePesos(initial?.ceiling)
    return parsed !== null ? String(parsed) : '10000'
  })
  const [frequency, setFrequency] = useState(
    currentBenefit?.frequency || 'Each academic year',
  )
  const [benReason, setBenReason] = useState('')
  const [confirmBenefitOpen, setConfirmBenefitOpen] = useState(false)

  const [awardYear, setAwardYear] = useState('2024')
  const [schType, setSchType] = useState('RA 7687')
  const [ruleBenefit, setRuleBenefit] = useState('Thesis allowance')
  const [condition, setCondition] = useState('In a year level or term')
  const [detail, setDetail] = useState('Final year')
  const [ruleReason, setRuleReason] = useState('')

  const [schAction, setSchAction] = useState('add')
  const [schBenefit, setSchBenefit] = useState('Transportation allowance')
  const [schReason, setSchReason] = useState('')
  const [err, setErr] = useState('')

  const affectedScholarsCount =
    data.schools.reduce((sum: number, s: any) => sum + (s.scholarsCount || 0), 0) ||
    data.scholars.length

  const parsedCeiling = (() => {
    const raw = ceilingNum.trim()
    if (!raw) return null
    const n = Number(raw)
    return Number.isFinite(n) ? n : null
  })()

  const ceilingError =
    parsedCeiling === null
      ? `Enter a peso ceiling between ${formatPesos(BENEFIT_CEILING_MIN)} and ${formatPesos(BENEFIT_CEILING_MAX)}.`
      : parsedCeiling < BENEFIT_CEILING_MIN || parsedCeiling > BENEFIT_CEILING_MAX
        ? `Ceiling must be between ${formatPesos(BENEFIT_CEILING_MIN)} and ${formatPesos(BENEFIT_CEILING_MAX)}.`
        : ''

  const nextCeilingFormatted =
    parsedCeiling !== null ? formatPesos(parsedCeiling) : ceilingNum
  const prevCeilingFormatted = currentBenefit?.ceiling || ''
  const prevFrequency = currentBenefit?.frequency || ''
  const ceilingChanged =
    parsedCeiling !== null && parsePesos(prevCeilingFormatted) !== parsedCeiling
  const frequencyChanged = prevFrequency !== frequency
  const hasBenefitChange = ceilingChanged || frequencyChanged

  const checkBenefitSave = () => {
    if (ceilingError) {
      setErr(ceilingError)
      document.getElementById('ben-ceil')?.focus()
      return false
    }
    if (!hasBenefitChange) {
      setErr('Change the ceiling or how often it is paid before saving.')
      document.getElementById('ben-ceil')?.focus()
      return false
    }
    if (!benReason.trim()) {
      setErr('Enter a reason; it is kept with the change.')
      document.getElementById('ben-reason')?.focus()
      return false
    }
    setErr('')
    return true
  }

  const handleConfirmBenefitSave = () => {
    saveBenefit({
      benefitName: selectedBenefit,
      ceiling: nextCeilingFormatted,
      frequency,
    })
    setBenReason('')
  }

  const handleSaveRule = () => {
    const yr = Number(awardYear.trim())
    if (!/^\d{4}$/.test(awardYear.trim()) || yr < 2000 || yr > 2035) {
      setErr('Enter a four-digit award year between 2000 and 2035.')
      document.getElementById('rule-ay')?.focus()
      return
    }
    if (!ruleReason.trim()) {
      setErr('Enter a reason; it is kept with the change.')
      document.getElementById('rule-reason')?.focus()
      return
    }
    setErr('')
    addBenefitRule({
      awardYear: awardYear.trim(),
      scholarshipType: schType,
      benefitName: ruleBenefit,
      detail,
    })
    setRuleReason('')
  }

  const handleSaveScholar = () => {
    if (!schReason.trim()) {
      setErr('Enter a reason; it is kept with the change.')
      document.getElementById('sch-ben-reason')?.focus()
      return
    }
    setErr('')
    changeScholarBenefit({
      mode: schAction,
      benefitName: schBenefit,
      reason: schReason.trim(),
    })
    setSchReason('')
  }

  const benefitReviewSummary = [
    ceilingChanged ? `${prevCeilingFormatted} → ${nextCeilingFormatted}` : null,
    frequencyChanged ? `${prevFrequency} → ${frequency}` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="DOST-SEI Central Office"
        title="Benefits"
        description="What scholars receive, and who receives it. Your changes take effect at once."
      />

      <Tabs
        value={tab}
        onValueChange={(v) => {
          setErr('')
          setTab(v)
        }}
        className="gap-6"
      >
        {/* The reel's page tabs, on a hairline under the title. */}
        <PageTabsList aria-label="What to change">
          <PageTab value="benefits">The benefits</PageTab>
          <PageTab value="rules">Rules</PageTab>
          <PageTab value="scholar">One scholar</PageTab>
        </PageTabsList>

        {err && (
          <Alert variant="destructive" role="alert">
            <AlertCircle className="size-4" />
            <AlertDescription>{err}</AlertDescription>
          </Alert>
        )}

        <TabsContent value="benefits">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>{data.benefits.length} benefits</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="card-flush overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Benefit</TableHead>
                        <TableHead className="text-right">Ceiling</TableHead>
                        <TableHead>How often</TableHead>
                        <TableHead>Basis</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.benefits.map((b) => (
                        <TableRow key={b.id}>
                          <TableCell className="font-medium">{b.name}</TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {b.ceiling}
                          </TableCell>
                          <TableCell>{b.frequency}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {b.basis}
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
                <CardTitle>Change a benefit</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="ben-sel">Benefit</Label>
                  <Select
                    value={selectedBenefit}
                    onValueChange={(val) => {
                      setSelectedBenefit(val)
                      setErr('')
                      const found = data.benefits.find((b) => b.name === val)
                      if (found) {
                        const n = parsePesos(found.ceiling)
                        setCeilingNum(n !== null ? String(n) : '')
                        setFrequency(found.frequency)
                      }
                    }}
                  >
                    <SelectTrigger id="ben-sel" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {data.benefits.map((b) => (
                        <SelectItem key={b.id} value={b.name}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ben-ceil">Ceiling (pesos)</Label>
                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground"
                    >
                      ₱
                    </span>
                    <Input
                      id="ben-ceil"
                      type="number"
                      min={BENEFIT_CEILING_MIN}
                      max={BENEFIT_CEILING_MAX}
                      step={100}
                      inputMode="decimal"
                      className="pl-7 tabular-nums"
                      value={ceilingNum}
                      aria-invalid={Boolean(ceilingError)}
                      aria-describedby="ben-ceil-hint"
                      onChange={(e) => {
                        setCeilingNum(e.target.value)
                        if (err) setErr('')
                      }}
                    />
                  </div>
                  <p id="ben-ceil-hint" className="text-xs text-muted-foreground">
                    Allowed range: {formatPesos(BENEFIT_CEILING_MIN)} to{' '}
                    {formatPesos(BENEFIT_CEILING_MAX)}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ben-freq">How often</Label>
                  <Select
                    value={frequency}
                    onValueChange={(v) => {
                      setFrequency(v)
                      if (err) setErr('')
                    }}
                  >
                    <SelectTrigger id="ben-freq" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Monthly">Monthly</SelectItem>
                      <SelectItem value="Each term">Each term</SelectItem>
                      <SelectItem value="Each academic year">
                        Each academic year
                      </SelectItem>
                      <SelectItem value="Once">Once</SelectItem>
                      <SelectItem value="On an event: the thesis">
                        On an event: the thesis
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ben-reason">Reason</Label>
                  <Textarea
                    rows={3}
                    placeholder="Needed. It is kept with the change."
                    id="ben-reason"
                    value={benReason}
                    onChange={(e) => {
                      setBenReason(e.target.value)
                      if (err) setErr('')
                    }}
                  />
                </div>
                <ConfirmAction
                  open={confirmBenefitOpen}
                  onOpenChange={(next) =>
                    setConfirmBenefitOpen(next ? checkBenefitSave() : false)
                  }
                  title={`Save changes to ${selectedBenefit}?`}
                  description={`${benefitReviewSummary} · affects ${affectedScholarsCount} scholars nationwide. Reason: “${benReason.trim()}”. This takes effect immediately.`}
                  confirmLabel="Save the change"
                  onConfirm={handleConfirmBenefitSave}
                >
                  <Button type="button" className="w-full">
                    Review &amp; save change
                  </Button>
                </ConfirmAction>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="rules">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Rules</CardTitle>
              </CardHeader>
              <CardContent className="divide-y border-t p-0">
                {data.benefitRules.map((r) => (
                  <div className="space-y-1 px-4 py-4" key={r.id}>
                    <p className="text-sm font-medium">{r.title}</p>
                    <p className="text-xs text-muted-foreground">{r.summary}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Add a rule</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="rule-ay">Award year</Label>
                    <Input
                      id="rule-ay"
                      className="font-mono"
                      value={awardYear}
                      onChange={(e) => setAwardYear(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="rule-type">Scholarship type</Label>
                    <Select value={schType} onValueChange={setSchType}>
                      <SelectTrigger id="rule-type" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="RA 7687">RA 7687</SelectItem>
                        <SelectItem value="Merit">Merit</SelectItem>
                        <SelectItem value="RA 10612">RA 10612</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rule-ben">Benefit</Label>
                  <Select value={ruleBenefit} onValueChange={setRuleBenefit}>
                    <SelectTrigger id="rule-ben" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {data.benefits.map((b) => (
                        <SelectItem key={b.id} value={b.name}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Only when (optional)</Label>
                  <RadioGroup value={condition} onValueChange={setCondition}>
                    {[
                      'In a year level or term',
                      'Studying outside the home province or region',
                      'The programme requires it',
                    ].map((opt) => (
                      <label
                        className="flex cursor-pointer items-center gap-2 text-sm touch:min-h-11"
                        key={opt}
                      >
                        <RadioGroupItem value={opt} />
                        {opt}
                      </label>
                    ))}
                  </RadioGroup>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rule-det">Which year level or term</Label>
                  <Input
                    id="rule-det"
                    value={detail}
                    onChange={(e) => setDetail(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rule-reason">Reason</Label>
                  <Textarea
                    rows={3}
                    placeholder="Needed. It is kept with the change."
                    id="rule-reason"
                    value={ruleReason}
                    onChange={(e) => setRuleReason(e.target.value)}
                  />
                </div>
                <Button type="button" className="w-full" onClick={handleSaveRule}>
                  Save the rule
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="scholar">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>{data.scholarBenefits.scholarName}</CardTitle>
                <CardDescription className="font-mono text-xs">
                  {data.scholarBenefits.meta}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <h3 className="text-sm font-medium">From the rule</h3>
                  <div className="card-flush divide-y">
                    {data.scholarBenefits.fromRule.map((n) => (
                      <div className="px-4 py-2.5 text-sm" key={n}>
                        {n}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-medium">Added for this scholar</h3>
                  <div className="card-flush divide-y">
                    {data.scholarBenefits.overrides.map((ov) => (
                      <div className="space-y-0.5 px-4 py-3" key={ov.id}>
                        <p className="text-sm font-medium">{ov.name}</p>
                        <p className="text-xs text-muted-foreground">{ov.note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Change this scholar's benefits</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Change</Label>
                  <RadioGroup value={schAction} onValueChange={setSchAction}>
                    <label className="flex cursor-pointer items-center gap-2 text-sm touch:min-h-11">
                      <RadioGroupItem value="add" />
                      Add a benefit
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-sm touch:min-h-11">
                      <RadioGroupItem value="remove" />
                      Remove a benefit
                    </label>
                  </RadioGroup>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sch-ben-pick">Benefit</Label>
                  <Select value={schBenefit} onValueChange={setSchBenefit}>
                    <SelectTrigger id="sch-ben-pick" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {data.benefits.map((b) => (
                        <SelectItem key={b.id} value={b.name}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sch-ben-reason">Reason</Label>
                  <Textarea
                    rows={3}
                    placeholder="Needed. It is kept with the change."
                    id="sch-ben-reason"
                    value={schReason}
                    onChange={(e) => setSchReason(e.target.value)}
                  />
                </div>
                <Button type="button" className="w-full" onClick={handleSaveScholar}>
                  Save the change
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export function CentralProposals() {
  const { data, approveProposal, rejectProposal } = useStore()
  const [selectedId, setSelectedId] = useState(
    data.proposals.find((p) => p.status === 'pending')?.id || data.proposals[0]?.id,
  )
  const proposal = data.proposals.find((p) => p.id === selectedId) || data.proposals[0]
  const [rejectReason, setRejectReason] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const [err, setErr] = useState('')

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="DOST-SEI Central Office"
        title="Proposals"
        description="Changes the Regional Offices ask for. None takes effect until you approve it."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {proposal && (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <CardTitle>{proposal.title}</CardTitle>
                    <CardDescription>
                      Proposed by {proposal.proposedBy}, on {proposal.sentDate}
                    </CardDescription>
                  </div>
                  <StatusBadge status={proposal.status} />
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="card-flush divide-y text-sm">
                  <div className="flex items-center justify-between gap-4 px-4 py-3">
                    <span className="text-muted-foreground">Target</span>
                    <span className="text-right font-medium">{proposal.target}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 px-4 py-3">
                    <span className="text-muted-foreground">Change</span>
                    <span className="text-right font-medium">{proposal.change}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 px-4 py-3">
                    <span className="text-muted-foreground">Reason</span>
                    <span className="text-right">“{proposal.reason}”</span>
                  </div>
                </div>

                {proposal.status === 'pending' && (
                  <div className="space-y-4">
                    <ConfirmAction
                      title="Approve this proposal?"
                      description={`${proposal.change}, for ${proposal.target}. It takes effect now, and the Regional Office sees it approved.`}
                      confirmLabel="Approve"
                      onConfirm={() => {
                        setErr('')
                        approveProposal(proposal.id)
                      }}
                    >
                      <Button type="button">Approve</Button>
                    </ConfirmAction>
                    <Separator />
                    {/* Same send-back pattern as every screen: the reason opens only when
                        you choose to reject, and the final button is the red one. */}
                    {!rejecting ? (
                      <Button
                        variant="destructive"
                        type="button"
                        onClick={() => setRejecting(true)}
                      >
                        Reject…
                      </Button>
                    ) : (
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <Label htmlFor="prop-rej-reason">Why reject it? (needed)</Label>
                          <Textarea
                            rows={3}
                            placeholder="The Regional Office sees this."
                            id="prop-rej-reason"
                            value={rejectReason}
                            aria-invalid={Boolean(err)}
                            aria-describedby={err ? 'prop-rej-err' : undefined}
                            onChange={(e) => {
                              setRejectReason(e.target.value)
                              if (err) setErr('')
                            }}
                          />
                          {err && (
                            <p
                              id="prop-rej-err"
                              role="alert"
                              className="text-xs font-medium text-destructive"
                            >
                              {err}
                            </p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="destructive"
                            type="button"
                            onClick={() => {
                              if (!rejectReason.trim()) {
                                setErr('Enter a reason. The Regional Office reads it.')
                                return
                              }
                              setErr('')
                              rejectProposal({
                                proposalId: proposal.id,
                                reason: rejectReason.trim(),
                              })
                              setRejectReason('')
                              setRejecting(false)
                            }}
                          >
                            Reject it
                          </Button>
                          <Button
                            variant="outline"
                            type="button"
                            onClick={() => {
                              setErr('')
                              setRejecting(false)
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {proposal.status === 'rejected' && (
                  <Alert variant="destructive">
                    <AlertTitle>Rejected {proposal.decisionDate}</AlertTitle>
                    <AlertDescription>“{proposal.decisionReason}”</AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <aside>
          <Card>
            <CardHeader>
              <CardTitle>Proposals</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 p-3 pt-0">
              {data.proposals.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-current={proposal?.id === p.id ? 'true' : undefined}
                  onClick={() => {
                    setErr('')
                    setSelectedId(p.id)
                  }}
                  className={`flex w-full items-start justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition-colors ${
                    proposal?.id === p.id
                      ? 'bg-accent text-accent-foreground'
                      : 'hover:bg-muted/50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{p.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {p.region} · {p.sentDate}
                    </p>
                  </div>
                  <StatusBadge status={p.status} />
                </button>
              ))}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}

function validateSchoolThreshold(
  raw: string,
  school: {
    short: string
    gradingLowest: string
    gradingHighest: string
    higherIsBetter: boolean
    passingGrade: string
  },
): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return `Enter a numeric grade for ${school.short} (up to 2 decimal places).`
  }
  const value = Number(trimmed)
  const low = Number(school.gradingLowest)
  const high = Number(school.gradingHighest)
  const minVal = Math.min(low, high)
  const maxVal = Math.max(low, high)
  if (Number.isFinite(minVal) && Number.isFinite(maxVal)) {
    if (value < minVal || value > maxVal) {
      return `Must be between ${school.gradingLowest} and ${school.gradingHighest} on ${school.short}'s grading scale.`
    }
  }
  const passing = Number(school.passingGrade)
  if (Number.isFinite(passing)) {
    if (school.higherIsBetter && value < passing) {
      return `Higher is better at ${school.short}: threshold must be at least passing (${school.passingGrade}).`
    }
    if (!school.higherIsBetter && value > passing) {
      return `Lower is better at ${school.short}: threshold must be ${school.passingGrade} or lower.`
    }
  }
  return ''
}

export function CentralThresholds() {
  const { data, saveThresholds } = useStore()
  const [regionFilter, setRegionFilter] = useState('DOST-VII')
  const [drafts, setDrafts] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {}
    data.schools.forEach((s) => {
      map[s.id] = s.threshold || ''
    })
    return map
  })
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false)
  const [saveErr, setSaveErr] = useState('')

  const schools = data.schools.filter((s) => s.region === regionFilter)
  const otherRegionSchools = data.schools.filter((s) => s.region !== regionFilter)

  const changedInRegion = schools.filter(
    (s) => (drafts[s.id] ?? '').trim() !== (s.threshold || '').trim(),
  )
  const changedOtherRegions = otherRegionSchools.filter(
    (s) => (drafts[s.id] ?? '').trim() !== (s.threshold || '').trim(),
  )

  const errorsBySchool: Record<string, string> = {}
  for (const s of schools) {
    errorsBySchool[s.id] = validateSchoolThreshold(drafts[s.id] ?? '', s)
  }

  const checkRegionSave = () => {
    const firstBad = schools.find((s) => Boolean(errorsBySchool[s.id]))
    if (firstBad) {
      setTouched((prev) => ({
        ...prev,
        ...Object.fromEntries(schools.map((s) => [s.id, true])),
      }))
      setSaveErr(errorsBySchool[firstBad.id])
      document.getElementById(`threshold-${firstBad.id}`)?.focus()
      return false
    }
    if (changedInRegion.length === 0) {
      setSaveErr(`No changes to save for ${regionFilter}.`)
      return false
    }
    setSaveErr('')
    return true
  }

  const discardRegionChanges = () => {
    setDrafts((prev) => {
      const next = { ...prev }
      for (const s of schools) {
        next[s.id] = s.threshold || ''
      }
      return next
    })
    setTouched((prev) => {
      const next = { ...prev }
      for (const s of schools) delete next[s.id]
      return next
    })
    setSaveErr('')
  }

  const changeSummaryText = changedInRegion
    .map(
      (s) =>
        `${s.short}: ${s.threshold || 'Not set'} → ${(drafts[s.id] ?? '').trim() || 'Not set'}`,
    )
    .join('; ')

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="DOST-SEI Central Office"
        title="Thresholds"
        description="The Agreement §VII.A threshold for each school, in that school's own grading scale"
      />

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{regionFilter}'s schools</CardTitle>
            <Select
              value={regionFilter}
              onValueChange={(next) => {
                setRegionFilter(next)
                setSaveErr('')
              }}
            >
              <SelectTrigger className="w-40" aria-label="Show schools in region">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DOST-VII">DOST-VII</SelectItem>
                <SelectItem value="DOST-VI">DOST-VI</SelectItem>
                <SelectItem value="DOST-X">DOST-X</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {schools.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No schools loaded for this region yet.
            </p>
          ) : (
            <>
              {(changedInRegion.length > 0 || changedOtherRegions.length > 0) && (
                <div
                  role="status"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm"
                >
                  <div className="space-y-0.5">
                    <p className="font-medium">
                      {changedInRegion.length > 0
                        ? `${changedInRegion.length} unsaved ${changedInRegion.length === 1 ? 'change' : 'changes'} in ${regionFilter}`
                        : `No unsaved changes in ${regionFilter}`}
                    </p>
                    {changedOtherRegions.length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        {changedOtherRegions.length} unsaved{' '}
                        {changedOtherRegions.length === 1 ? 'change' : 'changes'} in
                        another region (saving here only updates {regionFilter}).
                      </p>
                    )}
                  </div>
                  {changedInRegion.length > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={discardRegionChanges}
                    >
                      Discard {regionFilter} changes
                    </Button>
                  )}
                </div>
              )}

              <div className="card-flush overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>School</TableHead>
                      <TableHead>Grading scale</TableHead>
                      <TableHead>Passing</TableHead>
                      <TableHead>§VII.A threshold</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {schools.map((s) => {
                      const errMsg = touched[s.id] ? errorsBySchool[s.id] : ''
                      const isChanged =
                        (drafts[s.id] ?? '').trim() !== (s.threshold || '').trim()
                      return (
                        <TableRow key={s.id}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2.5">
                              <span className="size-7 shrink-0">
                                <Mark
                                  kind="school"
                                  schoolId={s.id}
                                  schoolName={s.short}
                                  logoUrl={s.logoUrl}
                                  primary={s.primaryColor}
                                  accent={s.accentColor}
                                />
                              </span>
                              <span>
                                {s.short}
                                {isChanged && (
                                  <span className="ml-2 text-xs font-medium text-amber-800 dark:text-amber-300">
                                    edited
                                  </span>
                                )}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {s.gradingLowest} to {s.gradingHighest},{' '}
                            {s.higherIsBetter ? 'higher is better' : 'lower is better'}
                          </TableCell>
                          <TableCell className="font-mono tabular-nums">
                            {s.passingGrade}
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <Input
                                id={`threshold-${s.id}`}
                                inputMode="decimal"
                                placeholder="Not set"
                                aria-label={`${s.short} threshold`}
                                aria-invalid={Boolean(errMsg)}
                                aria-describedby={
                                  errMsg ? `threshold-err-${s.id}` : undefined
                                }
                                className="h-8 w-28 font-mono tabular-nums"
                                value={drafts[s.id] ?? ''}
                                onChange={(e) => {
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [s.id]: e.target.value,
                                  }))
                                  if (saveErr) setSaveErr('')
                                }}
                                onBlur={() =>
                                  setTouched((prev) => ({ ...prev, [s.id]: true }))
                                }
                              />
                              {errMsg && (
                                <p
                                  id={`threshold-err-${s.id}`}
                                  role="alert"
                                  className="max-w-xs text-xs text-destructive"
                                >
                                  {errMsg}
                                </p>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>

              {saveErr && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {saveErr}
                </p>
              )}

              <ConfirmAction
                open={confirmSaveOpen}
                onOpenChange={(next) =>
                  setConfirmSaveOpen(next ? checkRegionSave() : false)
                }
                title={`Save ${changedInRegion.length} ${changedInRegion.length === 1 ? 'threshold' : 'thresholds'} for ${regionFilter}?`}
                description={`${changeSummaryText}. Only ${regionFilter} schools are updated; scholars see immediately whether their term average meets the threshold.`}
                confirmLabel={`Save ${regionFilter} thresholds`}
                onConfirm={() => {
                  const regionOnly: Record<string, string> = {}
                  for (const s of changedInRegion) {
                    regionOnly[s.id] = (drafts[s.id] ?? '').trim()
                  }
                  saveThresholds(regionOnly)
                }}
              >
                <Button type="button" disabled={changedInRegion.length === 0}>
                  Review &amp; save {regionFilter} thresholds
                </Button>
              </ConfirmAction>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
