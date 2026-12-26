import { describe, expect, it } from 'vitest'
import { attachTabsDom } from './dom'

function createRoot() {
  const root = document.createElement('div')
  root.innerHTML = `
    <div data-zui-tabs-list aria-label="Demo tabs">
      <button data-zui-tabs-trigger data-value="account">Account</button>
      <button data-zui-tabs-trigger data-value="security">Security</button>
    </div>
    <div data-zui-tabs-content data-value="account">Account panel</div>
    <div data-zui-tabs-content data-value="security">Security panel</div>
  `
  document.body.appendChild(root)
  return root
}

describe('tabs dom adapter', () => {
  it('applies aria attributes and selected state', () => {
    const root = createRoot()
    const instance = attachTabsDom(root, { defaultValue: 'security' })

    const triggers = root.querySelectorAll<HTMLElement>(
      '[data-zui-tabs-trigger]',
    )
    const panels = root.querySelectorAll<HTMLElement>('[data-zui-tabs-content]')

    expect(root.classList.contains('zui-tabs')).toBe(true)
    expect(triggers[1]?.getAttribute('aria-selected')).toBe('true')
    expect(triggers[1]?.tabIndex).toBe(0)
    expect(triggers[0]?.tabIndex).toBe(-1)
    expect(panels[1]?.hidden).toBe(false)
    expect(panels[0]?.hidden).toBe(true)

    instance.destroy()
    root.remove()
  })

  it('applies root disabled state to triggers', () => {
    const root = createRoot()
    const instance = attachTabsDom(root, {
      defaultValue: 'account',
      disabled: true,
    })

    const triggers = root.querySelectorAll<HTMLButtonElement>(
      '[data-zui-tabs-trigger]',
    )

    expect(triggers[0]?.disabled).toBe(true)
    expect(triggers[1]?.disabled).toBe(true)
    expect(triggers[0]?.dataset.disabled).toBe('true')

    instance.destroy()
    root.remove()
  })

  it('resyncs when new triggers and panels are added', async () => {
    const root = createRoot()
    const instance = attachTabsDom(root, { defaultValue: 'account' })

    const list = root.querySelector('[data-zui-tabs-list]')
    const trigger = document.createElement('button')
    trigger.setAttribute('data-zui-tabs-trigger', '')
    trigger.setAttribute('data-value', 'billing')
    trigger.textContent = 'Billing'
    list?.appendChild(trigger)

    const panel = document.createElement('div')
    panel.setAttribute('data-zui-tabs-content', '')
    panel.setAttribute('data-value', 'billing')
    panel.textContent = 'Billing panel'
    root.appendChild(panel)

    await Promise.resolve()
    instance.sync()

    const addedTrigger = root.querySelector<HTMLElement>(
      '[data-zui-tabs-trigger][data-value="billing"]',
    )
    const addedPanel = root.querySelector<HTMLElement>(
      '[data-zui-tabs-content][data-value="billing"]',
    )

    expect(addedTrigger?.id).toContain('billing')
    expect(addedPanel?.getAttribute('aria-labelledby')).toBe(addedTrigger?.id)

    instance.destroy()
    root.remove()
  })

  it('keeps nested tabs separate from their parent tabs', async () => {
    const root = createRoot()
    const accountPanel = root.querySelector<HTMLElement>(
      '[data-zui-tabs-content][data-value="account"]',
    )
    // Uses the same values as the parent on purpose.
    const nested = createRoot()
    nested.dataset.zuiTabsRoot = ''
    accountPanel?.replaceChildren(nested)

    const instance = attachTabsDom(root, {
      defaultValue: 'account',
      id: 'outer',
    })
    const nestedInstance = attachTabsDom(nested, {
      defaultValue: 'account',
      id: 'inner',
      orientation: 'vertical',
    })

    const values = instance.controller.getTriggers().map(({ value }) => value)
    expect(values).toEqual(['account', 'security'])

    const nestedSecurity = nested.querySelector<HTMLElement>(
      '[data-zui-tabs-trigger][data-value="security"]',
    )
    nestedSecurity?.click()
    await new Promise((resolve) => setTimeout(resolve))

    expect(nestedInstance.controller.getSnapshot().selectedValue).toBe(
      'security',
    )
    expect(instance.controller.getSnapshot().selectedValue).toBe('account')
    expect(accountPanel?.hidden).toBe(false)
    expect(nestedSecurity?.id).toBe('inner-trigger-security')
    expect(nestedSecurity?.dataset.orientation).toBe('vertical')

    const nestedPanel = nested.querySelector<HTMLElement>(
      '[data-zui-tabs-content][data-value="security"]',
    )
    expect(nestedPanel?.id).toBe('inner-content-security')

    // Switching the parent away and back keeps the nested selection.
    instance.controller.selectValue('security')
    expect(accountPanel?.hidden).toBe(true)
    instance.controller.selectValue('account')
    expect(accountPanel?.hidden).toBe(false)
    expect(nestedSecurity?.getAttribute('aria-selected')).toBe('true')
    expect(nestedPanel?.hidden).toBe(false)

    nestedInstance.destroy()
    instance.destroy()
    root.remove()
  })
})
