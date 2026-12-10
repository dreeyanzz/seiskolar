// Screen-size switcher for the whole prototype (Phone 360px, Tablet 768px, Desktop).
//
// Desktop renders the prototype directly in the main window with a compact floating pill
// at the bottom center. Phone (360 × 800, matching scripts/render.mjs and SRS NFR-ACC-001)
// and Tablet (768 × 1024) render the prototype inside a same-origin iframe so every CSS
// media query, Tailwind breakpoint, touch target rule (@custom-variant touch), sticky
// header, drawer and 100vh layout responds natively to the chosen viewport width.
//
// Because the iframe shares localStorage with the parent window, signed-in role, edited
// demo data and light/dark theme stay in sync automatically. The iframe mirrors its hash
// and document title back to the parent via postMessage, and switching between Phone and
// Tablet resizes the same live iframe without reloading it.
import React, { useEffect, useLayoutEffect, useState } from 'react'
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
  useReducedMotion,
} from 'framer-motion'
import { Monitor, Smartphone, Tablet } from 'lucide-react'
import { cn } from 'cn'
import { SPRING_GENTLE, SPRING_PILL, SPRING_SNAPPY } from '../lib/motion.ts'

type ViewportMode = 'phone' | 'tablet' | 'desktop'

interface ViewportPreset {
  id: ViewportMode
  label: string
  width: number | null
  height: number | null
  icon: React.ComponentType<{ className?: string }>
}

const VIEWPORT_KEY = 'seiskolar-proto-viewport-v1'
const THEME_KEY = 'seiskolar-proto-theme-v1'
const FRAME_PARAM = 'viewport-frame'
const HASH_MSG = 'seiskolar:viewport-hash'
const TITLE_MSG = 'seiskolar:viewport-title'
const THEME_MSG = 'seiskolar:viewport-theme'

const PRESETS: ViewportPreset[] = [
  { id: 'phone', label: 'Phone', width: 360, height: 800, icon: Smartphone },
  { id: 'tablet', label: 'Tablet', width: 768, height: 1024, icon: Tablet },
  { id: 'desktop', label: 'Desktop', width: null, height: null, icon: Monitor },
]

export const IS_VIEWPORT_FRAME =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).has(FRAME_PARAM)

function loadSavedMode(): ViewportMode {
  try {
    const saved = sessionStorage.getItem(VIEWPORT_KEY)
    if (saved === 'phone' || saved === 'tablet' || saved === 'desktop') return saved
  } catch {
    // ignore storage errors
  }
  return 'desktop'
}

function readSavedTheme(): 'light' | 'dark' {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

function buildFrameUrl(): string {
  const url = new URL(window.location.href)
  url.searchParams.set(FRAME_PARAM, '1')
  return url.toString()
}

function SwitcherButtons({
  mode,
  onChange,
  compact = false,
}: {
  mode: ViewportMode
  onChange: (next: ViewportMode) => void
  compact?: boolean
}) {
  const reduced = useReducedMotion()
  const pillId = compact ? 'viewport-pill-compact' : 'viewport-pill-float'
  return (
    <LayoutGroup id={pillId}>
      <div
        role="group"
        aria-label="Screen size"
        className={cn(
          'inline-flex items-center gap-0.5 rounded-full border border-border bg-card/95 p-1 shadow-lg backdrop-blur-md',
          compact && 'shadow-xs',
        )}
      >
        {PRESETS.map((preset) => {
          const Icon = preset.icon
          const active = mode === preset.id
          return (
            <motion.button
              key={preset.id}
              type="button"
              aria-pressed={active}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              transition={SPRING_SNAPPY}
              title={
                preset.width
                  ? `${preset.label} (${preset.width} × ${preset.height}px)`
                  : `${preset.label} (full window)`
              }
              onClick={() => onChange(preset.id)}
              className={cn(
                'relative isolate inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                active
                  ? 'text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {active && (
                <motion.span
                  layoutId={pillId}
                  transition={SPRING_PILL}
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 rounded-full bg-primary shadow-xs"
                />
              )}
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{preset.label}</span>
            </motion.button>
          )
        })}
      </div>
    </LayoutGroup>
  )
}

function IframeSyncBridge() {
  useEffect(() => {
    const sendHash = () => {
      window.parent.postMessage(
        { type: HASH_MSG, hash: window.location.hash },
        window.location.origin,
      )
    }
    const sendTitle = () => {
      window.parent.postMessage(
        { type: TITLE_MSG, title: document.title },
        window.location.origin,
      )
    }
    const sendTheme = () => {
      window.parent.postMessage(
        {
          type: THEME_MSG,
          dark: document.documentElement.classList.contains('dark'),
        },
        window.location.origin,
      )
    }

    sendHash()
    sendTitle()
    sendTheme()
    window.addEventListener('hashchange', sendHash)

    const titleEl = document.querySelector('title')
    const titleObserver = titleEl ? new MutationObserver(sendTitle) : null
    if (titleEl && titleObserver) {
      titleObserver.observe(titleEl, {
        childList: true,
        characterData: true,
        subtree: true,
      })
    }

    const themeObserver = new MutationObserver(sendTheme)
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })

    return () => {
      window.removeEventListener('hashchange', sendHash)
      titleObserver?.disconnect()
      themeObserver.disconnect()
    }
  }, [])

  return null
}

export function ViewportHost({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ViewportMode>(() =>
    IS_VIEWPORT_FRAME ? 'desktop' : loadSavedMode(),
  )
  // Frozen when entering framed mode so switching between Phone and Tablet resizes the
  // same live iframe without reloading its state or scroll position.
  const [frameSrc, setFrameSrc] = useState<string>(() =>
    !IS_VIEWPORT_FRAME && loadSavedMode() !== 'desktop' ? buildFrameUrl() : '',
  )

  const handleModeChange = (next: ViewportMode) => {
    if (next === mode) return
    if (next !== 'desktop' && mode === 'desktop') {
      setFrameSrc(buildFrameUrl())
    }
    setMode(next)
    try {
      sessionStorage.setItem(VIEWPORT_KEY, next)
    } catch {
      // ignore storage errors
    }
  }

  // Keep the outer studio frame's light/dark theme in sync with changes made inside the
  // iframe (StoreContext writes THEME_KEY to localStorage, which fires storage here).
  useLayoutEffect(() => {
    if (IS_VIEWPORT_FRAME || mode === 'desktop') return
    const syncTheme = () => {
      document.documentElement.classList.toggle('dark', readSavedTheme() === 'dark')
    }
    syncTheme()
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY || e.key === null) syncTheme()
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [mode])

  // Mirror hash and title changes from the iframe back to the parent window so browser
  // refresh and switching back to Desktop land on the exact screen the user navigated to.
  useEffect(() => {
    if (IS_VIEWPORT_FRAME || mode === 'desktop') return
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || !e.data || typeof e.data !== 'object') {
        return
      }
      if (e.data.type === HASH_MSG && typeof e.data.hash === 'string') {
        const nextHash = e.data.hash
        if (window.location.hash !== nextHash) {
          window.history.replaceState(
            null,
            '',
            `${window.location.pathname}${window.location.search}${nextHash}`,
          )
        }
      } else if (e.data.type === TITLE_MSG && typeof e.data.title === 'string') {
        document.title = e.data.title
      } else if (e.data.type === THEME_MSG && typeof e.data.dark === 'boolean') {
        document.documentElement.classList.toggle('dark', e.data.dark)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [mode])

  // Track whether a sticky action bar or modal dialog is currently on screen so the
  // floating switcher hides itself instead of covering active controls.
  const [obscured, setObscured] = useState(false)

  useEffect(() => {
    if (IS_VIEWPORT_FRAME || mode !== 'desktop') {
      document.documentElement.removeAttribute('data-viewport-switcher')
      return
    }
    document.documentElement.setAttribute('data-viewport-switcher', 'active')
    const check = () => {
      const blocking = document.querySelector(
        '[data-sticky-actions], [role="dialog"], [role="alertdialog"]',
      )
      setObscured(Boolean(blocking))
    }
    check()
    const observer = new MutationObserver(check)
    observer.observe(document.body, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      document.documentElement.removeAttribute('data-viewport-switcher')
    }
  }, [mode])

  if (IS_VIEWPORT_FRAME) {
    return (
      <>
        <IframeSyncBridge />
        {children}
      </>
    )
  }

  if (mode === 'desktop') {
    return (
      <MotionConfig reducedMotion="user">
        {children}
        <AnimatePresence>
          {!obscured && (
            <motion.div
              key="viewport-floating-switcher"
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={SPRING_SNAPPY}
              className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3"
            >
              <div className="pointer-events-auto">
                <SwitcherButtons mode={mode} onChange={handleModeChange} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </MotionConfig>
    )
  }

  const preset = PRESETS.find((p) => p.id === mode) ?? PRESETS[0]

  return (
    <MotionConfig reducedMotion="user">
      <div className="fixed inset-0 flex flex-col bg-background text-foreground">
        <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-md">
          <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
            SEIskolar · Screen size
          </span>
          <div className="mx-auto sm:mx-0">
            <SwitcherButtons mode={mode} onChange={handleModeChange} compact />
          </div>
          <span className="hidden font-mono text-xs text-muted-foreground sm:inline">
            {preset.width} × {preset.height}px
          </span>
        </header>
        <main className="flex flex-1 items-start justify-center overflow-auto bg-muted/40 p-4 sm:p-6">
          <motion.div
            layout
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={SPRING_GENTLE}
            className={cn(
              'max-w-full shrink-0 overflow-hidden border border-border bg-background shadow-2xl',
              mode === 'phone' ? 'rounded-[1.5rem]' : 'rounded-2xl',
            )}
            style={{
              width: `${preset.width}px`,
              height: `min(${preset.height}px, calc(100dvh - 5.5rem))`,
              minHeight: '520px',
            }}
          >
            <iframe
              src={frameSrc}
              title={`SEIskolar ${preset.label} preview (${preset.width} × ${preset.height})`}
              className="h-full w-full border-0 bg-background"
            />
          </motion.div>
        </main>
      </div>
    </MotionConfig>
  )
}
