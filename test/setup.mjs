import { vi, beforeEach, afterEach } from 'vitest'

// In-memory storage backing for Browser.storage.local mock
const store = new Map()

vi.mock('webextension-polyfill', () => ({
  default: {
    storage: {
      local: {
        get: async (keys) => {
          if (Array.isArray(keys)) {
            return Object.fromEntries(keys.map((k) => [k, store.get(k)]))
          }
          if (typeof keys === 'string') {
            return { [keys]: store.get(keys) }
          }
          // object with default values — return stored value or undefined for each key
          return Object.fromEntries(Object.keys(keys).map((k) => [k, store.get(k)]))
        },
        set: async (obj) => {
          Object.entries(obj).forEach(([k, v]) => store.set(k, v))
        },
      },
    },
    runtime: {
      onConnect: { addListener: vi.fn() },
    },
  },
}))

beforeEach(() => {
  // Re-stub navigator before each test so individual tests can override it safely
  // (config/index.mjs calls getNavigatorLanguage() at module init time)
  vi.stubGlobal('navigator', {
    language: 'en-US',
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    vendor: 'Google Inc.',
    userAgentData: null,
  })
  // Stub window.opera (used by isMobile regex path)
  vi.stubGlobal('window', { opera: '' })
  // Clear storage to avoid leakage between tests
  store.clear()
  // Reset all mock call counts and return values
  vi.clearAllMocks()
})

afterEach(() => {
  // Restore all global stubs so next test starts with a clean slate
  vi.unstubAllGlobals()
})
