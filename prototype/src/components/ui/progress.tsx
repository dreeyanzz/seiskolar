import * as React from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from 'cn'
import { Progress as ProgressPrimitive } from 'radix-ui'
import { SPRING_GENTLE } from '../../lib/motion.ts'

function Progress({
  className,
  value,
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root>) {
  const reduced = useReducedMotion()
  const clamped = Math.max(0, Math.min(100, value || 0))
  return (
    // value goes to the Root too, so the bar reports aria-valuenow; without it Radix marks
    // the bar indeterminate and a screen reader hears no number.
    <ProgressPrimitive.Root
      data-slot="progress"
      value={value}
      className={cn(
        'relative flex h-1 w-full items-center overflow-x-hidden rounded-full bg-muted',
        className,
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator asChild data-slot="progress-indicator">
        <motion.div
          className="size-full flex-1 bg-primary-text"
          initial={false}
          animate={{ x: `-${100 - clamped}%` }}
          transition={reduced ? { duration: 0 } : SPRING_GENTLE}
        />
      </ProgressPrimitive.Indicator>
    </ProgressPrimitive.Root>
  )
}

export { Progress }
