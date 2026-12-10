// Typed Supabase Postgres & Storage data-access layer for SEIskolar.
// Maps snake_case Postgres tables cleanly to the app's camelCase domain objects,
// writes append-only audit_logs entries, and surfaces friendly error messages.
import { supabase, friendlyError } from './supabase.ts'
import {
  CEBU_SCHOOLS_BY_ID,
  normalizeSchoolText,
  normalizeShortSchoolName,
} from './schoolLogos.ts'

export interface UserProfile {
  id: string
  email: string
  fullName: string
  role: 'scholar' | 'coordinator' | 'regional' | 'central' | 'admin' | 'unassigned'
  regionCode: string
  schoolId: string | null
  phone: string
  active: boolean
  signedIn: boolean
}

function mapRegion(r: any) {
  return {
    code: r.code,
    name: r.name,
    office: r.office,
    address: r.address || '',
    runBy: r.run_by || 'A DOST Regional Office',
    inUseFrom: r.in_use_from || '',
    until: r.until || '',
    inUse: Boolean(r.in_use),
  }
}

function mapSchool(s: any) {
  const real = CEBU_SCHOOLS_BY_ID[s.id]
  return {
    id: s.id,
    name: real ? real.name : normalizeSchoolText(s.name),
    short: real ? real.short : normalizeShortSchoolName(s.short, s.id),
    code: real ? real.code : s.code,
    region: s.region,
    portalAddress: real ? real.portalAddress : s.portal_address || '',
    coordinator: s.coordinator || '',
    scholarsCount: s.scholars_count ?? 0,
    clearedCount: s.cleared_count ?? 0,
    notYetVerifiedCount: s.not_yet_verified_count ?? 0,
    oldestNotFiledDays: s.oldest_not_filed_days,
    primaryColor: s.primary_color || real?.primaryColor || '#16365c',
    accentColor: s.accent_color || real?.accentColor || '#f2b705',
    logoUrl: s.logo_url || '',
    gradingLowest: s.grading_lowest || '1.00',
    gradingHighest: s.grading_highest || '5.00',
    higherIsBetter: Boolean(s.higher_is_better),
    passingGrade: s.passing_grade || '3.00',
    threshold: s.threshold || '',
  }
}

function mapTerm(t: any) {
  return {
    id: t.id,
    schoolId: t.school_id,
    name: t.name,
    type: t.type,
    dates: t.dates || '',
    filingOpens: t.filing_opens || '',
    addedLabel: normalizeSchoolText(t.added_label || ''),
    deadline: t.deadline || '',
    deadlineShort: t.deadline_short || 'Not set yet',
    daysLeftText: t.days_left_text || '',
    checklist: t.checklist || {
      reg: { enabled: false, mandatory: true },
      grades: { enabled: false, mandatory: true },
    },
  }
}

function mapScholar(s: any) {
  return {
    id: s.id,
    profileId: s.profile_id || null,
    name: s.name,
    email: s.email,
    scholarNumber: s.scholar_number,
    schoolId: s.school_id,
    school: normalizeShortSchoolName(s.school, s.school_id),
    awardYear: s.award_year,
    yearLevel: s.year_level,
    programme: s.programme,
    scholarshipType: s.scholarship_type,
    signedIn: Boolean(s.signed_in),
    cleared: Boolean(s.cleared),
    active: s.active !== false,
  }
}

function mapFiling(f: any) {
  return {
    id: f.id,
    scholarId: f.scholar_id,
    scholarName: f.scholar_name,
    scholarNumber: f.scholar_number,
    schoolId: f.school_id,
    schoolName: normalizeShortSchoolName(f.school_name, f.school_id),
    term: f.term,
    requirementKey: f.requirement_key,
    mandatory: Boolean(f.mandatory),
    state: f.state,
    claimedBy: f.claimed_by || '',
    filedDate: f.filed_date || '',
    verifiedDate: f.verified_date || '',
    deadlineLabel: f.deadline_label || '',
    cleared: Boolean(f.cleared),
    docKind: f.doc_kind || 'registration',
    fileName: f.file_name || '',
    fileSize: f.file_size || '',
    storagePath: f.storage_path || '',
    returnReason: f.return_reason || '',
    returnRemarks: f.return_remarks || '',
    returnDate: f.return_date || '',
    returnDateShort: f.return_date_short || '',
    gradeLines: Array.isArray(f.grade_lines) ? f.grade_lines : [],
    versions: Array.isArray(f.versions) ? f.versions : [],
    history: Array.isArray(f.history) ? f.history : [],
  }
}

function mapBatch(b: any) {
  return {
    id: b.id,
    region: b.region,
    term: b.term,
    startedMeta: b.started_meta || '',
    sentDate: b.sent_date || '',
    approvedDate: b.approved_date || '',
    approvedBy: b.approved_by || '',
    releasedDate: b.released_date || '',
    status: b.status,
    totalCount: b.total_count ?? 0,
    benefits: Array.isArray(b.benefits) ? b.benefits : [],
    returnReason: b.return_reason || '',
    scholars: Array.isArray(b.scholars)
      ? b.scholars.map((s: any) => ({
          ...s,
          school: normalizeShortSchoolName(s.school),
        }))
      : [],
    takenOff: Array.isArray(b.taken_off)
      ? b.taken_off.map((t: any) => ({
          ...t,
          school: normalizeShortSchoolName(t.school),
        }))
      : [],
  }
}

function mapRemittance(r: any) {
  return {
    id: r.id,
    number: r.number,
    schoolId: r.school_id,
    schoolName: normalizeShortSchoolName(r.school_name, r.school_id),
    term: r.term,
    sentDate: r.sent_date || '',
    amount: r.amount || '',
    scholarCount: r.scholar_count ?? 0,
    proofLabel: r.proof_label || '',
    status: r.status,
    disputeDate: r.dispute_date || '',
    disputeReason: r.dispute_reason || '',
    scholars: Array.isArray(r.scholars) ? r.scholars : [],
    creditedTotalBase: r.credited_total_base ?? 0,
  }
}

function mapProposal(p: any) {
  return {
    id: p.id,
    title: normalizeSchoolText(p.title),
    region: p.region,
    proposedBy: p.proposed_by,
    sentDate: p.sent_date || '',
    kind: p.kind,
    target: normalizeSchoolText(p.target),
    change: p.change,
    reason: p.reason,
    status: p.status,
    decisionReason: p.decision_reason || '',
    decisionDate: p.decision_date || '',
  }
}

function mapProfile(p: any): UserProfile {
  return {
    id: p.id,
    email: p.email,
    fullName: p.full_name,
    role: p.role,
    regionCode: p.region_code || '',
    schoolId: p.school_id || null,
    phone: p.phone || '',
    active: p.active !== false,
    signedIn: Boolean(p.signed_in),
  }
}

function mapAuditLog(a: any) {
  return {
    id: a.id,
    occurredAt: a.occurred_at,
    actorId: a.actor_id,
    actorName: a.actor_name,
    actorRole: a.actor_role,
    action: a.action,
    entityType: a.entity_type,
    entityId: a.entity_id || '',
    summary: a.summary,
    beforeState: a.before_state || '',
    afterState: a.after_state || '',
  }
}

export async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw new Error(friendlyError(error))
  return data ? mapProfile(data) : null
}

export async function markProfileSignedIn(userId: string) {
  if (!supabase) return
  await supabase
    .from('profiles')
    .update({ signed_in: true, last_sign_in_at: new Date().toISOString() })
    .eq('id', userId)
}

export async function fetchWorkspaceData(role: string) {
  if (!supabase) throw new Error('Supabase is not configured.')

  const [
    regionsRes,
    schoolsRes,
    reqNamesRes,
    termsRes,
    scholarsRes,
    filingsRes,
    batchesRes,
    remittancesRes,
    benefitsRes,
    benefitRulesRes,
    overridesRes,
    proposalsRes,
    transfersRes,
    profilesRes,
    auditRes,
  ] = await Promise.all([
    supabase.from('regions').select('*').order('code'),
    supabase.from('schools').select('*').order('name'),
    supabase.from('requirement_names').select('*'),
    supabase.from('terms').select('*').order('id', { ascending: false }),
    supabase.from('scholars').select('*').order('created_at', { ascending: false }),
    supabase.from('filings').select('*').order('created_at', { ascending: true }),
    supabase
      .from('release_batches')
      .select('*')
      .order('created_at', { ascending: false }),
    supabase.from('remittances').select('*').order('created_at', { ascending: false }),
    supabase.from('benefits').select('*').order('id'),
    supabase.from('benefit_rules').select('*').order('created_at', { ascending: false }),
    supabase.from('scholar_benefit_overrides').select('*').limit(1),
    role === 'regional' || role === 'central' || role === 'admin'
      ? supabase.from('proposals').select('*').order('created_at', { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    role === 'regional' || role === 'central' || role === 'admin'
      ? supabase.from('transfers').select('*').order('created_at', { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    supabase.from('profiles').select('*').order('full_name'),
    role === 'regional' || role === 'central' || role === 'admin'
      ? supabase
          .from('audit_logs')
          .select('*')
          .order('occurred_at', { ascending: false })
          .limit(150)
      : Promise.resolve({ data: [], error: null }),
  ])

  const firstErr = [
    regionsRes.error,
    schoolsRes.error,
    reqNamesRes.error,
    termsRes.error,
    scholarsRes.error,
    filingsRes.error,
    batchesRes.error,
    remittancesRes.error,
    benefitsRes.error,
    benefitRulesRes.error,
    overridesRes.error,
    proposalsRes.error,
    transfersRes.error,
    profilesRes.error,
    auditRes.error,
  ].find(Boolean)

  if (firstErr) {
    throw new Error(
      friendlyError(firstErr, 'Failed to load workspace data from Supabase.'),
    )
  }

  const schools = (schoolsRes.data || []).map(mapSchool)
  const schoolById = Object.fromEntries(schools.map((s: any) => [s.id, s]))

  const reqNamesMap: Record<string, any> = {}
  for (const r of reqNamesRes.data || []) {
    reqNamesMap[r.key] = {
      key: r.key,
      dostName: r.dost_name,
      schoolName: r.school_name,
      instructions: r.instructions || '',
    }
  }
  if (!reqNamesMap.reg) {
    reqNamesMap.reg = {
      key: 'reg',
      dostName: 'Registration Form',
      schoolName: 'Study Load',
      instructions: '',
    }
  }
  if (!reqNamesMap.grades) {
    reqNamesMap.grades = {
      key: 'grades',
      dostName: 'Certified Report of Grades',
      schoolName: 'Certified True Copy of Grades',
      instructions: '',
    }
  }

  const allProfiles = (profilesRes.data || []).map(mapProfile)

  const coordinators = allProfiles
    .filter((p: UserProfile) => p.role === 'coordinator')
    .map((p: UserProfile) => ({
      id: p.id,
      name: p.fullName,
      email: p.email,
      schoolId: p.schoolId || '',
      school: (p.schoolId && schoolById[p.schoolId]?.short) || p.schoolId || '',
      signedIn: p.signedIn,
      active: p.active,
    }))

  const staffAccounts = allProfiles
    .filter((p: UserProfile) => p.role === 'regional' || p.role === 'central')
    .map((p: UserProfile) => ({
      id: p.id,
      name: p.fullName,
      email: p.email,
      role: p.role === 'central' ? 'Central Office' : 'Regional Office',
      roleCode: p.role,
      region: p.role === 'central' ? 'Every region' : p.regionCode || 'DOST-VII',
      signedIn: p.signedIn,
      active: p.active,
    }))

  const ovRow = (overridesRes.data || [])[0]
  const scholarBenefits = ovRow
    ? {
        id: ovRow.id,
        scholarName: ovRow.scholar_name,
        meta: ovRow.meta || '',
        fromRule: Array.isArray(ovRow.from_rule) ? ovRow.from_rule : [],
        overrides: Array.isArray(ovRow.overrides) ? ovRow.overrides : [],
      }
    : {
        id: 's-nico',
        scholarName: 'Nico Villamor',
        meta: 'CIT-U · 2023-07-00018 · award year 2023 · RA 7687',
        fromRule: [],
        overrides: [],
      }

  return {
    regions: (regionsRes.data || []).map(mapRegion),
    schools,
    requirementNames: reqNamesMap,
    terms: (termsRes.data || []).map(mapTerm),
    scholars: (scholarsRes.data || []).map(mapScholar),
    filings: (filingsRes.data || []).map(mapFiling),
    releaseBatches: (batchesRes.data || []).map(mapBatch),
    remittances: (remittancesRes.data || []).map(mapRemittance),
    benefits: (benefitsRes.data || []).map((b: any) => ({
      id: b.id,
      name: b.name,
      ceiling: b.ceiling,
      frequency: b.frequency,
      basis: b.basis,
    })),
    benefitRules: (benefitRulesRes.data || []).map((r: any) => ({
      id: r.id,
      title: r.title,
      summary: r.summary,
    })),
    scholarBenefits,
    proposals: (proposalsRes.data || []).map(mapProposal),
    transfers: (transfersRes.data || []).map((t: any) => ({
      id: t.id,
      scholar: t.scholar,
      detail: t.detail,
    })),
    coordinators,
    staffAccounts,
    profiles: allProfiles,
    auditLogs: (auditRes.data || []).map(mapAuditLog),
  }
}

export async function logAudit(entry: {
  actorId?: string | null
  actorName: string
  actorRole: string
  action: string
  entityType: string
  entityId?: string
  summary: string
  beforeState?: string
  afterState?: string
}) {
  if (!supabase) return null
  const occurredAt = new Date().toISOString()
  // Omit .select() so non-admin roles (scholar, coordinator, regional) can append
  // audit entries without triggering SELECT RLS checks on audit_logs.
  const { error } = await supabase.from('audit_logs').insert({
    actor_id: entry.actorId || null,
    actor_name: entry.actorName,
    actor_role: entry.actorRole,
    action: entry.action,
    entity_type: entry.entityType,
    entity_id: entry.entityId || '',
    summary: entry.summary,
    before_state: entry.beforeState || '',
    after_state: entry.afterState || '',
    occurred_at: occurredAt,
  })
  if (error) {
    console.warn('[audit_logs] failed to record entry:', error.message)
    return null
  }
  return {
    id: `local-${Date.now()}`,
    occurredAt,
    actorId: entry.actorId || null,
    actorName: entry.actorName,
    actorRole: entry.actorRole,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId || '',
    summary: entry.summary,
    beforeState: entry.beforeState || '',
    afterState: entry.afterState || '',
  }
}

export async function uploadSubmissionFile({
  schoolId,
  scholarId,
  filingId,
  version,
  file,
}: {
  schoolId: string
  scholarId: string
  filingId: string
  version: number
  file: File
}): Promise<string> {
  if (!supabase) throw new Error('Supabase storage is not configured.')
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const path = `${schoolId}/${scholarId}/${filingId}-v${version}-${Date.now()}-${safeName}`
  const { error } = await supabase.storage.from('submissions').upload(path, file, {
    upsert: false,
    contentType: file.type || undefined,
  })
  if (error)
    throw new Error(
      friendlyError(
        error,
        'File upload failed. Check file size (max 10 MB) and format (PDF/JPG/PNG).',
      ),
    )
  return path
}

export async function getSubmissionSignedUrl(
  storagePath: string,
): Promise<string | null> {
  if (!supabase || !storagePath) return null
  const { data, error } = await supabase.storage
    .from('submissions')
    .createSignedUrl(storagePath, 3600)
  if (error) return null
  return data?.signedUrl || null
}

export async function uploadSchoolLogoFile({
  schoolId,
  file,
}: {
  schoolId: string
  file: File
}): Promise<string> {
  if (!supabase) throw new Error('Supabase storage is not configured.')
  const rawExt = (file.name.split('.').pop() || 'png').toLowerCase()
  const ext = ['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(rawExt) ? rawExt : 'png'
  const path = `${schoolId}-${Date.now()}.${ext}`
  const { error } = await supabase.storage.from('school-logos').upload(path, file, {
    upsert: true,
    contentType: file.type || undefined,
    cacheControl: '3600',
  })
  if (error) {
    throw new Error(
      friendlyError(
        error,
        'Logo upload failed. Check file size (max 5 MB) and format (PNG/JPG/WebP/SVG).',
      ),
    )
  }
  const { data } = supabase.storage.from('school-logos').getPublicUrl(path)
  return data.publicUrl
}
