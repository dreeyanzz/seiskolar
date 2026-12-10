import * as React from 'react'
import { cn } from 'cn'

const PRIMARY_HEADER_RE =
  /^(scholar|name|school|batch|region|term|staff|account|benefit|user|actor)$/i
const STATUS_HEADER_RE = /^(status|term status|state|state before|deadline)$/i
const ACTION_HEADER_RE = /^actions?$/i

function syncTableMobileLabels(table: HTMLTableElement) {
  const headerCells = Array.from(table.querySelectorAll('thead tr:first-child th'))
  if (headerCells.length === 0) return
  const labels = headerCells.map((th) => (th.textContent || '').trim())
  const preferredPrimaryIdx = labels.findIndex((l) => PRIMARY_HEADER_RE.test(l))
  const primaryIdx = preferredPrimaryIdx >= 0 ? preferredPrimaryIdx : 0

  const bodyRows = table.querySelectorAll('tbody > tr')
  bodyRows.forEach((tr) => {
    const cells = Array.from(tr.children).filter(
      (el): el is HTMLTableCellElement => el.tagName === 'TD',
    )
    if (cells.length === 1 && cells[0].colSpan > 1) {
      tr.setAttribute('data-mobile-span', 'true')
      return
    }
    tr.removeAttribute('data-mobile-span')

    cells.forEach((td, idx) => {
      const label = labels[idx] ?? ''
      if (!td.hasAttribute('data-label')) {
        td.setAttribute('data-label', label)
      }
      if (!td.hasAttribute('data-mobile-role')) {
        let role: 'primary' | 'status' | 'action' | 'detail' = 'detail'
        if (idx === primaryIdx) {
          role = 'primary'
        } else if (STATUS_HEADER_RE.test(label)) {
          role = 'status'
        } else if (
          (!label || ACTION_HEADER_RE.test(label)) &&
          Boolean(td.querySelector('button, a'))
        ) {
          role = 'action'
        }
        td.setAttribute('data-mobile-role', role)
      }
      if (td.getAttribute('data-mobile-role') === 'detail' && td.children.length > 1) {
        td.setAttribute('data-mobile-stack', 'true')
      } else {
        td.removeAttribute('data-mobile-stack')
      }
    })
  })
}

function Table({ className, ...props }: React.ComponentProps<'table'>) {
  const tableRef = React.useRef<HTMLTableElement>(null)

  React.useLayoutEffect(() => {
    const table = tableRef.current
    if (!table) return
    syncTableMobileLabels(table)
    const observer = new MutationObserver(() => syncTableMobileLabels(table))
    observer.observe(table, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [])

  return (
    <div data-slot="table-container" className="relative w-full overflow-x-auto">
      <table
        ref={tableRef}
        data-slot="table"
        className={cn('w-full caption-bottom text-sm', className)}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<'thead'>) {
  return (
    <thead
      data-slot="table-header"
      className={cn('[&_tr]:border-b', className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<'tbody'>) {
  return (
    <tbody
      data-slot="table-body"
      className={cn('[&_tr:last-child]:border-0', className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<'tfoot'>) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn('border-t bg-muted/50 font-medium [&>tr]:last:border-b-0', className)}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<'tr'>) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        'border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted',
        className,
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<'th'>) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        'h-10 px-3 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0',
        className,
      )}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: React.ComponentProps<'td'>) {
  return (
    <td
      data-slot="table-cell"
      className={cn('px-3 py-2.5 align-middle [&:has([role=checkbox])]:pr-0', className)}
      {...props}
    />
  )
}

function TableCaption({ className, ...props }: React.ComponentProps<'caption'>) {
  return (
    <caption
      data-slot="table-caption"
      className={cn('mt-4 text-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}
