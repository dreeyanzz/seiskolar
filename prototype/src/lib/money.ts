// Shared peso formatting and database-backed batch/remittance total helpers.
// Every scholar row comes directly from the database (Supabase / StoreContext);
// no synthetic or placeholder scholars are ever generated on the client.

export function parsePesos(value: string | number | null | undefined): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? value : null
  }
  if (typeof value !== 'string') return null
  const digits = value.replace(/[₱,\s]/g, '').replace(/^PHP/i, '')
  if (!/^\d+(\.\d{1,2})?$/.test(digits)) return null
  const amount = Number(digits)
  return amount > 0 ? amount : null
}

export function formatPesos(amount: number): string {
  return `₱${amount.toLocaleString('en-PH', { maximumFractionDigits: 2 })}`
}

// Reference weights used only when splitting a multi-benefit scholar amount into
// per-benefit subtotals that sum cleanly to the batch total.
const BENEFIT_WEIGHTS: Record<string, number> = {
  'Monthly living allowance': 40000,
  'Learning materials and connectivity': 10000,
  'Tuition and other school fees': 20000,
  'Clothing allowance': 1000,
  'Thesis allowance': 10000,
  'Transportation allowance': 5000,
}

export interface BatchScholarRow {
  id: string
  name: string
  school: string
  scholarNumber: string
  amount: string
  removed?: boolean
  removeReason?: string
}

export interface BatchLike {
  id: string
  region: string
  totalCount: number
  benefits: string[]
  scholars: BatchScholarRow[]
}

/**
 * Returns the exact scholar rows stored for a release batch in the database.
 */
export function expandBatchScholars(batch: BatchLike): BatchScholarRow[] {
  return Array.isArray(batch?.scholars) ? batch.scholars : []
}

export interface BatchTotals {
  totalAmount: number
  activeCount: number
  removedCount: number
  invalidCount: number
  perBenefit: { benefit: string; amount: number }[]
}

/**
 * Computes the exact peso total and per-benefit breakdown from the real scholar
 * rows stored on a release batch.
 */
export function computeBatchTotals(batch: BatchLike): BatchTotals {
  const rows = expandBatchScholars(batch)
  let totalAmount = 0
  let activeCount = 0
  let removedCount = 0
  let invalidCount = 0

  for (const row of rows) {
    if (row.removed) {
      removedCount += 1
      continue
    }
    activeCount += 1
    const parsed = parsePesos(row.amount)
    if (parsed === null) {
      invalidCount += 1
    } else {
      totalAmount += parsed
    }
  }

  const benefits = batch.benefits || []
  const perBenefit: { benefit: string; amount: number }[] = []
  if (benefits.length === 1) {
    perBenefit.push({ benefit: benefits[0], amount: totalAmount })
  } else if (benefits.length > 1) {
    const weights = benefits.map((b) => BENEFIT_WEIGHTS[b] ?? 10000)
    const weightSum = weights.reduce((a, b) => a + b, 0) || benefits.length
    let allocated = 0
    benefits.forEach((benefit, idx) => {
      if (idx === benefits.length - 1) {
        perBenefit.push({ benefit, amount: Math.max(0, totalAmount - allocated) })
      } else {
        const share = Math.round((totalAmount * weights[idx]) / weightSum)
        allocated += share
        perBenefit.push({ benefit, amount: share })
      }
    })
  }

  return {
    totalAmount,
    activeCount,
    removedCount,
    invalidCount,
    perBenefit,
  }
}

export interface RemittanceScholarRow {
  id: string
  name: string
  scholarNumber: string
  creditedDate: string
  amount: number
  amountFormatted: string
}

export interface RemittanceLike {
  id: string
  schoolId: string
  amount: string
  scholarCount: number
  creditedTotalBase?: number
  status?: string
  scholars?: {
    id: string
    name: string
    scholarNumber: string
    creditedDate?: string
    amount?: number | string
  }[]
}

/**
 * Returns the exact scholar rows stored on a tuition remittance in the database,
 * using each row's stored peso amount (or splitting the remittance total evenly
 * across the stored rows when a row has no explicit per-scholar amount).
 */
export function expandRemittanceScholars(
  remittance: RemittanceLike,
): RemittanceScholarRow[] {
  const realRows = Array.isArray(remittance?.scholars) ? remittance.scholars : []
  if (realRows.length === 0) return []

  const totalPesos = parsePesos(remittance.amount) ?? 0
  const baseShare = Math.floor(totalPesos / realRows.length)
  const remainder = Math.round(totalPesos - baseShare * realRows.length)

  return realRows.map((r, idx) => {
    const storedAmt = r.amount !== undefined ? parsePesos(r.amount) : null
    const amt = storedAmt ?? (idx === 0 ? baseShare + remainder : baseShare)
    return {
      id: r.id,
      name: r.name,
      scholarNumber: r.scholarNumber,
      creditedDate: r.creditedDate || '',
      amount: amt,
      amountFormatted: formatPesos(amt),
    }
  })
}
