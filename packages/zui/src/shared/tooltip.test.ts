import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { attachTooltip } from './tooltip'

describe('attachTooltip', () => {
  let trigger: HTMLElement
  let tooltip: HTMLElement
  let button: HTMLButtonElement
  let detach: () => void

  beforeEach(() => {
    document.body.innerHTML = `
      <span id="trigger"><button aria-describedby="hint">Save</button></span>
      <span id="tip" popover="manual">Saves the file</span>`
    trigger = document.querySelector('#trigger') as HTMLElement
    tooltip = document.querySelector('#tip') as HTMLElement
    button = document.querySelector('button') as HTMLButtonElement
    // jsdom has no popover methods
    tooltip.showPopover = vi.fn()
    tooltip.hidePopover = vi.fn()
  })

  afterEach(() => detach())

  const pressEscape = () =>
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }),
    )

  it('describes the control and keeps the ids it already had', () => {
    detach = attachTooltip(trigger, tooltip)
    expect(button.getAttribute('aria-describedby')).toBe('hint tip')
    detach()
    expect(button.getAttribute('aria-describedby')).toBe('hint')
  })

  it('describes the trigger when it is the control', () => {
    detach = attachTooltip(button, tooltip)
    expect(button.getAttribute('aria-describedby')).toBe('hint tip')
  })

  it('describes a control that was rendered later', () => {
    detach = attachTooltip(trigger, tooltip)
    trigger.innerHTML = '<a href="/">Home</a>'
    trigger.dispatchEvent(new MouseEvent('mouseenter'))
    expect(trigger.firstElementChild?.getAttribute('aria-describedby')).toBe(
      'tip',
    )
  })

  it('shows on focus and hides on Escape', () => {
    detach = attachTooltip(trigger, tooltip)
    pressEscape()
    expect(tooltip.hidePopover).not.toHaveBeenCalled()

    button.focus()
    expect(tooltip.showPopover).toHaveBeenCalledOnce()
    pressEscape()
    expect(tooltip.hidePopover).toHaveBeenCalledOnce()
    pressEscape()
    expect(tooltip.hidePopover).toHaveBeenCalledOnce()
  })
})
