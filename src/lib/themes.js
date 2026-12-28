// The three themes. Their colours are in src/index.css; `field` is the page
// background, repeated here for the browser's own bar on phones.
export const THEMES = [
  { id: 'turquoise', name: 'Turquoise', field: '#2BD9C6' },
  { id: 'cyan', name: 'Cyan', field: '#38D3F8' },
  { id: 'plum', name: 'Aqua and plum', field: '#17D4DC' },
]
export const DEFAULT_THEME = 'turquoise'
const KEY = 'theme' // index.html reads the same key before the page appears

// The choice is remembered in this browser, not in the account.
// Some browsers block storage: then the default theme is used.
export function readTheme(storage) {
  try {
    const saved = storage.getItem(KEY)
    return THEMES.some((t) => t.id === saved) ? saved : DEFAULT_THEME
  } catch {
    return DEFAULT_THEME
  }
}

export function saveTheme(storage, id) {
  try {
    storage.setItem(KEY, id)
  } catch {
    // Not remembered, but it still applies until the page is closed.
  }
}

// Reading window.localStorage can itself fail when storage is blocked.
export function browserStorage() {
  try {
    return window.localStorage
  } catch {
    return null
  }
}
