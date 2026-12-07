// Shared Framer Motion presets for the SEIskolar prototype landing page.
// Uses GPU-accelerated properties (opacity, transform) and respects OS reduced-motion
// preferences via <MotionConfig reducedMotion="user">.
import type { Transition, Variants } from 'framer-motion'

export const EASE_OUT: [number, number, number, number] = [0.2, 0.7, 0.2, 1]

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 30,
  mass: 0.75,
}

export const SPRING_GENTLE: Transition = {
  type: 'spring',
  stiffness: 280,
  damping: 26,
}

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.12,
} as const

export const heroContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.02,
    },
  },
}

export const staggerContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.06,
    },
  },
}

export const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.42,
      ease: EASE_OUT,
    },
  },
}

export const disclosureVariants: Variants = {
  collapsed: {
    height: 0,
    opacity: 0,
    transition: { duration: 0.22, ease: EASE_OUT },
  },
  expanded: {
    height: 'auto',
    opacity: 1,
    transition: { duration: 0.28, ease: EASE_OUT },
  },
}
