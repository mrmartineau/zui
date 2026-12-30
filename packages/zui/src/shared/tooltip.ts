/**
 * Behaviour for `.zui-tooltip`, shared by every framework wrapper:
 *  - shows the tooltip on hover and focus
 *  - hides it on Escape, and keeps that key press from closing anything else
 *  - links it to the control it describes with `aria-describedby`
 */

const CONTROL =
  'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]'

function setDescribedBy(el: Element, id: string, add: boolean) {
  // Keep ids the app set itself
  const ids = (el.getAttribute('aria-describedby') ?? '')
    .split(/\s+/)
    .filter((other) => other && other !== id)
  if (add) ids.push(id)
  if (ids.length) el.setAttribute('aria-describedby', ids.join(' '))
  else el.removeAttribute('aria-describedby')
}

/**
 * Connect a trigger to its tooltip. `trigger` is the control, or an element
 * around it. Returns a function that disconnects them.
 */
export function attachTooltip(
  trigger: HTMLElement,
  tooltip: HTMLElement,
): () => void {
  let described: Element | null = null

  const describe = () => {
    const control = trigger.matches(CONTROL)
      ? trigger
      : (trigger.querySelector(CONTROL) ?? trigger.firstElementChild)
    if (described && described !== control) {
      setDescribedBy(described, tooltip.id, false)
    }
    if (control) setDescribedBy(control, tooltip.id, true)
    described = control
  }

  const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    // The tooltip is the top layer, so this key press closes only the tooltip,
    // not a dialog, menu or app shell sidebar around it. A tooltip that left
    // the page is not open, so it must not use up the key press.
    if (tooltip.isConnected) {
      event.preventDefault()
      event.stopPropagation()
    }
    hide()
  }
  const show = () => {
    // The app may have rendered a different control since the last time
    describe()
    tooltip.showPopover()
    // Capture phase: runs before the handlers of the layers below
    document.addEventListener('keydown', onKeydown, true)
  }
  const hide = () => {
    tooltip.hidePopover()
    document.removeEventListener('keydown', onKeydown, true)
  }

  describe()
  trigger.addEventListener('mouseenter', show)
  trigger.addEventListener('mouseleave', hide)
  // focusin/focusout bubble, so focus on a control inside the trigger counts
  trigger.addEventListener('focusin', show)
  trigger.addEventListener('focusout', hide)

  return () => {
    trigger.removeEventListener('mouseenter', show)
    trigger.removeEventListener('mouseleave', hide)
    trigger.removeEventListener('focusin', show)
    trigger.removeEventListener('focusout', hide)
    document.removeEventListener('keydown', onKeydown, true)
    if (described) setDescribedBy(described, tooltip.id, false)
  }
}
