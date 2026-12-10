import * as React from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from 'cn'
import { fadeUpVariants } from '../../lib/motion.ts'

function Card({
  className,
  size = 'default',
  ...props
}: React.ComponentProps<'div'> & { size?: 'default' | 'sm' }) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      data-slot="card"
      data-size={size}
      variants={reduced ? undefined : fadeUpVariants}
      className={cn(
        // Spark's card, in the homepage's colours: 24px corners, 20px padding, flat. In light
        // mode a white card on the pale blue page with only a very faint shadow (Spark draws
        // no border); in dark mode the homepage's dark panel colour with a faint edge.
        'group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-2xl bg-card py-(--card-spacing) text-sm text-card-foreground shadow-[0_8px_24px_rgb(0_0_0/0.05)] [--card-spacing:--spacing(5)] has-data-[slot=card-footer]:pb-0 has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(4)] data-[size=sm]:has-data-[slot=card-footer]:pb-0 dark:shadow-none dark:ring-1 dark:ring-white/6 *:[img:first-child]:rounded-t-2xl *:[img:last-child]:rounded-b-2xl',
        className,
      )}
      {...(props as any)}
    />
  )
}

function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        'group/card-header @container/card-header grid auto-rows-min items-start gap-1 rounded-t-2xl px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-(--card-spacing)',
        className,
      )}
      {...props}
    />
  )
}

// A card's title heads its section, so it renders an h2: each screen then reads as one h1
// (the page header) with an h2 per card, and a screen reader can list and jump between them
// (WCAG 1.3.1 and 2.4.6). A title that wraps its own heading keeps a plain div, so headings
// never nest: "Account not ready" and "Nothing to show" put their page's h1 there.
function CardTitle({ className, children, ...props }: React.ComponentProps<'h2'>) {
  const wrapsHeading =
    React.isValidElement(children) &&
    typeof children.type === 'string' &&
    /^h[1-6]$/.test(children.type)
  const Comp = wrapsHeading ? 'div' : 'h2'
  return (
    <Comp
      data-slot="card-title"
      className={cn(
        'font-heading text-base leading-snug font-bold tracking-[-0.015em] group-data-[size=sm]/card:text-sm',
        className,
      )}
      {...props}
    >
      {children}
    </Comp>
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-description"
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

function CardAction({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        'col-start-2 row-span-2 row-start-1 self-start justify-self-end',
        className,
      )}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-content"
      className={cn('px-(--card-spacing)', className)}
      {...props}
    />
  )
}

function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        'flex items-center rounded-b-2xl border-t bg-muted/50 p-(--card-spacing)',
        className,
      )}
      {...props}
    />
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
}
