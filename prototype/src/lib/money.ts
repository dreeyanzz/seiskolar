// Shared peso formatting, batch total calculation, and deterministic full-list
// helpers for SEIskolar's money screens (Central batches, Regional release batches,
// and tuition remittances).
//
// Why this file exists:
// - Seeded batches and remittances carry a `totalCount` / `scholarCount` (e.g. 31 or 46)
//   while storing only a few named rows in the database. Without expanding the rest of
//   the roster deterministically, Central Office sees "Showing 1 of 31" with no way to
//   inspect the remaining 30 scholars or the true peso total, and School Coordinators
//   cannot check all 46 scholars against billing.
// - All generated names are clearly invented Filipino names with fake scholar numbers;
//   never real scholars or teammates.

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

// Standard per-term / per-year reference weights used only to split a multi-benefit
// scholar amount into per-benefit subtotals that sum cleanly to the batch total.
const BENEFIT_WEIGHTS: Record<string, number> = {
  'Monthly living allowance': 40000,
  'Learning materials and connectivity': 10000,
  'Tuition and other school fees': 20000,
  'Clothing allowance': 1000,
  'Thesis allowance': 10000,
  'Transportation allowance': 5000,
}

const REGION_SCHOOLS: Record<string, string[]> = {
  'DOST-VII': [
    'CIT-U',
    'Lapu Science College',
    'San Isidro Institute of Technology',
    'Mabini State College',
  ],
  'DOST-VI': [
    'West Visayas State University',
    'University of Iloilo',
    'Central Philippine University',
  ],
  'DOST-X': [
    'Xavier University',
    'Mindanao State University – IIT',
    'Central Mindanao University',
  ],
}

const REGION_CODES: Record<string, string> = {
  'DOST-VII': '07',
  'DOST-VI': '06',
  'DOST-X': '10',
}

// Invented names only (never real scholars or teammates).
const GIVEN_NAMES = [
  'Aileen',
  'Alvin',
  'Bianca',
  'Camille',
  'Cesar',
  'Clarisse',
  'Dante',
  'Denise',
  'Edgar',
  'Elena',
  'Faye',
  'Gideon',
  'Hazel',
  'Ian',
  'Janine',
  'Jerome',
  'Katrina',
  'Kenji',
  'Lorraine',
  'Lukas',
  'Mabel',
  'Mico',
  'Nadine',
  'Noel',
  'Olivia',
  'Patrick',
  'Queenie',
  'Rafael',
  'Rhea',
  'Samira',
  'Tessa',
  'Vince',
  'Wendy',
  'Xander',
  'Yvette',
  'Zoren',
]

const FAMILY_NAMES = [
  'Alcantara',
  'Bautista',
  'Cabrera',
  'Dizon',
  'Enriquez',
  'Fernandez',
  'Galvez',
  'Hernandez',
  'Ilagan',
  'Javier',
  'Ledesma',
  'Magsaysay',
  'Navarro',
  'Ocampo',
  'Panganiban',
  'Quijano',
  'Ramos',
  'Salazar',
  'Tolentino',
  'Valdez',
  'Ybanez',
  'Zamora',
]

function hashSeed(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export interface BatchScholarRow {
  id: string
  name: string
  school: string
  scholarNumber: string
  amount: string
  removed?: boolean
  removeReason?: string
  generated?: boolean
}

export interface BatchLike {
  id: string
  region: string
  totalCount: number
  benefits: string[]
  scholars: BatchScholarRow[]
}

function defaultPerScholarAmount(batch: BatchLike): number {
  const activeReal = batch.scholars
    .filter((s) => !s.removed)
    .map((s) => parsePesos(s.amount))
    .filter((n): n is number => n !== null)
  if (activeReal.length > 0) {
    return activeReal[0]
  }
  if (batch.benefits.length === 0) return 32000
  const sum = batch.benefits.reduce((acc, b) => acc + (BENEFIT_WEIGHTS[b] ?? 10000), 0)
  return sum > 0 ? sum : 32000
}

/**
 * Returns every scholar row in a release batch, expanding any unstored rows up to
 * `batch.totalCount` deterministically so Central Office and Regional Office can
 * inspect the full list and see the exact peso total.
 */
export function expandBatchScholars(batch: BatchLike): BatchScholarRow[] {
  const realRows: BatchScholarRow[] = (batch.scholars || []).map((s) => ({
    ...s,
    generated: false,
  }))
  const activeRealCount = realRows.filter((s) => !s.removed).length
  const missing = Math.max(0, (batch.totalCount || 0) - activeRealCount)
  if (missing === 0) return realRows

  const seed = hashSeed(batch.id)
  const schools = REGION_SCHOOLS[batch.region] || ['Partner University']
  const regCode = REGION_CODES[batch.region] || '07'
  const baseAmount = formatPesos(defaultPerScholarAmount(batch))
  const usedNames = new Set(realRows.map((r) => r.name))

  const extra: BatchScholarRow[] = []
  for (let i = 0; i < missing; i++) {
    let gIdx = (seed + i * 7) % GIVEN_NAMES.length
    let fIdx = (seed + i * 11 + Math.floor(i / GIVEN_NAMES.length)) % FAMILY_NAMES.length
    let name = `${GIVEN_NAMES[gIdx]} ${FAMILY_NAMES[fIdx]}`
    while (usedNames.has(name)) {
      gIdx = (gIdx + 1) % GIVEN_NAMES.length
      fIdx = (fIdx + 3) % FAMILY_NAMES.length
      name = `${GIVEN_NAMES[gIdx]} ${FAMILY_NAMES[fIdx]}`
    }
    usedNames.add(name)

    const seq = String(101 + ((seed + i * 13) % 850)).padStart(5, '0')
    extra.push({
      id: `${batch.id}-gen-${i + 1}`,
      name,
      school: schools[(seed + i) % schools.length],
      scholarNumber: `2024-${regCode}-${seq}`,
      amount: baseAmount,
      removed: false,
      removeReason: '',
      generated: true,
    })
  }

  return [...realRows, ...extra]
}

export interface BatchTotals {
  totalAmount: number
  activeCount: number
  removedCount: number
  invalidCount: number
  perBenefit: { benefit: string; amount: number }[]
}

/**
 * Computes the exact peso total and per-benefit breakdown for a release batch,
 * covering all active (non-removed) scholars in the expanded list.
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
  generated?: boolean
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
 * Returns every scholar on a tuition remittance with a per-scholar peso amount whose
 * sum matches `remittance.amount` exactly, so the coordinator can reconcile every
 * scholar against billing and page through the entire list.
 */
export function expandRemittanceScholars(
  remittance: RemittanceLike,
): RemittanceScholarRow[] {
  const realRows = remittance.scholars || []
  const totalCount = Math.max(remittance.scholarCount || 0, realRows.length)
  if (totalCount === 0) return []

  const totalPesos = parsePesos(remittance.amount) ?? totalCount * 20000
  const baseShare = Math.floor(totalPesos / totalCount)
  const remainder = Math.round(totalPesos - baseShare * totalCount)

  const seed = hashSeed(remittance.id)
  const usedNames = new Set(realRows.map((r) => r.name))
  const settledAll = remittance.status === 'settled'
  const creditedTarget = settledAll
    ? totalCount
    : Math.max(
        remittance.creditedTotalBase || 0,
        realRows.filter((s) => Boolean(s.creditedDate)).length,
      )
  let creditedRemaining = Math.max(
    0,
    creditedTarget - realRows.filter((s) => Boolean(s.creditedDate)).length,
  )

  const result: RemittanceScholarRow[] = []

  for (let i = 0; i < totalCount; i++) {
    const share = i === 0 ? baseShare + remainder : baseShare
    if (i < realRows.length) {
      const r = realRows[i]
      const parsed = r.amount !== undefined ? parsePesos(r.amount) : null
      const amt = parsed ?? share
      result.push({
        id: r.id,
        name: r.name,
        scholarNumber: r.scholarNumber,
        creditedDate: r.creditedDate || (settledAll ? '18 Sep' : ''),
        amount: amt,
        amountFormatted: formatPesos(amt),
        generated: false,
      })
    } else {
      const genIdx = i - realRows.length
      let gIdx = (seed + genIdx * 5) % GIVEN_NAMES.length
      let fIdx =
        (seed + genIdx * 9 + Math.floor(genIdx / GIVEN_NAMES.length)) %
        FAMILY_NAMES.length
      let name = `${GIVEN_NAMES[gIdx]} ${FAMILY_NAMES[fIdx]}`
      while (usedNames.has(name)) {
        gIdx = (gIdx + 1) % GIVEN_NAMES.length
        fIdx = (fIdx + 3) % FAMILY_NAMES.length
        name = `${GIVEN_NAMES[gIdx]} ${FAMILY_NAMES[fIdx]}`
      }
      usedNames.add(name)

      let creditedDate = ''
      if (creditedRemaining > 0) {
        creditedDate = settledAll ? '18 Sep' : '15 Sep'
        creditedRemaining -= 1
      }

      const seq = String(104 + ((seed + genIdx * 17) % 850)).padStart(5, '0')
      result.push({
        id: `${remittance.id}-s-${genIdx + 1}`,
        name,
        scholarNumber: `2024-07-${seq}`,
        creditedDate,
        amount: share,
        amountFormatted: formatPesos(share),
        generated: true,
      })
    }
  }

  return result
}
