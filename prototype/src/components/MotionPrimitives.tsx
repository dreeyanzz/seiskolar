// Reusable Framer Motion building blocks used across SEIskolar's public and portal screens.
// Every component uses GPU-accelerated transforms/opacity and respects reduced motion.
import React from 'react'
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type HTMLMotionProps,
  type Variants,
} from 'framer-motion'
import { cn } from 'cn'
import {
  EASE_OUT,
  SPRING_GENTLE,
  disclosureVariants,
  fadeUpVariants,
  listContainerVariants,
  listItemVariants,
  pageReducedVariants,
  pageTransitionVariants,
  staggerContainerVariants,
} from '../lib/motion.ts'

const CONTAINER_ANIMATIONS: Record<string, Variants> = {
  fadeIn: {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
  },
  fadeInUp: {
    hidden: { opacity: 0, y: 14 },
    visible: { opacity: 1, y: 0 },
  },
  fadeInDown: {
    hidden: { opacity: 0, y: -14 },
    visible: { opacity: 1, y: 0 },
  },
  scaleIn: {
    hidden: { opacity: 0, scale: 0.95 },
    visible: { opacity: 1, scale: 1 },
  },
  slideInLeft: {
    hidden: { opacity: 0, x: -20 },
    visible: { opacity: 1, x: 0 },
  },
  slideInRight: {
    hidden: { opacity: 0, x: 20 },
    visible: { opacity: 1, x: 0 },
  },
}

export function AnimatedContainer({
  children,
  animation = 'fadeInUp',
  delay = 0,
  duration = 0.34,
  className,
}: {
  children: React.ReactNode
  animation?: keyof typeof CONTAINER_ANIMATIONS
  delay?: number
  duration?: number
  className?: string
}) {
  const reduced = useReducedMotion()
  const variant = reduced ? CONTAINER_ANIMATIONS.fadeIn : CONTAINER_ANIMATIONS[animation]
  return (
    <motion.div
      variants={variant}
      initial="hidden"
      animate="visible"
      transition={{ duration: reduced ? 0.14 : duration, delay: reduced ? 0 : delay, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function MotionPage({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      variants={reduced ? pageReducedVariants : pageTransitionVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function StaggerGroup({
  children,
  className,
  ...props
}: Omit<HTMLMotionProps<'div'>, 'variants' | 'initial' | 'animate'>) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      variants={reduced ? undefined : staggerContainerVariants}
      initial={reduced ? false : 'hidden'}
      animate="visible"
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({
  children,
  className,
  ...props
}: Omit<HTMLMotionProps<'div'>, 'variants'>) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      variants={reduced ? undefined : fadeUpVariants}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  )
}

export function MotionList({
  children,
  className,
  ...props
}: Omit<HTMLMotionProps<'ul'>, 'variants' | 'initial' | 'animate'>) {
  const reduced = useReducedMotion()
  return (
    <motion.ul
      variants={reduced ? undefined : listContainerVariants}
      initial={reduced ? false : 'hidden'}
      animate="visible"
      className={className}
      {...props}
    >
      {children}
    </motion.ul>
  )
}

export function MotionListItem({
  children,
  className,
  ...props
}: Omit<HTMLMotionProps<'li'>, 'variants'>) {
  const reduced = useReducedMotion()
  return (
    <motion.li
      variants={reduced ? undefined : listItemVariants}
      className={className}
      {...props}
    >
      {children}
    </motion.li>
  )
}

export function MotionDisclosure({
  open,
  id,
  className,
  children,
}: {
  open: boolean
  id?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          id={id}
          key={id || 'disclosure'}
          variants={disclosureVariants}
          initial="collapsed"
          animate="expanded"
          exit="collapsed"
          className={cn('overflow-hidden', className)}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function MotionSpringCard({
  children,
  className,
  lift = true,
  ...props
}: HTMLMotionProps<'div'> & { lift?: boolean }) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      variants={reduced ? undefined : fadeUpVariants}
      whileHover={lift && !reduced ? { y: -3 } : undefined}
      transition={SPRING_GENTLE}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  )
}
