// Shared Framer Motion presets and variants for the entire SEIskolar webapp.
// Uses GPU-accelerated properties (opacity, transform) and respects OS reduced-motion
// preferences via the root <MotionConfig reducedMotion="user"> and useReducedMotion().
import type { Transition, Variants } from 'framer-motion'

export const EASE_OUT: [number, number, number, number] = [0.2, 0.7, 0.2, 1]
export const EASE_IN: [number, number, number, number] = [0.4, 0, 1, 1]
export const EASE_IN_OUT: [number, number, number, number] = [0.25, 0.1, 0.25, 1]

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

// Shared-layout pill/indicator spring (sidebar nav highlight, tabs, filter chips, viewport switcher).
export const SPRING_PILL: Transition = {
  type: 'spring',
  stiffness: 460,
  damping: 34,
  mass: 0.75,
}

export const SPRING_BOUNCY: Transition = {
  type: 'spring',
  stiffness: 500,
  damping: 24,
}

export const TWEEN_SMOOTH: Transition = {
  type: 'tween',
  duration: 0.26,
  ease: EASE_OUT,
}

export const TWEEN_SNAPPY: Transition = {
  type: 'tween',
  duration: 0.16,
  ease: EASE_IN_OUT,
}

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.12,
} as const

// Route / screen entrance and exit transitions (GPU-accelerated opacity + translateY only).
export const pageTransitionVariants: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.28,
      ease: EASE_OUT,
    },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: {
      duration: 0.15,
      ease: EASE_IN,
    },
  },
}

export const pageReducedVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.16 } },
  exit: { opacity: 0, transition: { duration: 0.1 } },
}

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
      staggerChildren: 0.055,
      delayChildren: 0.02,
    },
  },
}

export const listContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.02,
    },
  },
}

export const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.36,
      ease: EASE_OUT,
    },
  },
}

export const listItemVariants: Variants = {
  hidden: { opacity: 0, x: -10 },
  visible: {
    opacity: 1,
    x: 0,
    transition: SPRING_GENTLE,
  },
}

export const scaleInVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: SPRING_GENTLE,
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    transition: { duration: 0.14, ease: EASE_IN },
  },
}

export const disclosureVariants: Variants = {
  collapsed: {
    height: 0,
    opacity: 0,
    transition: { duration: 0.2, ease: EASE_OUT },
  },
  expanded: {
    height: 'auto',
    opacity: 1,
    transition: { duration: 0.26, ease: EASE_OUT },
  },
}

export const tabPanelVariants: Variants = {
  initial: { opacity: 0, y: 6 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: EASE_OUT },
  },
}
