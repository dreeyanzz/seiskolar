'use client'

import * as React from 'react'
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'
import { Tabs as TabsPrimitive } from 'radix-ui'
import { SPRING_PILL, tabPanelVariants } from '../../lib/motion.ts'

type TabsContextValue = {
  activeValue?: string
  tabsId: string
  orientation: 'horizontal' | 'vertical'
}

const TabsMotionContext = React.createContext<TabsContextValue | null>(null)
const TabsListVariantContext = React.createContext<'default' | 'line'>('default')

function Tabs({
  className,
  orientation = 'horizontal',
  value,
  defaultValue,
  onValueChange,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  const tabsId = React.useId()
  const [internalValue, setInternalValue] = React.useState<string | undefined>(
    defaultValue,
  )
  const activeValue = value !== undefined ? value : internalValue

  const handleValueChange = React.useCallback(
    (next: string) => {
      if (value === undefined) setInternalValue(next)
      onValueChange?.(next)
    },
    [value, onValueChange],
  )

  return (
    <TabsMotionContext.Provider value={{ activeValue, tabsId, orientation }}>
      <TabsPrimitive.Root
        data-slot="tabs"
        data-orientation={orientation}
        orientation={orientation}
        value={value}
        defaultValue={defaultValue}
        onValueChange={handleValueChange}
        className={cn('group/tabs flex gap-2 data-horizontal:flex-col', className)}
        {...props}
      />
    </TabsMotionContext.Provider>
  )
}

const tabsListVariants = cva(
  'group/tabs-list inline-flex w-fit items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-horizontal/tabs:h-8 touch:min-h-[50px] group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col data-[variant=line]:rounded-none',
  {
    variants: {
      variant: {
        default: 'bg-muted',
        line: 'gap-1 bg-transparent',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

function TabsList({
  className,
  variant = 'default',
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> &
  VariantProps<typeof tabsListVariants>) {
  const ctx = React.useContext(TabsMotionContext)
  const resolvedVariant = variant ?? 'default'
  return (
    <TabsListVariantContext.Provider value={resolvedVariant}>
      <LayoutGroup id={ctx?.tabsId ?? 'tabs'}>
        <TabsPrimitive.List
          data-slot="tabs-list"
          data-variant={resolvedVariant}
          className={cn(tabsListVariants({ variant: resolvedVariant }), className)}
          {...props}
        />
      </LayoutGroup>
    </TabsListVariantContext.Provider>
  )
}

function TabsTrigger({
  className,
  value,
  children,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  const ctx = React.useContext(TabsMotionContext)
  const variant = React.useContext(TabsListVariantContext)
  const isActive = ctx?.activeValue !== undefined && ctx.activeValue === value
  const isVertical = ctx?.orientation === 'vertical'

  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      value={value}
      className={cn(
        "relative isolate inline-flex h-[calc(100%-1px)] touch:min-h-11 flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-2.5 py-0.5 text-sm font-medium whitespace-nowrap text-foreground/60 transition-[color,box-shadow] group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 dark:text-muted-foreground dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        'data-active:text-foreground dark:data-active:text-foreground',
        // Fallback styling when activeValue is not tracked in context (should rarely occur).
        !ctx?.activeValue &&
          variant === 'default' &&
          'data-active:bg-background data-active:shadow-sm dark:data-active:border-input dark:data-active:bg-input/30',
        className,
      )}
      {...props}
    >
      {isActive && variant === 'default' && (
        <motion.span
          layoutId={`${ctx.tabsId}-pill`}
          transition={SPRING_PILL}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 rounded-md bg-background shadow-sm dark:border dark:border-input dark:bg-input/30"
        />
      )}
      {isActive && variant === 'line' && (
        <motion.span
          layoutId={`${ctx.tabsId}-line`}
          transition={SPRING_PILL}
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute bg-foreground',
            isVertical ? 'inset-y-0 -right-1 w-0.5' : 'inset-x-0 bottom-0 h-0.5',
          )}
        />
      )}
      {children}
    </TabsPrimitive.Trigger>
  )
}

function TabsContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  const reduced = useReducedMotion()
  return (
    <TabsPrimitive.Content asChild data-slot="tabs-content" {...props}>
      <motion.div
        variants={reduced ? undefined : tabPanelVariants}
        initial={reduced ? false : 'initial'}
        animate="animate"
        className={cn('flex-1 text-sm outline-none', className)}
      >
        {children}
      </motion.div>
    </TabsPrimitive.Content>
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
