import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppShellController } from './AppShellController'

describe('AppShell keyboard', () => {
  let controller: AppShellController
  let root: HTMLElement

  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({
      addEventListener() {},
      matches: false,
      removeEventListener() {},
    }))
    root = document.createElement('div')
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

  it('closes only the toggle tooltip on Escape, then the layers below', () => {
    // jsdom has no popover API, so stand in for the open tooltip
    let open = true
    const tip = { hidePopover: () => (open = false) }
    vi.spyOn(root, 'querySelectorAll').mockImplementation(
      () => (open ? [tip] : []) as never,
    )
    // Stands in for an open menu, which handles the key before the window does
    const closeMenu = vi.fn()
    document.body.addEventListener('keydown', closeMenu)

    expect(press({ key: 'Escape' }).defaultPrevented).toBe(true)
    expect(open).toBe(false)
    expect(closeMenu).not.toHaveBeenCalled()
    expect(controller.getCollapsed()).toBe(false)

    press({ key: 'Escape' })
    document.body.removeEventListener('keydown', closeMenu)
    expect(closeMenu).toHaveBeenCalledOnce()
    expect(controller.getCollapsed()).toBe(true)
  })
})
