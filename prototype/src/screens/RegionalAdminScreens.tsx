import React, { useState } from 'react'
import { AlertCircle, AlertTriangle, Plus, Search, Upload } from 'lucide-react'
import { useStore } from '../context/StoreContext.jsx'
import { ConfirmAction } from '../components/ConfirmAction.tsx'
import { Mark } from '../components/Icons.jsx'
import { PageHeader, StatusBadge } from '../components/ui-helpers.tsx'
import { computeBatchTotals, formatPesos, parsePesos } from '../lib/money.ts'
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

export function RegionalReleaseBatch() {
  const {
    data,
    startNewBatch,
    updateBatch,
    sendBatchToCentral,
    takeOffBatchScholar,
    addScholarToBatch,
    showToast,
  } = useStore()
  const regionalBatches = data.releaseBatches.filter((b) => b.region === 'DOST-VII')
  const [selectedId, setSelectedId] = useState(regionalBatches[0]?.id || 'VII-2026-014')
  const batch = regionalBatches.find((b) => b.id === selectedId) || regionalBatches[0]

  const [searchText, setSearchText] = useState('')
  const [takingOffId, setTakingOffId] = useState<string | null>(null)
  // Starts empty each time, so a reason never carries over from another scholar.
  const [takeOffReason, setTakeOffReason] = useState('')
  // Amount fields the person has left (or tried to send), so an error shows only after
  // they finish typing, not while they clear a field to retype it.
  const [checkedAmounts, setCheckedAmounts] = useState<Record<string, boolean>>({})
  const [sendError, setSendError] = useState('')
  // The "Send to Central Office?" confirmation. It opens only once the checks in
  // checkSend pass, so it never asks about a batch that can't be sent.
  const [confirmSendOpen, setConfirmSendOpen] = useState(false)

  // Opening another batch closes any open Take off panel and clears the search and
  // messages, so nothing typed for one batch shows up on another.
  const openBatch = (id: string) => {
    setSelectedId(id)
    setSearchText('')
    setTakingOffId(null)
    setTakeOffReason('')
    setCheckedAmounts({})
    setSendError('')
    setConfirmSendOpen(false)
  }

  const benefitOptions = [
    'Monthly living allowance',
    'Learning materials and connectivity',
    'Tuition and other school fees',
  ]

  const toggleBenefit = (name: string) => {
    if (!batch || (batch.status !== 'draft' && batch.status !== 'returned')) return
    const has = batch.benefits.includes(name)
    updateBatch(batch.id, {
      benefits: has
        ? batch.benefits.filter((x) => x !== name)
        : [...batch.benefits, name],
    })
  }

  const updateAmount = (scholarId: string, val: string) => {
    updateBatch(batch.id, {
      scholars: batch.scholars.map((s) =>
        s.id === scholarId ? { ...s, amount: val } : s,
      ),
    })
  }

  const query = searchText.trim().toLowerCase()
  const searchMatches = query
    ? data.scholars.filter(
        (s) => s.name.toLowerCase().includes(query) || s.scholarNumber.includes(query),
      )
    : []
  const inThisBatch = (id: string) => batch?.scholars.some((b) => b.id === id)
  // A scholar already in another batch for this term that pays one of the same benefits
  // can't be added: they would be paid twice. A batch for other benefits doesn't count
  // (Jomar is in VII-2026-013 for learning materials and VII-2026-014 for the allowance).
  const otherBatchFor = (id: string) =>
    regionalBatches.find(
      (b) =>
        b.id !== batch?.id &&
        b.term === batch?.term &&
        b.benefits.some((x) => batch?.benefits.includes(x)) &&
        b.scholars.some((x) => x.id === id && !x.removed),
    )
  const clearedCandidates = searchMatches.filter((s) => s.cleared && !inThisBatch(s.id))
  const addable = clearedCandidates.filter((s) => !otherBatchFor(s.id))
  const inOtherBatch = clearedCandidates.filter((s) => otherBatchFor(s.id))
  const notClearedMatches = searchMatches.filter((s) => !s.cleared && !inThisBatch(s.id))
  const alreadyHere = searchMatches.filter((s) => inThisBatch(s.id))

  const isEditable = batch?.status === 'draft' || batch?.status === 'returned'

  const amountInvalid = (s: { amount: string; removed?: boolean }) =>
    !s.removed && parsePesos(s.amount) === null

  // Send checks the batch first, in the order the page reads: at least one benefit, at
  // least one scholar, every amount a peso amount, and nobody already in another batch for
  // this term and benefit. That last one is checked again here because a benefit can be
  // chosen after a scholar was added. It returns true when the batch can be sent; the
  // confirmation opens only then.
  const checkSend = () => {
    if (!batch) return false
    if (batch.benefits.length === 0) {
      setSendError('Choose at least one benefit for this batch before sending it.')
      return false
    }
    if (batch.totalCount <= 0) {
      setSendError('Add at least one cleared scholar before sending this batch.')
      document.getElementById('batch-scholar-search')?.focus()
      return false
    }
    const bad = batch.scholars.filter(amountInvalid)
    if (bad.length > 0) {
      setCheckedAmounts(Object.fromEntries(batch.scholars.map((x) => [x.id, true])))
      setSendError(
        bad.length === 1
          ? `Fix ${bad[0].name}'s amount before sending.`
          : `Fix ${bad.length} amounts before sending.`,
      )
      document.getElementById(`amount-${bad[0].id}`)?.focus()
      return false
    }
    const doubled = batch.scholars.filter((s) => !s.removed && otherBatchFor(s.id))
    if (doubled.length > 0) {
      setSendError(
        doubled.length === 1
          ? `${doubled[0].name} is already in ${otherBatchFor(doubled[0].id)?.id} for this term and benefit. Take them off this batch, or change its benefits, before sending.`
          : `${doubled.length} scholars are already in another batch for this term and benefit. Take them off this batch, or change its benefits, before sending.`,
      )
      return false
    }
    setSendError('')
    return true
  }

  const isResend = batch?.status === 'returned'
  const sendLabel = isResend ? 'Send it again' : 'Send to Central Office'
  const batchTotals = batch ? computeBatchTotals(batch) : null
  const totalFormatted = batchTotals ? formatPesos(batchTotals.totalAmount) : '₱0'
  const scholarCount = batch
    ? `${batch.totalCount} ${batch.totalCount === 1 ? 'scholar' : 'scholars'}`
    : ''

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="DOST-VII"
        title="Release batches"
        description="Lists of cleared scholars, sent to Central Office for release"
        actions={
          <Button
            variant="outline"
            onClick={() => {
              const id = startNewBatch()
              openBatch(id)
            }}
          >
            <Plus className="mr-1.5 size-4" />
            Start a batch
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {batch && (
            <>
              {batch.status === 'returned' && (
                <Alert variant="destructive">
                  <AlertTriangle className="size-4" />
                  <AlertTitle>Returned by Central Office</AlertTitle>
                  <AlertDescription>
                    “{batch.returnReason}” Correct the batch, then send it again.
                  </AlertDescription>
                </Alert>
              )}

              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <CardTitle className="font-mono">Batch {batch.id}</CardTitle>
                      <CardDescription>
                        {batch.term} · {batch.startedMeta}
                      </CardDescription>
                    </div>
                    <StatusBadge
                      status={batch.status}
                      label={
                        batch.status === 'released'
                          ? `Released ${batch.releasedDate}`
                          : undefined
                      }
                    />
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Label>Benefits in this batch</Label>
                  <div className="flex flex-wrap gap-2">
                    {benefitOptions.map((opt) => {
                      const pressed = batch.benefits.includes(opt)
                      return (
                        <Button
                          key={opt}
                          type="button"
                          size="sm"
                          variant={pressed ? 'default' : 'outline'}
                          aria-pressed={pressed}
                          disabled={!isEditable}
                          onClick={() => {
                            toggleBenefit(opt)
                            setSendError('')
                          }}
                        >
                          {opt}
                        </Button>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle>Scholars and amounts</CardTitle>
                    <span className="text-xs text-muted-foreground">
                      <span className="font-mono tabular-nums">{batch.totalCount}</span>{' '}
                      {batch.totalCount === 1 ? 'scholar' : 'scholars'}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {isEditable && (
                    <div className="space-y-2">
                      <Label htmlFor="batch-scholar-search">Add a cleared scholar</Label>
                      <div className="relative">
                        <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
                        <Input
                          id="batch-scholar-search"
                          className="pl-8"
                          placeholder="Name or scholar number"
                          value={searchText}
                          onChange={(e) => setSearchText(e.target.value)}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Only scholars with every mandatory document verified for the term
                        can be added.
                      </p>
                      {query && (
                        // Scholars who can be added are buttons. Everyone else the search
                        // finds is explained, one line per reason rather than one per
                        // scholar, so a short search ("a") doesn't print a wall of lines.
                        <div className="space-y-2 pt-1" aria-live="polite">
                          {addable.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {addable.map((cand) => (
                                <Button
                                  key={cand.id}
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    addScholarToBatch({
                                      batchId: batch.id,
                                      scholar: cand,
                                    })
                                    setSearchText('')
                                  }}
                                >
                                  + Add {cand.name} ({cand.school})
                                </Button>
                              ))}
                            </div>
                          )}
                          {inOtherBatch.length === 1 && (
                            <p className="text-xs text-muted-foreground">
                              {inOtherBatch[0].name} ({inOtherBatch[0].school}) is already
                              in{' '}
                              <span className="font-mono">
                                {otherBatchFor(inOtherBatch[0].id)?.id}
                              </span>{' '}
                              for this term and benefit, so can't be added here.
                            </p>
                          )}
                          {inOtherBatch.length > 1 && (
                            <p className="text-xs text-muted-foreground">
                              Already in another batch for this term and benefit, so they
                              can't be added here:{' '}
                              {inOtherBatch
                                .map((s) => `${s.name} (${otherBatchFor(s.id)?.id})`)
                                .join(', ')}
                              .
                            </p>
                          )}
                          {notClearedMatches.length === 1 && (
                            <p className="text-xs text-muted-foreground">
                              {notClearedMatches[0].name} ({notClearedMatches[0].school})
                              isn't cleared yet: not every mandatory document is verified
                              for the term.
                            </p>
                          )}
                          {notClearedMatches.length > 1 && (
                            <p className="text-xs text-muted-foreground">
                              Not cleared yet, so they can't be added (not every mandatory
                              document is verified for the term):{' '}
                              {notClearedMatches
                                .map((s) => `${s.name} (${s.school})`)
                                .join(', ')}
                              .
                            </p>
                          )}
                          {alreadyHere.length > 0 && (
                            <p className="text-xs text-muted-foreground">
                              {alreadyHere.length === 1
                                ? `${alreadyHere[0].name} is already in this batch.`
                                : `Already in this batch: ${alreadyHere.map((s) => s.name).join(', ')}.`}
                            </p>
                          )}
                          {searchMatches.length === 0 && (
                            <p className="text-xs text-muted-foreground">
                              No scholar matches “{searchText.trim()}”. Check the
                              spelling, or search by scholar number.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {batch.totalCount <= 0 && batch.scholars.length === 0 ? (
                    // A batch just started has nobody in it yet (startNewBatch). Say what
                    // goes here and how to add it, rather than showing an empty list.
                    <div className="card-flush px-4 pt-6 pb-2 text-center">
                      <p className="text-sm font-medium">No scholars in this batch yet</p>
                      <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
                        Search above for cleared scholars and add them one at a time, then
                        check each one’s amount. You can send the batch once it has at
                        least one scholar.
                      </p>
                    </div>
                  ) : (
                    <div className="card-flush divide-y">
                      {batch.scholars.map((s) => (
                        <div key={s.id} className="space-y-3 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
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
                              {isEditable && !s.removed && otherBatchFor(s.id) && (
                                <p className="text-xs text-destructive">
                                  Also in{' '}
                                  <span className="font-mono">
                                    {otherBatchFor(s.id)?.id}
                                  </span>{' '}
                                  for this term and benefit. Take them off before sending.
                                </p>
                              )}
                            </div>
                            {s.removed ? (
                              // Central Office removed this scholar (with a reason) before
                              // returning the batch: shown, but no longer paid in it.
                              <StatusBadge
                                status="off"
                                label="Removed by Central Office"
                              />
                            ) : (
                              <div className="flex items-center gap-2.5">
                                <Input
                                  id={`amount-${s.id}`}
                                  value={s.amount}
                                  disabled={!isEditable}
                                  inputMode="decimal"
                                  aria-label={`${s.name} amount`}
                                  aria-invalid={
                                    checkedAmounts[s.id] && amountInvalid(s)
                                      ? true
                                      : undefined
                                  }
                                  aria-describedby={
                                    checkedAmounts[s.id] && amountInvalid(s)
                                      ? `amount-error-${s.id}`
                                      : undefined
                                  }
                                  className="h-8 w-28 text-right text-sm font-medium tabular-nums"
                                  onChange={(e) => {
                                    updateAmount(s.id, e.target.value)
                                    setSendError('')
                                  }}
                                  onBlur={() => {
                                    const amount = parsePesos(s.amount)
                                    if (
                                      amount !== null &&
                                      formatPesos(amount) !== s.amount
                                    ) {
                                      updateAmount(s.id, formatPesos(amount))
                                    }
                                    setCheckedAmounts((prev) => ({
                                      ...prev,
                                      [s.id]: true,
                                    }))
                                  }}
                                />
                                {isEditable && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="text-muted-foreground hover:text-destructive"
                                    onClick={() => {
                                      setTakeOffReason('')
                                      setTakingOffId(s.id)
                                    }}
                                  >
                                    Take off
                                  </Button>
                                )}
                              </div>
                            )}
                          </div>

                          {isEditable && checkedAmounts[s.id] && amountInvalid(s) && (
                            <p
                              id={`amount-error-${s.id}`}
                              className="text-right text-xs text-destructive"
                            >
                              Enter an amount in pesos, more than zero, like ₱32,000.
                            </p>
                          )}

                          {isEditable && takingOffId === s.id && (
                            <div className="space-y-2 rounded-lg bg-muted/40 p-3">
                              <Label htmlFor={`take-off-reason-${s.id}`}>
                                Reason for taking {s.name} off
                              </Label>
                              <Input
                                id={`take-off-reason-${s.id}`}
                                value={takeOffReason}
                                placeholder="Optional. Left empty, it says “Moved to a later batch.”"
                                onChange={(e) => setTakeOffReason(e.target.value)}
                              />
                              <div className="flex gap-2">
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => {
                                    takeOffBatchScholar({
                                      batchId: batch.id,
                                      scholarId: s.id,
                                      reason:
                                        takeOffReason.trim() || 'Moved to a later batch.',
                                    })
                                    setTakingOffId(null)
                                    setTakeOffReason('')
                                  }}
                                >
                                  Confirm take off
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setTakingOffId(null)
                                    setTakeOffReason('')
                                  }}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {batch.totalCount > 0 && batchTotals && (
                    <div
                      aria-live="polite"
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 px-4 py-3"
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-medium">
                          Batch total ({scholarCount})
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Showing {batch.scholars.filter((s) => !s.removed).length} of{' '}
                          {batch.totalCount}
                          {batch.scholars.some((s) => s.removed) &&
                            ` · ${batch.scholars.filter((s) => s.removed).length} removed by Central Office`}
                          {batchTotals.invalidCount > 0 &&
                            ` · ${batchTotals.invalidCount} invalid ${batchTotals.invalidCount === 1 ? 'amount' : 'amounts'} excluded`}
                        </p>
                      </div>
                      <p className="font-display text-lg font-semibold tracking-tight tabular-nums">
                        {totalFormatted}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {batch.takenOff.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Taken off this batch</CardTitle>
                  </CardHeader>
                  <CardContent className="divide-y border-t p-0">
                    {batch.takenOff.map((t, idx) => (
                      <div
                        className="flex items-center justify-between gap-3 px-4 py-3.5"
                        key={idx}
                      >
                        <div>
                          <p className="text-sm font-medium">{t.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {t.school} · taken off {t.when}: “{t.reason}”
                          </p>
                        </div>
                        <StatusBadge status="off" label="Later batch" />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {isEditable && (
                <div className="flex flex-wrap gap-2.5">
                  {/* Sending can't be undone from here: the batch locks until Central
                      Office returns it. So Send runs checkSend first, then restates the
                      batch before it goes. */}
                  <ConfirmAction
                    open={confirmSendOpen}
                    onOpenChange={(next) =>
                      setConfirmSendOpen(next ? checkSend() : false)
                    }
                    title={
                      isResend
                        ? `Send ${batch.id} (${totalFormatted}) to Central Office again?`
                        : `Send ${batch.id} (${totalFormatted}) to Central Office?`
                    }
                    description={
                      isResend
                        ? `${totalFormatted} for ${scholarCount} (${batch.benefits.join('; ')}), with your corrections. Central Office checks it again, and you can't change it unless they return it again.`
                        : `${totalFormatted} for ${scholarCount} (${batch.benefits.join('; ')}), with the amounts you entered. ${batch.totalCount === 1 ? 'The scholar sees' : 'These scholars see'} "Sent to Central Office" on their status. You can't change the batch unless Central Office returns it.`
                    }
                    confirmLabel={sendLabel}
                    onConfirm={() => sendBatchToCentral(batch.id, isResend)}
                  >
                    <Button type="button">{sendLabel}</Button>
                  </ConfirmAction>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => showToast('The draft is saved.')}
                  >
                    Save the draft
                  </Button>
                  {sendError && (
                    <p role="alert" className="w-full text-sm text-destructive">
                      {sendError}
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <aside>
          <Card>
            <CardHeader>
              <CardTitle>Batches</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 p-3 pt-0">
              {regionalBatches.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  aria-current={batch?.id === b.id ? 'true' : undefined}
                  onClick={() => openBatch(b.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition-colors ${
                    batch?.id === b.id
                      ? 'bg-accent text-accent-foreground'
                      : 'hover:bg-muted/50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-sm font-medium">{b.id}</p>
                    <p
                      className="line-clamp-2 text-xs text-muted-foreground"
                      title={b.benefits.join(', ')}
                    >
                      {b.benefits.join(', ')}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-foreground/80 tabular-nums">
                      {b.totalCount} {b.totalCount === 1 ? 'scholar' : 'scholars'} ·{' '}
                      {formatPesos(computeBatchTotals(b).totalAmount)}
                    </p>
                  </div>
                  <StatusBadge
                    status={b.status}
                    label={
                      b.status === 'released'
                        ? `Released ${b.releasedDate.split(' ')[0]} ${(b.releasedDate.split(' ')[1] || '').slice(0, 3)}`
                        : undefined
                    }
                  />
                </button>
              ))}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}

export function RegionalRemittance() {
  const { data, recordNewRemittance, resendDisputedRemittance, showToast } = useStore()
  const [mode, setMode] = useState('record')

  const [schoolId, setSchoolId] = useState('citu')
  const [term, setTerm] = useState('1st Semester, AY 2026–2027')
  const [number, setNumber] = useState('')
  const [amount, setAmount] = useState('')
  const [proofName, setProofName] = useState('')
  const [chosenScholars, setChosenScholars] = useState<string[]>([])
  const [remError, setRemError] = useState('')
  const [confirmRemOpen, setConfirmRemOpen] = useState(false)

  const activeDisputed =
    mode !== 'record' ? data.remittances.find((r) => r.id === mode) : null
  const [fixNumber, setFixNumber] = useState('LDDAP-ADA 2026-09-0398')
  const [fixAmount, setFixAmount] = useState('₱540,000')
  const [fixError, setFixError] = useState('')

  const selectedSchool = data.schools.find((s) => s.id === schoolId)
  const schoolScholars = data.scholars.filter((s) => s.schoolId === schoolId)
  const parsedAmount = parsePesos(amount)
  const formattedAmount =
    parsedAmount !== null ? formatPesos(parsedAmount) : amount.trim()

  // Warn when the entered peso amount matches an existing remittance so staff can
  // catch duplicate LDDAP-ADA entries before sending them to the school.
  const duplicateRemittance =
    parsedAmount !== null
      ? data.remittances.find((r) => parsePesos(r.amount) === parsedAmount)
      : null

  const checkRemittanceSend = () => {
    if (!number.trim()) {
      setRemError('Enter the check or LDDAP-ADA number before sending.')
      document.getElementById('rem-num')?.focus()
      return false
    }
    if (parsedAmount === null) {
      setRemError('Enter a valid peso amount greater than zero, like ₱920,000.')
      document.getElementById('rem-amt')?.focus()
      return false
    }
    if (!proofName.trim()) {
      setRemError('Attach the scanned LDDAP-ADA or check as proof before sending.')
      document.getElementById('rem-proof-trigger')?.focus()
      return false
    }
    if (chosenScholars.length === 0) {
      setRemError(
        'Choose at least one scholar covered by this remittance before sending.',
      )
      document.getElementById('rem-scholars-trigger')?.focus()
      return false
    }
    setRemError('')
    return true
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="DOST-VII"
        title="Tuition remittances"
        description="What DOST sends each school for its scholars' tuition, with the proof"
        actions={
          mode !== 'record' ? (
            <Button variant="outline" onClick={() => setMode('record')}>
              Record a new remittance
            </Button>
          ) : null
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {mode === 'record' && (
            <Card>
              <CardHeader>
                <CardTitle>Record a remittance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="rem-school">School</Label>
                    <Select
                      value={schoolId}
                      onValueChange={(next) => {
                        setSchoolId(next)
                        setChosenScholars([])
                        setRemError('')
                      }}
                    >
                      <SelectTrigger id="rem-school" className="w-full">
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
                    <Label htmlFor="rem-term">Term</Label>
                    <Select value={term} onValueChange={setTerm}>
                      <SelectTrigger id="rem-term" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1st Semester, AY 2026–2027">
                          1st Semester, AY 2026–2027
                        </SelectItem>
                        <SelectItem value="2nd Semester, AY 2026–2027">
                          2nd Semester, AY 2026–2027
                        </SelectItem>
                        <SelectItem value="1st Trimester, AY 2026–2027">
                          1st Trimester, AY 2026–2027
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="rem-num">Check or LDDAP number</Label>
                    <Input
                      id="rem-num"
                      className="font-mono"
                      placeholder="e.g. LDDAP-ADA 2026-09-0420"
                      value={number}
                      onChange={(e) => {
                        setNumber(e.target.value)
                        if (remError) setRemError('')
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="rem-amt">Amount</Label>
                    <Input
                      id="rem-amt"
                      inputMode="decimal"
                      className="tabular-nums"
                      placeholder="e.g. ₱920,000"
                      value={amount}
                      onChange={(e) => {
                        setAmount(e.target.value)
                        if (remError) setRemError('')
                      }}
                      onBlur={() => {
                        if (
                          parsedAmount !== null &&
                          formatPesos(parsedAmount) !== amount
                        ) {
                          setAmount(formatPesos(parsedAmount))
                        }
                      }}
                    />
                  </div>
                </div>

                {duplicateRemittance && (
                  <Alert role="status">
                    <AlertTriangle className="size-4" />
                    <AlertTitle>Same amount as an existing remittance</AlertTitle>
                    <AlertDescription>
                      <span className="font-mono">{duplicateRemittance.number}</span> (
                      {duplicateRemittance.schoolName}, {duplicateRemittance.term}) is
                      already recorded for {duplicateRemittance.amount}. Check that this
                      isn't a duplicate before sending.
                    </AlertDescription>
                  </Alert>
                )}

                <div className="space-y-1.5">
                  <Label>Proof (required)</Label>
                  <label
                    id="rem-proof-trigger"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        e.currentTarget.querySelector('input')?.click()
                      }
                    }}
                    className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed bg-muted/30 px-4 py-6 text-center hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <input
                      type="file"
                      hidden
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => {
                        setProofName(e.target.files?.[0]?.name || '')
                        if (remError) setRemError('')
                      }}
                    />
                    <Upload className="size-5 text-muted-foreground" />
                    <span className="text-sm font-medium">
                      {proofName || 'Choose the scanned LDDAP-ADA or check'}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {proofName
                        ? 'Attached · kept in private storage'
                        : 'Required · PDF, JPG, or PNG'}
                    </span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/30 px-4 py-3">
                  <div className="text-sm">
                    <span className="font-medium tabular-nums">
                      {chosenScholars.length}
                    </span>{' '}
                    of {selectedSchool?.short}'s {schoolScholars.length} listed scholars
                    chosen
                  </div>

                  <Dialog>
                    <DialogTrigger asChild>
                      <Button
                        id="rem-scholars-trigger"
                        type="button"
                        variant="outline"
                        size="sm"
                      >
                        Choose scholars
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>
                          Scholars on {selectedSchool?.short} remittance
                        </DialogTitle>
                        <DialogDescription>
                          Select the scholars covered by this LDDAP-ADA.
                        </DialogDescription>
                      </DialogHeader>
                      {schoolScholars.length > 0 && (
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>
                            {chosenScholars.length} of {schoolScholars.length} selected
                          </span>
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setChosenScholars(schoolScholars.map((s) => s.id))
                                if (remError) setRemError('')
                              }}
                            >
                              Select all
                            </Button>
                            {chosenScholars.length > 0 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setChosenScholars([])}
                              >
                                Clear
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                      <div className="max-h-72 space-y-2 overflow-y-auto py-2">
                        {schoolScholars.length === 0 ? (
                          <p className="py-6 text-center text-sm text-muted-foreground">
                            No scholars listed under {selectedSchool?.short} yet.
                          </p>
                        ) : (
                          schoolScholars.map((s) => (
                            <label
                              key={s.id}
                              className="flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm hover:bg-muted/40 touch:min-h-11"
                            >
                              <Checkbox
                                checked={chosenScholars.includes(s.id)}
                                onCheckedChange={() => {
                                  setChosenScholars((prev) =>
                                    prev.includes(s.id)
                                      ? prev.filter((x) => x !== s.id)
                                      : [...prev, s.id],
                                  )
                                  if (remError) setRemError('')
                                }}
                              />
                              <span>{s.name}</span>
                              <span className="ml-auto font-mono text-xs text-muted-foreground">
                                {s.scholarNumber}
                              </span>
                            </label>
                          ))
                        )}
                      </div>
                      <DialogFooter showCloseButton />
                    </DialogContent>
                  </Dialog>
                </div>

                {remError && (
                  <p role="alert" className="text-sm font-medium text-destructive">
                    {remError}
                  </p>
                )}

                {/* Money leaves DOST here, so it validates first (no invented fallbacks)
                    and asks before sending, with the exact amount, count, and proof. */}
                <ConfirmAction
                  open={confirmRemOpen}
                  onOpenChange={(next) =>
                    setConfirmRemOpen(next ? checkRemittanceSend() : false)
                  }
                  title={`Send ${number.trim()} (${formattedAmount}) to ${selectedSchool?.short}?`}
                  description={`${formattedAmount} for ${chosenScholars.length} ${chosenScholars.length === 1 ? 'scholar' : 'scholars'}, ${term}, with ${proofName} as proof.${duplicateRemittance ? ` Note: ${duplicateRemittance.number} already has the same amount (${duplicateRemittance.amount}).` : ''} ${selectedSchool?.short}'s coordinator checks it against the school's billing, then confirms it or disputes it.`}
                  confirmLabel={`Send to ${selectedSchool?.short}`}
                  onConfirm={async () => {
                    const res = await recordNewRemittance({
                      schoolId,
                      term,
                      number: number.trim(),
                      amount: formattedAmount,
                      proofLabel: proofName.trim(),
                      scholarIds: chosenScholars,
                      scholarCount: chosenScholars.length,
                    })
                    if (res?.ok !== false) {
                      setNumber('')
                      setAmount('')
                      setProofName('')
                      setChosenScholars([])
                      setRemError('')
                    }
                  }}
                >
                  <Button type="button">Send to {selectedSchool?.short}</Button>
                </ConfirmAction>
              </CardContent>
            </Card>
          )}

          {activeDisputed && (
            <>
              {activeDisputed.status === 'disputed' && (
                <Alert variant="destructive">
                  <AlertTriangle className="size-4" />
                  <AlertTitle>
                    Disputed by {activeDisputed.schoolName} on{' '}
                    {activeDisputed.disputeDate || '6 Sep'}
                  </AlertTitle>
                  <AlertDescription>
                    “{activeDisputed.disputeReason}” Correct the remittance, then send it
                    again.
                  </AlertDescription>
                </Alert>
              )}

              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="font-mono">{activeDisputed.number}</CardTitle>
                    <StatusBadge status={activeDisputed.status} />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>School</Label>
                      <Input
                        value={activeDisputed.schoolName}
                        readOnly
                        className="bg-muted text-muted-foreground"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Term</Label>
                      <Input
                        value={activeDisputed.term}
                        readOnly
                        className="bg-muted text-muted-foreground"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="fix-rem-num">Check or LDDAP number</Label>
                      <Input
                        id="fix-rem-num"
                        className="font-mono"
                        value={fixNumber}
                        onChange={(e) => {
                          setFixNumber(e.target.value)
                          if (fixError) setFixError('')
                        }}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="fix-rem-amt">Amount</Label>
                      <Input
                        id="fix-rem-amt"
                        inputMode="decimal"
                        className="tabular-nums"
                        value={fixAmount}
                        onChange={(e) => {
                          setFixAmount(e.target.value)
                          if (fixError) setFixError('')
                        }}
                        onBlur={() => {
                          const parsed = parsePesos(fixAmount)
                          if (parsed !== null && formatPesos(parsed) !== fixAmount) {
                            setFixAmount(formatPesos(parsed))
                          }
                        }}
                      />
                    </div>
                  </div>
                  {fixError && (
                    <p role="alert" className="text-sm font-medium text-destructive">
                      {fixError}
                    </p>
                  )}
                  <div className="flex items-center justify-between rounded-lg bg-muted/40 px-4 py-2.5 text-sm">
                    <button
                      type="button"
                      className="font-medium text-primary-text underline-offset-4 hover:underline touch:-mx-1 touch:-my-3.5 touch:px-1 touch:py-3.5"
                      onClick={() =>
                        showToast(
                          `Opened ${activeDisputed.proofLabel} from private storage.`,
                          'info',
                        )
                      }
                    >
                      {activeDisputed.proofLabel}
                    </button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => showToast('Updated proof attached.')}
                    >
                      Replace the proof
                    </Button>
                  </div>
                  {activeDisputed.status === 'disputed' && (
                    <Button
                      type="button"
                      onClick={() => {
                        if (!fixNumber.trim()) {
                          setFixError('Enter the check or LDDAP-ADA number.')
                          document.getElementById('fix-rem-num')?.focus()
                          return
                        }
                        const parsed = parsePesos(fixAmount)
                        if (parsed === null) {
                          setFixError('Enter a valid peso amount greater than zero.')
                          document.getElementById('fix-rem-amt')?.focus()
                          return
                        }
                        setFixError('')
                        resendDisputedRemittance({
                          remittanceId: activeDisputed.id,
                          number: fixNumber.trim(),
                          amount: formatPesos(parsed),
                        })
                      }}
                    >
                      Send the corrected remittance
                    </Button>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>

        <aside>
          <Card>
            <CardHeader>
              <CardTitle>Remittances</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 p-3 pt-0">
              {data.remittances.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  aria-current={mode === r.id ? 'true' : undefined}
                  onClick={() => {
                    setMode(r.id)
                    setFixNumber(r.number)
                    setFixAmount(r.amount)
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition-colors ${
                    mode === r.id
                      ? 'bg-accent text-accent-foreground'
                      : 'hover:bg-muted/50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-sm font-medium" title={r.schoolName}>
                      {r.schoolName}
                    </p>
                    <p
                      className="line-clamp-2 font-mono text-xs text-muted-foreground"
                      title={`${r.id} · ${r.term}`}
                    >
                      {r.id} · {r.term}
                    </p>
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

export function RegionalBenefitProposal() {
  const { data, submitProposal } = useStore()
  const [kind, setKind] = useState("One scholar's benefits")
  const [target, setTarget] = useState('Joy Pacaña · CTU · 2025-07-00090')
  const [change, setChange] = useState('Remove Monthly living allowance')
  const [reason, setReason] = useState('On an approved leave of absence this semester.')
  const [err, setErr] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!reason.trim()) {
      setErr('A reason is required before sending to Central Office.')
      return
    }
    setErr('')
    submitProposal({ kind, target, change, reason: reason.trim() })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="DOST-VII"
        title="Benefit proposals"
        description="Ask Central Office to change a benefit, a rule, or one scholar's benefits. Nothing changes until Central Office approves."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Propose a change</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit}>
              {err && (
                <Alert variant="destructive" role="alert">
                  <AlertCircle className="size-4" />
                  <AlertDescription>{err}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label>What to change</Label>
                <RadioGroup
                  value={kind}
                  onValueChange={(opt) => {
                    setKind(opt)
                    if (opt.startsWith('A benefit')) {
                      setTarget('Learning materials and connectivity')
                      setChange('Raise ceiling to ₱12,000')
                    } else if (opt.startsWith('A rule')) {
                      setTarget('Award year 2024 · RA 7687')
                      setChange('Include Thesis allowance in 4th year')
                    } else {
                      setTarget('Joy Pacaña · CTU · 2025-07-00090')
                      setChange('Remove Monthly living allowance')
                    }
                  }}
                >
                  {[
                    "One scholar's benefits",
                    'A benefit: its name, ceiling, or how often it is paid',
                    'A rule: which award years and scholarship types get a benefit',
                  ].map((opt) => (
                    <label
                      key={opt}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm hover:bg-muted/40 touch:min-h-11"
                    >
                      <RadioGroupItem value={opt} />
                      {opt}
                    </label>
                  ))}
                </RadioGroup>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prop-target">
                  {kind.startsWith('One scholar')
                    ? 'Scholar'
                    : kind.startsWith('A benefit')
                      ? 'Benefit'
                      : 'Rule'}
                </Label>
                {/* Wraps instead of scrolling, so a long target shows in full on a phone. */}
                <Textarea
                  id="prop-target"
                  rows={1}
                  className="min-h-0 resize-none touch:min-h-11"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prop-change">Change</Label>
                <Input
                  id="prop-change"
                  value={change}
                  onChange={(e) => setChange(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prop-reason">Reason</Label>
                <Textarea
                  rows={3}
                  id="prop-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Needed. Central Office reads it before deciding.
                </p>
              </div>

              <Button type="submit">Send to Central Office</Button>
            </form>
          </CardContent>
        </Card>

        <aside>
          <Card>
            <CardHeader>
              <CardTitle>DOST-VII's proposals</CardTitle>
            </CardHeader>
            <CardContent className="divide-y border-t p-0">
              {data.proposals
                .filter((p) => p.region === 'DOST-VII')
                .map((p) => (
                  <div
                    className="flex items-start justify-between gap-2 px-4 py-3.5"
                    key={p.id}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-medium">{p.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.status === 'pending'
                          ? `Sent ${p.sentDate}`
                          : p.status === 'rejected'
                            ? `Rejected ${p.decisionDate}: “${p.decisionReason}”`
                            : `Approved ${p.decisionDate}`}
                      </p>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                ))}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}

export function RegionalSchools() {
  const { data, createSchool, navigate } = useStore()
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [portalAddress, setPortalAddress] = useState('')
  const [err, setErr] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !code.trim() || !portalAddress.trim()) {
      setErr('Fill in name, code, and portal address.')
      return
    }
    setErr('')
    createSchool({
      name: name.trim(),
      short: name.trim(),
      code: code.trim(),
      portalAddress: portalAddress.trim(),
    })
    setName('')
    setCode('')
    setPortalAddress('')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="DOST-VII"
        title="Schools"
        description="The schools DOST-VII supervises, each with its own portal"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{data.schools.length} schools</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="card-flush overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>School</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Portal address</TableHead>
                    <TableHead>Coordinator</TableHead>
                    <TableHead className="text-right">Scholars</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.schools.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2.5">
                          <span className="size-7 shrink-0">
                            <Mark
                              kind="school"
                              schoolId={s.id}
                              schoolName={s.name}
                              logoUrl={s.logoUrl}
                              primary={s.primaryColor}
                              accent={s.accentColor}
                            />
                          </span>
                          <span>{s.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{s.code}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {s.portalAddress}
                      </TableCell>
                      <TableCell>
                        {s.coordinator || (
                          <button
                            type="button"
                            className="text-sm font-medium text-primary-text underline-offset-4 hover:underline touch:-mx-1 touch:-my-3.5 touch:px-1 touch:py-3.5"
                            onClick={() =>
                              navigate('regional-accounts', {
                                tab: 'coordinators',
                              })
                            }
                          >
                            None yet: add one
                          </button>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {s.scholarsCount}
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
            <CardTitle>Add a school</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit}>
              {err && (
                <Alert variant="destructive" role="alert">
                  <AlertCircle className="size-4" />
                  <AlertDescription>{err}</AlertDescription>
                </Alert>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="sch-name">Name</Label>
                <Input
                  placeholder="e.g. Talisay Technological Institute"
                  id="sch-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sch-code">Code</Label>
                <Input
                  placeholder="e.g. TTI"
                  id="sch-code"
                  className="font-mono uppercase"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sch-addr">Portal address</Label>
                <Input
                  placeholder="name.seiskolar.example.test"
                  id="sch-addr"
                  className="font-mono text-xs"
                  value={portalAddress}
                  onChange={(e) => setPortalAddress(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Where the school's scholars and coordinator sign in
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sch-reg">Region</Label>
                <Input
                  id="sch-reg"
                  readOnly
                  className="bg-muted text-muted-foreground"
                  value="DOST-VII: this office's own"
                />
              </div>
              <Button type="submit" className="w-full">
                Create the school
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export function RegionalAccounts() {
  const { data, route, addScholarAccount, addCoordinatorAccount, syncing } = useStore()
  const [creating, setCreating] = useState(false)
  const [tab, setTab] = useState(
    route.params.tab === 'coordinators' ? 'coordinators' : 'scholars',
  )
  const [schoolFilter, setSchoolFilter] = useState('all')

  // Prefilled with someone new, so the first click creates an account rather than a
  // second Ella Ramos (she is already in the table, as the high-fidelity screen shows her).
  const [schEmail, setSchEmail] = useState('rina.cabrera@example.test')
  const [schName, setSchName] = useState('Rina Cabrera')
  const [schNum, setSchNum] = useState('2026-07-00131')
  const [schSchool, setSchSchool] = useState('CIT-U')
  const [schAwardYear, setSchAwardYear] = useState('2026')
  const [schYearLevel, setSchYearLevel] = useState('1st year')
  const [schProgramme, setSchProgramme] = useState('BS Civil Engineering')
  const [schType, setSchType] = useState('RA 7687')

  const [coordEmail, setCoordEmail] = useState('mark.villanueva@example.test')
  const [coordName, setCoordName] = useState('Mark Villanueva')
  const [coordSchool, setCoordSchool] = useState('USJ-R')

  // Both forms check the same two things before creating: a name, and an email that no
  // other account uses (one email is one sign-in). Each message sits under its field.
  const [formErr, setFormErr] = useState<Record<string, string>>({})
  const emailProblem = (email: string) => {
    const typed = email.trim().toLowerCase()
    if (!typed) return 'Enter the email the person signs in with.'
    const taken = [...data.staffAccounts, ...data.scholars, ...data.coordinators].find(
      (a) => (a.email || '').toLowerCase() === typed,
    )
    return taken
      ? `${email.trim()} already has an account (${taken.name}). Use another email.`
      : ''
  }
  const checkForm = (prefix: string, email: string, name: string) => {
    const errs = {
      [`${prefix}-email`]: emailProblem(email),
      [`${prefix}-name`]: name.trim() ? '' : 'Enter the full name.',
    }
    setFormErr(errs)
    const first = Object.keys(errs).find((k) => errs[k])
    if (first) document.getElementById(`acc-${first}`)?.focus()
    return !first
  }
  // The invalid marking and message for one field, by its id (without "acc-").
  const fieldErr = (key: string) => ({
    'aria-invalid': formErr[key] ? true : undefined,
    'aria-describedby': formErr[key] ? `acc-${key}-err` : undefined,
  })
  const errLine = (key: string) =>
    formErr[key] ? (
      <p id={`acc-${key}-err`} role="alert" className="text-xs text-destructive">
        {formErr[key]}
      </p>
    ) : null

  const visibleScholars =
    schoolFilter === 'all'
      ? data.scholars
      : data.scholars.filter((s) => s.schoolId === schoolFilter)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="DOST-VII"
        title="Accounts"
        description="Scholar and coordinator accounts for the region's schools"
      />

      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="scholars">Scholars</TabsTrigger>
          <TabsTrigger value="coordinators">Coordinators</TabsTrigger>
        </TabsList>

        <TabsContent value="scholars">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle>{visibleScholars.length} scholars shown</CardTitle>
                  <Select value={schoolFilter} onValueChange={setSchoolFilter}>
                    <SelectTrigger
                      className="w-48"
                      aria-label="Filter scholars by school"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All schools</SelectItem>
                      {data.schools.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.short}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                <div className="card-flush overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Scholar</TableHead>
                        <TableHead>Scholar number</TableHead>
                        <TableHead>School</TableHead>
                        <TableHead>Award year</TableHead>
                        <TableHead>Account</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visibleScholars.map((s) => {
                        const school = data.schools.find(
                          (sch) =>
                            sch.id === s.schoolId ||
                            sch.short === s.school ||
                            sch.name === s.school,
                        )
                        return (
                          <TableRow key={s.id}>
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-2.5">
                                <span className="size-7 shrink-0">
                                  <Mark
                                    kind="school"
                                    schoolId={school?.id || s.schoolId}
                                    schoolName={school?.short || s.school}
                                    logoUrl={school?.logoUrl}
                                    primary={school?.primaryColor}
                                    accent={school?.accentColor}
                                  />
                                </span>
                                <span>{s.name}</span>
                              </div>
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {s.scholarNumber}
                            </TableCell>
                            <TableCell>{s.school}</TableCell>
                            <TableCell className="font-mono text-xs">
                              {s.awardYear}
                            </TableCell>
                            <TableCell>
                              <StatusBadge
                                status={s.signedIn ? 'verified' : 'off'}
                                label={s.signedIn ? 'Signed in' : 'Not signed in yet'}
                              />
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Add a scholar</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="acc-sch-email">Applicant's email</Label>
                  <Input
                    type="email"
                    id="acc-sch-email"
                    value={schEmail}
                    {...fieldErr('sch-email')}
                    onChange={(e) => setSchEmail(e.target.value)}
                  />
                  {errLine('sch-email')}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="acc-sch-name">Full name</Label>
                  <Input
                    id="acc-sch-name"
                    value={schName}
                    {...fieldErr('sch-name')}
                    onChange={(e) => setSchName(e.target.value)}
                  />
                  {errLine('sch-name')}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="acc-sch-num">DOST scholar number</Label>
                  <Input
                    id="acc-sch-num"
                    className="font-mono"
                    value={schNum}
                    onChange={(e) => setSchNum(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="acc-sch-school">First school</Label>
                  <Select value={schSchool} onValueChange={setSchSchool}>
                    <SelectTrigger id="acc-sch-school" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {data.schools.map((s) => (
                        <SelectItem key={s.id} value={s.short}>
                          {s.short}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="acc-sch-ay">Award year</Label>
                    <Input
                      id="acc-sch-ay"
                      className="font-mono"
                      value={schAwardYear}
                      onChange={(e) => setSchAwardYear(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="acc-sch-yr">Year level</Label>
                    <Select value={schYearLevel} onValueChange={setSchYearLevel}>
                      <SelectTrigger id="acc-sch-yr" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1st year">1st year</SelectItem>
                        <SelectItem value="2nd year">2nd year</SelectItem>
                        <SelectItem value="3rd year">3rd year</SelectItem>
                        <SelectItem value="4th year">4th year</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="acc-sch-prog">Programme</Label>
                  <Input
                    id="acc-sch-prog"
                    value={schProgramme}
                    onChange={(e) => setSchProgramme(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="acc-sch-type">Scholarship type</Label>
                  <Select value={schType} onValueChange={setSchType}>
                    <SelectTrigger id="acc-sch-type" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="RA 7687">RA 7687</SelectItem>
                      <SelectItem value="Merit">Merit</SelectItem>
                      <SelectItem value="RA 10612">RA 10612</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  type="button"
                  className="w-full"
                  disabled={creating || syncing}
                  onClick={async () => {
                    if (!checkForm('sch', schEmail, schName)) return
                    setCreating(true)
                    try {
                      const res = await addScholarAccount({
                        email: schEmail.trim(),
                        name: schName.trim(),
                        scholarNumber: schNum,
                        school: schSchool,
                        awardYear: schAwardYear,
                        yearLevel: schYearLevel,
                        programme: schProgramme,
                        scholarshipType: schType,
                      })
                      if (res?.ok !== false) {
                        // Cleared for the next applicant, so a second click can't repeat it.
                        setSchEmail('')
                        setSchName('')
                        setSchNum('')
                      }
                    } finally {
                      setCreating(false)
                    }
                  }}
                >
                  {creating ? 'Creating account…' : 'Create the account'}
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="coordinators">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>{data.coordinators.length} coordinators</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="card-flush overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Coordinator</TableHead>
                        <TableHead>School</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Account</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.coordinators.map((c, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">{c.name}</TableCell>
                          <TableCell>{c.school}</TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {c.email}
                          </TableCell>
                          <TableCell>
                            <StatusBadge
                              status={c.signedIn ? 'verified' : 'off'}
                              label={c.signedIn ? 'Signed in' : 'Not signed in yet'}
                            />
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
                <CardTitle>Add a coordinator</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="acc-coord-email">Email</Label>
                  <Input
                    type="email"
                    id="acc-coord-email"
                    value={coordEmail}
                    {...fieldErr('coord-email')}
                    onChange={(e) => setCoordEmail(e.target.value)}
                  />
                  {errLine('coord-email')}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="acc-coord-name">Full name</Label>
                  <Input
                    id="acc-coord-name"
                    value={coordName}
                    {...fieldErr('coord-name')}
                    onChange={(e) => setCoordName(e.target.value)}
                  />
                  {errLine('coord-name')}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="acc-coord-school">School</Label>
                  <Select value={coordSchool} onValueChange={setCoordSchool}>
                    <SelectTrigger id="acc-coord-school" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {data.schools.map((s) => (
                        <SelectItem key={s.id} value={s.short}>
                          {s.short}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">DOST-VII's schools only</p>
                </div>
                <Button
                  type="button"
                  className="w-full"
                  disabled={creating || syncing}
                  onClick={async () => {
                    if (!checkForm('coord', coordEmail, coordName)) return
                    setCreating(true)
                    try {
                      const res = await addCoordinatorAccount({
                        email: coordEmail.trim(),
                        name: coordName.trim(),
                        school: coordSchool,
                      })
                      if (res?.ok !== false) {
                        setCoordEmail('')
                        setCoordName('')
                      }
                    } finally {
                      setCreating(false)
                    }
                  }}
                >
                  {creating ? 'Creating account…' : 'Create the account'}
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export function RegionalTransfer() {
  const { data, recordTransfer } = useStore()
  const [scholarId, setScholarId] = useState('s-aira')
  const selectedScholar =
    data.scholars.find((s) => s.id === scholarId) || data.scholars[0]
  const [newSchool, setNewSchool] = useState('USC')
  const [date, setDate] = useState('20 September 2026')

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="DOST-VII"
        title="Transfers"
        description="Record a scholar's move to another school"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Record a transfer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="tr-scholar">Scholar</Label>
              <Select value={scholarId} onValueChange={setScholarId}>
                <SelectTrigger id="tr-scholar" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {data.scholars.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} · {s.scholarNumber}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-muted/40 px-4 py-2.5 text-sm">
              <span className="text-muted-foreground">Now at</span>
              <span className="font-medium">{selectedScholar?.school}</span>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tr-new-school">New school</Label>
              <Select value={newSchool} onValueChange={setNewSchool}>
                <SelectTrigger id="tr-new-school" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {data.schools
                    .filter((s) => s.short !== selectedScholar?.school)
                    .map((s) => (
                      <SelectItem key={s.id} value={s.short}>
                        {s.short}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">DOST-VII's schools only</p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tr-date">Date of the transfer</Label>
              <Input
                id="tr-date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tr-recorded">Recorded as</Label>
              {/* Wraps instead of scrolling, so the whole value shows on a phone. */}
              <Textarea
                id="tr-recorded"
                readOnly
                rows={1}
                className="min-h-0 resize-none bg-muted text-muted-foreground touch:min-h-11"
                value="An amendment to the scholar's Agreement: transfer of school"
              />
            </div>

            <Button
              type="button"
              onClick={() => recordTransfer({ scholarId, newSchool, date })}
            >
              Record the transfer
            </Button>
          </CardContent>
        </Card>

        <aside>
          <Card>
            <CardHeader>
              <CardTitle>Recent transfers</CardTitle>
            </CardHeader>
            <CardContent className="divide-y border-t p-0">
              {data.transfers.map((t, idx) => (
                <div className="space-y-0.5 px-4 py-3.5" key={idx}>
                  <p className="text-sm font-medium">{t.scholar}</p>
                  <p className="text-xs text-muted-foreground">{t.detail}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}
