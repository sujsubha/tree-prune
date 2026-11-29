import { createContext, useContext, useState, type ReactNode } from 'react'

// Basic vs Professional mode and the user's display name.
// There is no login yet (backlog AUTH-1): the name is sent as X-User-Name and only fills audit fields.
export type Mode = 'basic' | 'pro'

function read(key: string, fallback: string): string {
  try { return localStorage.getItem(key) ?? fallback } catch { return fallback }
}
function write(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* storage unavailable */ }
}

export function getUserName(): string { return read('tp.userName', '') }

interface Settings { mode: Mode; setMode: (m: Mode) => void; userName: string; setUserName: (n: string) => void }
const Ctx = createContext<Settings | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<Mode>(read('tp.mode', 'basic') === 'pro' ? 'pro' : 'basic')
  const [userName, setUserNameState] = useState(getUserName())
  const setMode = (m: Mode) => { write('tp.mode', m); setModeState(m) }
  const setUserName = (n: string) => { write('tp.userName', n); setUserNameState(n) }
  return <Ctx.Provider value={{ mode, setMode, userName, setUserName }}>{children}</Ctx.Provider>
}

export function useSettings(): Settings {
  const s = useContext(Ctx)
  if (!s) throw new Error('SettingsProvider missing')
  return s
}
