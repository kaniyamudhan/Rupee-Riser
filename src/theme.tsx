import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { DEFAULT_SETTINGS, getSettings, saveSettings } from './db'
import type { AppSettings, ThemeMode } from './types'

interface SettingsContextValue {
  settings: AppSettings
  ready: boolean
  update: (patch: Partial<AppSettings>) => Promise<void>
  resolvedTheme: 'light' | 'dark'
}

const SettingsContext = createContext<SettingsContextValue | null>(null)

function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return mode
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [ready, setReady] = useState(false)
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light')

  useEffect(()=>{
    const lock=(e:StorageEvent)=>{if(e.key==='rr-lock-changed')location.reload()}
    window.addEventListener('storage',lock)
    return ()=>window.removeEventListener('storage',lock)
  },[])
  useEffect(() => {
    getSettings().then((s) => {
      setSettings(s)
      setReady(true)
    })
  }, [])

  useEffect(() => {
    const apply = () => {
      const rt = resolveTheme(settings.theme)
      document.documentElement.classList.toggle('still',!!settings.reducedMotion)
      setResolvedTheme(rt)
      document.documentElement.setAttribute('data-theme', rt)
    }
    apply()
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    if (settings.theme === 'system') {
      mq.addEventListener('change', apply)
      return () => mq.removeEventListener('change', apply)
    }
  }, [settings.theme,settings.reducedMotion])

  const update = useCallback(async (patch: Partial<AppSettings>) => {
    const next = await saveSettings(patch)
    if('pinHash' in patch||'isPinEnabled' in patch)localStorage.setItem('rr-lock-changed',String(Date.now()))
    setSettings(next)
  }, [])

  const value = useMemo(
    () => ({ settings, ready, update, resolvedTheme }),
    [settings, ready, update, resolvedTheme]
  )

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useAppSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useAppSettings must be used within SettingsProvider')
  return ctx
}
