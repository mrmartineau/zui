import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppShellController } from './AppShellController'

describe('AppShell keyboard shortcut', () => {
  let controller: AppShellController

  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({
      addEventListener() {},
      matches: false,
      removeEventListener() {},
    }))
    const root = document.createElement('div')
    const sidebar = document.createElement('div')
    root.append(sidebar)
    document.body.replaceChildren(root)
    controller = new AppShellController({
      bindKeyboardShortcut: true,
      root,
      sidebar,
      storageKey: null,
    })
    controller.mount()
  })
  afterEach(() => {
    controller.destroy()
    vi.unstubAllGlobals()
  })

  function press(init: KeyboardEventInit) {
    const event = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key: 'b',
      ...init,
    })
    document.body.dispatchEvent(event)
    return event
  }

  it.each([{ metaKey: true }, { ctrlKey: true }])(
    'toggles on %o + B',
    (mod) => {
      expect(press(mod).defaultPrevented).toBe(true)
      expect(controller.getCollapsed()).toBe(true)
    },
  )

  it.each([
    { metaKey: true, shiftKey: true },
    { altKey: true, metaKey: true },
    { ctrlKey: true, shiftKey: true },
    { altKey: true, ctrlKey: true },
  ])('ignores B with the extra modifier in %o', (mods) => {
    expect(press(mods).defaultPrevented).toBe(false)
    expect(controller.getCollapsed()).toBe(false)
  })

  it('toggles once while the keys are held down', () => {
    press({ metaKey: true })
    expect(press({ metaKey: true, repeat: true }).defaultPrevented).toBe(true)
    expect(controller.getCollapsed()).toBe(true)
  })

  it('leaves a key press the app already handled', () => {
    document.body.addEventListener('keydown', (e) => e.preventDefault(), {
      once: true,
    })
    press({ metaKey: true })
    expect(controller.getCollapsed()).toBe(false)
  })
})
