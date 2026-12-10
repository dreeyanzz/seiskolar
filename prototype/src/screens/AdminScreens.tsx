import React, { useMemo, useState } from 'react'
import {
  AlertCircle,
  Download,
  Pencil,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserX,
} from 'lucide-react'
import { useStore } from '../context/StoreContext.jsx'
import {
  FilterChips,
  PageHeader,
  SearchField,
  StatCard,
  StatusBadge,
} from '../components/ui-helpers.tsx'
import { ConfirmAction } from '../components/ConfirmAction.tsx'
import { StaggerGroup } from '../components/MotionPrimitives.tsx'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { Textarea } from '@/components/ui/textarea'

export function AdminStaffAccounts() {
  const { data, createStaffAccount, toggleAccountActive, updateStaffRegion, syncing } =
    useStore()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('Seiskolar2026!')
  const [role, setRole] = useState('Central Office')
  const [region, setRegion] = useState('DOST-VII')
  const [emailErr, setEmailErr] = useState('')
  const [nameErr, setNameErr] = useState('')
  const [passwordErr, setPasswordErr] = useState('')
  const [creating, setCreating] = useState(false)

  // Filter & search
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  // Reassign region modal
  const [editingStaff, setEditingStaff] = useState<any>(null)
  const [nextRegion, setNextRegion] = useState('DOST-VII')

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase()
    return data.staffAccounts.filter((acc: any) => {
      const isActive = acc.active !== false
      if (statusFilter === 'active' && !isActive) return false
      if (statusFilter === 'deactivated' && isActive) return false
      if (
        q &&
        !acc.name.toLowerCase().includes(q) &&
        !(acc.email || '').toLowerCase().includes(q) &&
        !(acc.region || '').toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [data.staffAccounts, search, statusFilter])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const typed = email.trim().toLowerCase()
    const taken = [...data.staffAccounts, ...data.scholars, ...data.coordinators].find(
      (a: any) => (a.email || '').toLowerCase() === typed,
    )
    const nextEmailErr = !typed
      ? 'Enter the email the person signs in with.'
      : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(typed)
        ? 'Enter a valid email address.'
        : taken
          ? `${email.trim()} already has an account (${taken.name}). Use another email.`
          : ''
    const nextNameErr = name.trim() ? '' : 'Enter the full name.'
    const nextPwErr =
      password.trim().length < 8 ? 'Initial password must be at least 8 characters.' : ''
    setEmailErr(nextEmailErr)
    setNameErr(nextNameErr)
    setPasswordErr(nextPwErr)
    if (nextEmailErr || nextNameErr || nextPwErr) {
      document
        .getElementById(
          nextEmailErr ? 'adm-email' : nextNameErr ? 'adm-name' : 'adm-password',
        )
        ?.focus()
      return
    }
    setCreating(true)
    const res = await createStaffAccount({
      email: email.trim(),
      name: name.trim(),
      role,
      region,
      password: password.trim(),
    })
    setCreating(false)
    if (res?.ok) {
      setEmail('')
      setName('')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="System administration"
        title="DOST staff accounts"
        description="Provision, reassign, or revoke access for Regional Office and Central Office staff"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>{filteredStaff.length} staff accounts</CardTitle>
                <CardDescription>
                  Revoked accounts cannot sign in and remain logged in the audit trail.
                </CardDescription>
              </div>
              <FilterChips
                label="Account status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'active', label: 'Active' },
                  { value: 'deactivated', label: 'Deactivated' },
                ]}
              />
            </div>
            <SearchField
              id="adm-staff-search"
              label="Search staff"
              placeholder="Search by name, email, or region"
              value={search}
              onChange={setSearch}
            />
          </CardHeader>
          <CardContent>
            {filteredStaff.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No staff accounts match your filter.
              </p>
            ) : (
              <div className="card-flush overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Staff member</TableHead>
                      <TableHead>Role & region</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredStaff.map((acc: any) => {
                      const isActive = acc.active !== false
                      return (
                        <TableRow key={acc.id || acc.email}>
                          <TableCell>
                            <p className="font-medium">{acc.name}</p>
                            <p className="font-mono text-xs text-muted-foreground">
                              {acc.email}
                            </p>
                          </TableCell>
                          <TableCell>
                            <p className="text-sm">{acc.role}</p>
                            <p className="text-xs text-muted-foreground">{acc.region}</p>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col items-start gap-1">
                              <StatusBadge
                                status={isActive ? 'verified' : 'returned'}
                                label={isActive ? 'Active' : 'Deactivated'}
                              />
                              <span className="text-[11px] text-muted-foreground">
                                {acc.signedIn ? 'Signed in' : 'Never signed in'}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {acc.role === 'Regional Office' && acc.id && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={syncing}
                                  onClick={() => {
                                    setEditingStaff(acc)
                                    setNextRegion(acc.region || 'DOST-VII')
                                  }}
                                >
                                  <Pencil className="mr-1 size-3.5" aria-hidden="true" />
                                  Region
                                </Button>
                              )}
                              {acc.id &&
                                (isActive ? (
                                  <ConfirmAction
                                    title={`Deactivate ${acc.name}?`}
                                    description={`Revokes sign-in access for ${acc.email} immediately. All past audit records stay intact.`}
                                    confirmLabel="Deactivate account"
                                    onConfirm={() =>
                                      toggleAccountActive({
                                        profileId: acc.id,
                                        active: false,
                                        name: acc.name,
                                        email: acc.email,
                                      })
                                    }
                                  >
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      disabled={syncing}
                                    >
                                      <UserX
                                        className="mr-1 size-3.5"
                                        aria-hidden="true"
                                      />
                                      Revoke
                                    </Button>
                                  </ConfirmAction>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="default"
                                    disabled={syncing}
                                    onClick={() =>
                                      toggleAccountActive({
                                        profileId: acc.id,
                                        active: true,
                                        name: acc.name,
                                        email: acc.email,
                                      })
                                    }
                                  >
                                    <UserCheck
                                      className="mr-1 size-3.5"
                                      aria-hidden="true"
                                    />
                                    Reactivate
                                  </Button>
                                ))}
                            </div>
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
            <CardTitle>Provision a staff account</CardTitle>
            <CardDescription>
              Creates a real Supabase login ready to sign in immediately.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit} noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="adm-email">Email</Label>
                <Input
                  type="email"
                  id="adm-email"
                  placeholder="name@example.test"
                  value={email}
                  aria-invalid={emailErr ? true : undefined}
                  aria-describedby={emailErr ? 'adm-email-err' : undefined}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (emailErr) setEmailErr('')
                  }}
                />
                {emailErr && (
                  <p id="adm-email-err" role="alert" className="text-xs text-destructive">
                    {emailErr}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-name">Full name</Label>
                <Input
                  id="adm-name"
                  placeholder="e.g. Noel Fajardo"
                  value={name}
                  aria-invalid={nameErr ? true : undefined}
                  aria-describedby={nameErr ? 'adm-name-err' : undefined}
                  onChange={(e) => {
                    setName(e.target.value)
                    if (nameErr) setNameErr('')
                  }}
                />
                {nameErr && (
                  <p id="adm-name-err" role="alert" className="text-xs text-destructive">
                    {nameErr}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-password">Initial password</Label>
                <Input
                  id="adm-password"
                  type="text"
                  value={password}
                  aria-invalid={passwordErr ? true : undefined}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (passwordErr) setPasswordErr('')
                  }}
                />
                {passwordErr && (
                  <p role="alert" className="text-xs text-destructive">
                    {passwordErr}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <RadioGroup value={role} onValueChange={setRole}>
                  <label className="flex cursor-pointer items-center gap-2 text-sm touch:min-h-11">
                    <RadioGroupItem value="Regional Office" />
                    Regional Office
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-sm touch:min-h-11">
                    <RadioGroupItem value="Central Office" />
                    Central Office
                  </label>
                </RadioGroup>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-reg">Region</Label>
                {role === 'Central Office' ? (
                  <Input
                    id="adm-reg"
                    readOnly
                    className="bg-muted text-muted-foreground"
                    value="Every region, for Central Office"
                  />
                ) : (
                  <Select value={region} onValueChange={setRegion}>
                    <SelectTrigger id="adm-reg" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {data.regions.map((r: any) => (
                        <SelectItem key={r.code} value={`DOST-${r.code}`}>
                          DOST-{r.code} ({r.name})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <p className="text-xs text-muted-foreground">
                  A Regional Office account belongs to one region.
                </p>
              </div>
              <Button type="submit" className="w-full" disabled={creating || syncing}>
                {creating ? 'Creating account…' : 'Create staff account'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={Boolean(editingStaff)}
        onOpenChange={(open) => !open && setEditingStaff(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reassign region</DialogTitle>
            <DialogDescription>
              Change the supervising region for {editingStaff?.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="reassign-region">Supervising region</Label>
            <Select value={nextRegion} onValueChange={setNextRegion}>
              <SelectTrigger id="reassign-region" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {data.regions.map((r: any) => (
                  <SelectItem key={r.code} value={`DOST-${r.code}`}>
                    DOST-{r.code} ({r.name})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingStaff(null)}>
              Cancel
            </Button>
            <Button
              disabled={syncing}
              onClick={async () => {
                if (!editingStaff) return
                const res = await updateStaffRegion({
                  profileId: editingStaff.id,
                  regionCode: nextRegion,
                  name: editingStaff.name,
                  email: editingStaff.email,
                })
                if (res?.ok) setEditingStaff(null)
              }}
            >
              Save region
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function AdminRegions() {
  const { activeRole, data, createRegion, updateRegion, syncing } = useStore()
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [office, setOffice] = useState('')
  const [address, setAddress] = useState('')
  const [runBy, setRunBy] = useState('A DOST Regional Office')
  const [inUseFrom, setInUseFrom] = useState('')
  const [until, setUntil] = useState('')
  const [err, setErr] = useState('')

  const [editing, setEditing] = useState<any>(null)
  const [editOffice, setEditOffice] = useState('')
  const [editAddress, setEditAddress] = useState('')
  const [editInUse, setEditInUse] = useState(true)
  const [editUntil, setEditUntil] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim() || !name.trim() || !office.trim()) {
      setErr('Fill in code, region name, and office name.')
      return
    }
    setErr('')
    const res = await createRegion({
      code: code.trim(),
      name: name.trim(),
      office: office.trim(),
      address: address.trim(),
      runBy,
      inUseFrom,
      until,
    })
    if (res?.ok) {
      setCode('')
      setName('')
      setOffice('')
      setAddress('')
      setInUseFrom('')
      setUntil('')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          activeRole?.id === 'central'
            ? 'DOST-SEI Central Office'
            : 'System administration'
        }
        title="Regions"
        description="Reference data: the regions, and the office that supervises each"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{data.regions.length} regions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="card-flush overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Region</TableHead>
                    <TableHead>Office</TableHead>
                    <TableHead>In use</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.regions.map((r: any) => (
                    <TableRow key={r.code}>
                      <TableCell className="font-mono font-medium">{r.code}</TableCell>
                      <TableCell>
                        <p className="font-medium">{r.name}</p>
                        {r.address && (
                          <p className="text-xs text-muted-foreground">{r.address}</p>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{r.office}</TableCell>
                      <TableCell>
                        <StatusBadge
                          status={r.inUse ? 'ok' : 'off'}
                          label={r.inUse ? 'Yes' : 'Inactive'}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={syncing}
                          onClick={() => {
                            setEditing(r)
                            setEditOffice(r.office)
                            setEditAddress(r.address || '')
                            setEditInUse(Boolean(r.inUse))
                            setEditUntil(r.until || '')
                          }}
                        >
                          <Pencil className="mr-1 size-3.5" aria-hidden="true" />
                          Edit
                        </Button>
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
            <CardTitle>Add a region</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit}>
              {err && (
                <Alert variant="destructive" role="alert">
                  <AlertCircle className="size-4" />
                  <AlertDescription>{err}</AlertDescription>
                </Alert>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-code">Code</Label>
                  <Input
                    placeholder="e.g. VIII"
                    id="reg-code"
                    className="font-mono uppercase"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-name">Name</Label>
                  <Input
                    placeholder="e.g. Eastern Visayas"
                    id="reg-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-office">Office name</Label>
                <Input
                  placeholder="e.g. DOST-VIII Regional Office"
                  id="reg-office"
                  value={office}
                  onChange={(e) => setOffice(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-addr">Office address</Label>
                <Textarea
                  rows={2}
                  id="reg-addr"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Run by</Label>
                <RadioGroup value={runBy} onValueChange={setRunBy}>
                  {['A DOST Regional Office', 'An autonomous ministry'].map((opt) => (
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
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-from">In use from</Label>
                  <Input
                    type="date"
                    id="reg-from"
                    value={inUseFrom}
                    onChange={(e) => setInUseFrom(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-until">Until (optional)</Label>
                  <Input
                    type="date"
                    id="reg-until"
                    value={until}
                    onChange={(e) => setUntil(e.target.value)}
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={syncing}>
                {syncing ? 'Saving…' : 'Save the region'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit region {editing?.code}</DialogTitle>
            <DialogDescription>
              Update supervising office details or active status for {editing?.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-reg-office">Office name</Label>
              <Input
                id="edit-reg-office"
                value={editOffice}
                onChange={(e) => setEditOffice(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-reg-addr">Office address</Label>
              <Textarea
                id="edit-reg-addr"
                rows={2}
                value={editAddress}
                onChange={(e) => setEditAddress(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-reg-until">In use until (optional)</Label>
              <Input
                id="edit-reg-until"
                type="date"
                value={editUntil}
                onChange={(e) => setEditUntil(e.target.value)}
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={editInUse}
                onChange={(e) => setEditInUse(e.target.checked)}
                className="size-4 accent-primary"
              />
              Region is currently active (in use)
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button
              disabled={syncing || !editOffice.trim()}
              onClick={async () => {
                if (!editing) return
                const res = await updateRegion({
                  code: editing.code,
                  office: editOffice.trim(),
                  address: editAddress.trim(),
                  inUse: editInUse,
                  until: editUntil,
                })
                if (res?.ok) setEditing(null)
              }}
            >
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Global append-only Audit Log (NIST SP 800-53 AU-2 / AU-3 & SRS §2.2).
// Accessible to System Administrator and DOST Central Office; read-only and immutable in Postgres.
export function AdminAuditLog() {
  const { data, refreshData, syncing, showToast } = useStore()
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')

  const logs = data.auditLogs || []
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return logs.filter((entry: any) => {
      if (roleFilter !== 'all' && entry.actorRole !== roleFilter) return false
      if (
        q &&
        !entry.actorName.toLowerCase().includes(q) &&
        !entry.action.toLowerCase().includes(q) &&
        !entry.summary.toLowerCase().includes(q) &&
        !(entry.entityId || '').toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [logs, search, roleFilter])

  const exportCsv = () => {
    const headers = [
      'Timestamp (UTC)',
      'Actor',
      'Role',
      'Action',
      'Entity',
      'Entity ID',
      'Summary',
      'Before',
      'After',
    ]
    const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const rows = filtered.map((e: any) =>
      [
        e.occurredAt,
        e.actorName,
        e.actorRole,
        e.action,
        e.entityType,
        e.entityId,
        e.summary,
        e.beforeState,
        e.afterState,
      ]
        .map(esc)
        .join(','),
    )
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `seiskolar-audit-log-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    showToast(`Exported ${filtered.length} audit record(s) to CSV.`)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Compliance & audit trail"
        title="Audit log"
        description="Append-only record of account provisioning, filing reviews, batch approvals, and policy changes"
        actions={
          <>
            <Button variant="outline" disabled={syncing} onClick={() => refreshData()}>
              <RefreshCw
                className={`mr-1.5 size-4 ${syncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </Button>
            <Button onClick={exportCsv} disabled={filtered.length === 0}>
              <Download className="mr-1.5 size-4" aria-hidden="true" />
              Export CSV
            </Button>
          </>
        }
      />

      <StaggerGroup className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Recorded events" value={logs.length} icon={ShieldCheck} />
        <StatCard
          label="Matching current filter"
          value={filtered.length}
          hint={roleFilter === 'all' ? 'All roles' : `Role: ${roleFilter}`}
        />
        <StatCard
          label="Immutability"
          value="Append-only"
          hint="Database trigger blocks updates & deletes"
        />
      </StaggerGroup>

      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SearchField
              id="audit-search"
              label="Search audit events"
              placeholder="Search actor, action, ID, or summary"
              value={search}
              onChange={setSearch}
            />
            <FilterChips
              label="Actor role"
              value={roleFilter}
              onChange={setRoleFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'admin', label: 'Admin' },
                { value: 'central', label: 'Central' },
                { value: 'regional', label: 'Regional' },
                { value: 'coordinator', label: 'Coordinator' },
                { value: 'scholar', label: 'Scholar' },
              ]}
            />
          </div>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No audit events match your filter.
            </p>
          ) : (
            <div className="card-flush overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Actor</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Summary & state diff</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((entry: any) => (
                    <TableRow key={entry.id}>
                      <TableCell className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                        {entry.occurredAt
                          ? new Date(entry.occurredAt).toLocaleString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '—'}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <p className="text-sm font-medium">{entry.actorName}</p>
                        <p className="text-xs text-muted-foreground capitalize">
                          {entry.actorRole}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <span className="inline-flex rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] font-semibold">
                          {entry.action}
                        </span>
                        {entry.entityId && (
                          <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                            {entry.entityId}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <p className="text-sm">{entry.summary}</p>
                        {(entry.beforeState || entry.afterState) && (
                          <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                            {entry.beforeState ? `${entry.beforeState} → ` : ''}
                            {entry.afterState}
                          </p>
                        )}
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
