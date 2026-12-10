// Official university seals for the five DOST-VII partner schools in the SEIskolar
// prototype, plus legacy-name normalization so Supabase-seeded rows and local fallback
// state display the same real Cebu universities and seals consistently.
import cituLogo from '../assets/schools/citu.png'
import uscLogo from '../assets/schools/usc.png'
import upcebuLogo from '../assets/schools/upcebu.png'
import ctuLogo from '../assets/schools/ctu.png'
import usjrLogo from '../assets/schools/usjr.png'

export interface SchoolIdentity {
  name: string
  short: string
  code: string
  portalAddress: string
  primaryColor: string
  accentColor: string
  logo: string
}

export const CEBU_SCHOOLS_BY_ID: Record<string, SchoolIdentity> = {
  citu: {
    name: 'Cebu Institute of Technology – University',
    short: 'CIT-U',
    code: 'CITU',
    portalAddress: 'citu.seiskolar.example.test',
    primaryColor: '#800000',
    accentColor: '#F2C200',
    logo: cituLogo,
  },
  lsc: {
    name: 'University of San Carlos',
    short: 'USC',
    code: 'USC',
    portalAddress: 'usc.seiskolar.example.test',
    primaryColor: '#006838',
    accentColor: '#F2C200',
    logo: uscLogo,
  },
  siit: {
    name: 'University of the Philippines Cebu',
    short: 'UP Cebu',
    code: 'UPCEBU',
    portalAddress: 'upcebu.seiskolar.example.test',
    primaryColor: '#7B1113',
    accentColor: '#014421',
    logo: upcebuLogo,
  },
  msc: {
    name: 'Cebu Technological University',
    short: 'CTU',
    code: 'CTU',
    portalAddress: 'ctu.seiskolar.example.test',
    primaryColor: '#B91C1C',
    accentColor: '#F59E0B',
    logo: ctuLogo,
  },
  lpc: {
    name: 'University of San Jose – Recoletos',
    short: 'USJ-R',
    code: 'USJR',
    portalAddress: 'usjr.seiskolar.example.test',
    primaryColor: '#14532D',
    accentColor: '#FACC15',
    logo: usjrLogo,
  },
}

const LOGO_LOOKUP: Record<string, string> = {
  citu: cituLogo,
  'cit-u': cituLogo,
  'cebu institute of technology – university': cituLogo,
  'cebu institute of technology - university': cituLogo,
  lsc: uscLogo,
  usc: uscLogo,
  'university of san carlos': uscLogo,
  'lapu science college': uscLogo,
  siit: upcebuLogo,
  upcebu: upcebuLogo,
  'up cebu': upcebuLogo,
  'university of the philippines cebu': upcebuLogo,
  'san isidro institute of technology': upcebuLogo,
  msc: ctuLogo,
  ctu: ctuLogo,
  'cebu technological university': ctuLogo,
  'mabini state college': ctuLogo,
  lpc: usjrLogo,
  usjr: usjrLogo,
  'usj-r': usjrLogo,
  'university of san jose – recoletos': usjrLogo,
  'university of san jose - recoletos': usjrLogo,
  'university of san jose-recoletos': usjrLogo,
  'liloan polytechnic college': usjrLogo,
}

export function getSchoolLogo(key?: string | null): string | null {
  if (!key) return null
  return LOGO_LOOKUP[key.trim().toLowerCase()] || null
}

// Replaces legacy fictional school names in strings (e.g. proposal targets, term labels,
// or scholar rows loaded from an older Supabase seed) with the real Cebu universities.
const LEGACY_REPLACEMENTS: [RegExp, string][] = [
  [/Lapu Science College/g, 'University of San Carlos'],
  [/San Isidro Institute of Technology/g, 'University of the Philippines Cebu'],
  [/Mabini State College/g, 'Cebu Technological University'],
  [/Liloan Polytechnic College/g, 'University of San Jose – Recoletos'],
]

export function normalizeSchoolText(text?: string | null): string {
  if (!text) return ''
  let out = text
  for (const [pattern, replacement] of LEGACY_REPLACEMENTS) {
    out = out.replace(pattern, replacement)
  }
  return out
}

export function normalizeShortSchoolName(
  schoolName?: string | null,
  schoolId?: string | null,
): string {
  if (schoolId && CEBU_SCHOOLS_BY_ID[schoolId]) {
    return CEBU_SCHOOLS_BY_ID[schoolId].short
  }
  const lower = (schoolName || '').trim().toLowerCase()
  if (lower === 'lapu science college') return 'USC'
  if (lower === 'san isidro institute of technology') return 'UP Cebu'
  if (lower === 'mabini state college') return 'CTU'
  if (lower === 'liloan polytechnic college') return 'USJ-R'
  return normalizeSchoolText(schoolName)
}
