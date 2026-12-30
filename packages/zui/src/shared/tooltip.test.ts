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

  const pressEscape = () => {
    const event = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key: 'Escape',
    })
    document.body.dispatchEvent(event)
    return event
  }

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

  describe('Escape with a layer below', () => {
    // Stands in for a dialog, menu or app shell that also closes on Escape
    const closeLayer = vi.fn()

    beforeEach(() => {
      closeLayer.mockClear()
      window.addEventListener('keydown', closeLayer)
    })
    afterEach(() => window.removeEventListener('keydown', closeLayer))

    it('closes only the tooltip, then the layer on the next press', () => {
      detach = attachTooltip(trigger, tooltip)
      button.focus()

      // A native <dialog> stays open only if the default action is prevented
      expect(pressEscape().defaultPrevented).toBe(true)
      expect(tooltip.hidePopover).toHaveBeenCalledOnce()
      expect(closeLayer).not.toHaveBeenCalled()

      expect(pressEscape().defaultPrevented).toBe(false)
      expect(closeLayer).toHaveBeenCalledOnce()
    })

    it('does not use up the key press after the tooltip left the page', () => {
      detach = attachTooltip(trigger, tooltip)
      button.focus()
      tooltip.remove()

      expect(pressEscape().defaultPrevented).toBe(false)
      expect(closeLayer).toHaveBeenCalledOnce()
    })
  })
})
