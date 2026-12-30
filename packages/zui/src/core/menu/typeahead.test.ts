import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { attachMenuDom, type MenuDomController } from './dom'

let instance: MenuDomController | undefined

function openMenu(labels: string[]) {
  document.body.innerHTML = `
    <div>
      <button data-zui-menu-trigger>Actions</button>
      <div data-zui-menu-content>
        ${labels.map((label) => `<button data-zui-menu-item>${label}</button>`).join('')}
      </div>
    </div>`
  const root = document.body.firstElementChild as HTMLElement
  instance = attachMenuDom(root)
  instance.controller.openMenu()
  return root
}

function press(key: string, init: KeyboardEventInit = {}) {
  document.activeElement?.dispatchEvent(
    new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key,
      ...init,
    }),
  )
}

function type(keys: string, delay = 100) {
  for (const key of keys) {
    vi.advanceTimersByTime(delay)
    press(key)
  }
  return document.activeElement?.textContent
}

describe('menu typeahead', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    instance?.destroy()
    vi.useRealTimers()
  })

  it('stays on the current item while it still matches', () => {
    openMenu(['Open', 'Save', 'Save as', 'Share'])
    expect(type('sa')).toBe('Save')
  })

  it('steps through matches when one letter is repeated', () => {
    openMenu(['Open', 'Save', 'Settings', 'Share'])
    expect(type('s')).toBe('Save')
    expect(type('s')).toBe('Settings')
    expect(type('s')).toBe('Share')
    expect(type('s')).toBe('Save')
  })

  it('steps through matches for a letter whose lowercase is two characters', () => {
    openMenu(['Open', 'İptal', 'İzin'])
    expect(type('İİ')).toBe('İzin')
  })

  it('prefers a label that starts with the repeated letters', () => {
    openMenu(['Load', 'Lock', 'Llama'])
    expect(type('ll')).toBe('Llama')
  })

  it('ignores accents and case', () => {
    openMenu(['Open', 'Éditer'])
    expect(type('E')).toBe('Éditer')
  })

  it('treats a space as text while it continues a label', () => {
    const root = openMenu(['Open', 'Save', 'Save as'])
    const clicked = vi.fn()
    root.addEventListener('click', clicked)

    expect(type('save as')).toBe('Save as')
    expect(clicked).not.toHaveBeenCalled()
    expect(root.dataset.state).toBe('open')
  })

  it('activates the item on a space that does not continue a label', () => {
    const root = openMenu(['Open', 'Save'])
    const clicked = vi.fn()
    root.addEventListener('click', clicked)

    type('s ')
    expect(clicked).toHaveBeenCalledOnce()
    expect((clicked.mock.calls[0][0].target as Element).textContent).toBe(
      'Save',
    )
    expect(root.dataset.state).toBe('closed')
  })

  it('activates the item on a space after a pause', () => {
    const root = openMenu(['Open', 'Save', 'Save as'])
    type('save')
    type(' ', 1000)
    expect(root.dataset.state).toBe('closed')
  })

  it('activates the item on a space after an arrow key', () => {
    const root = openMenu(['Open', 'New', 'New file', 'New folder'])
    type('new')
    press('ArrowDown')
    expect(document.activeElement?.textContent).toBe('New file')
    press(' ')
    expect(root.dataset.state).toBe('closed')
  })

  it('does not activate the item while space is held down', () => {
    const root = openMenu(['Open', 'Save', 'Save as'])
    type('save ')
    press(' ', { repeat: true })
    expect(root.dataset.state).toBe('open')
  })

  it('starts a new search after a pause', () => {
    openMenu(['Open', 'Save', 'Archive'])
    type('s')
    expect(type('a', 1000)).toBe('Archive')
  })
})
