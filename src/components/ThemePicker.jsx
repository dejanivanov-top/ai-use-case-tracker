import { useEffect, useState } from 'react'
import { browserStorage, readTheme, saveTheme, THEMES } from '../lib/themes'

export default function ThemePicker() {
  const [theme, setTheme] = useState(() => readTheme(browserStorage()))

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]').content = THEMES.find((t) => t.id === theme).field
  }, [theme])

  function choose(id) {
    setTheme(id)
    saveTheme(browserStorage(), id)
  }

  return (
    <div role="group" aria-label="Theme" className="flex flex-wrap items-center gap-x-1 gap-y-1">
      <span className="mr-1">Theme</span>
      {THEMES.map((t) => (
        <button key={t.id} type="button" aria-pressed={t.id === theme} onClick={() => choose(t.id)}
          className="flex items-center gap-1.5 rounded-[5px] px-2 py-1 hover:bg-white/15 aria-pressed:bg-white aria-pressed:text-ink">
          <span className="h-3.5 w-3.5 rounded-full border border-ink" style={{ background: t.field }} />
          {t.name}
        </button>
      ))}
    </div>
  )
}
