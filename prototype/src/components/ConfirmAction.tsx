// ConfirmAction: a button that asks once before an action that can't be taken back.
// Used for the money and record moments (approve a batch, record a release, send a batch to
// Central Office, decide a proposal, confirm a remittance matches, credit everyone left). The
// dialog restates what will happen in the product's own words, so the person deciding sees
// the consequence at the moment of deciding. Verify, a high-volume action, uses an undo
// toast instead.
//
// By default the button opens the dialog. Pass `open` and `onOpenChange` to control it, for
// example to run a form's checks first and open the dialog only when they pass (the release
// batch's "Send to Central Office").
import React from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'

// Codes a narrow dialog must not break at their hyphens ("2026-09-" / "0412", "CIT-" / "U"
// on a phone): remittance and batch numbers, scholar numbers, offices and school codes.
const UNBREAKABLE =
  /(LDDAP-ADA \d{4}-\d{2}-\d{4}|[A-Z]{1,4}-\d{4}-\d{3}|\d{4}-\d{2}-\d{5}|DOST-[A-Z]+|CIT-U)/g

function keepCodesTogether(text: React.ReactNode): React.ReactNode {
  if (typeof text !== 'string') return text
  // split() with a capturing group puts each matched code at an odd index.
  return text.split(UNBREAKABLE).map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  )
}

export function ConfirmAction({
  children,
  title,
  description,
  confirmLabel,
  onConfirm,
  open,
  onOpenChange,
}: {
  /** The button that opens the confirmation. */
  children: React.ReactElement<{ ref?: React.Ref<HTMLElement> }>
  title: string
  /** What will happen, said plainly: who or what is affected and what they will see. */
  description: React.ReactNode
  confirmLabel: string
  onConfirm: () => void
  /** Optional, with `onOpenChange`: whether the dialog is open. */
  open?: boolean
  /** Optional: called when the button or the dialog asks to open or close. */
  onOpenChange?: (open: boolean) => void
}) {
  // The button that opened the dialog. After a decision it is often gone (a sent batch has
  // no Send button), and focus would then drop to the page body. It moves to the page's
  // content instead, so a keyboard or screen-reader user keeps their place (WCAG 2.4.3).
  const triggerRef = React.useRef<HTMLElement | null>(null)
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogTrigger asChild>
        {React.cloneElement(children, { ref: triggerRef })}
      </AlertDialogTrigger>
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          if (triggerRef.current?.isConnected) return
          event.preventDefault()
          document.getElementById('main-content')?.focus({ preventScroll: true })
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{keepCodesTogether(title)}</AlertDialogTitle>
          <AlertDialogDescription>
            {keepCodesTogether(description)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{confirmLabel}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
