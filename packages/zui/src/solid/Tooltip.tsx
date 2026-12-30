import type { VariantProps } from 'cva'
import type { JSX } from 'solid-js'
import { createUniqueId, onCleanup, onMount, splitProps } from 'solid-js'
import { attachTooltip } from '../shared/tooltip'
import { tooltipVariants } from '../shared/tooltipVariants'

type TooltipVariantProps = VariantProps<typeof tooltipVariants>

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right'

export type TooltipProps = JSX.HTMLAttributes<HTMLSpanElement> &
  TooltipVariantProps & {
    text: string
  }

export function Tooltip(props: TooltipProps) {
  const id = `tooltip-${createUniqueId()}`
  const anchorName = `--${id}`
  let triggerEl: HTMLElement | undefined
  let popoverEl: HTMLElement | undefined
  const [local, rest] = splitProps(props, [
    'text',
    'placement',
    'shape',
    'class',
    'children',
  ])
  const contentClass = () => {
    const placementClass = tooltipVariants({ placement: local.placement })
      .split(' ')
      .find((c) => c.startsWith('zui-tooltip-placement-'))
    return ['zui-tooltip-content', placementClass].filter(Boolean).join(' ')
  }

  onMount(() => {
    if (triggerEl && popoverEl) onCleanup(attachTooltip(triggerEl, popoverEl))
  })

  return (
    <span
      class={[
        'zui-tooltip',
        tooltipVariants({ shape: local.shape })
          .split(' ')
          .find((c) => c.startsWith('zui-tooltip-shape-')),
        local.class,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      <span ref={triggerEl} style={{ 'anchor-name': anchorName }}>
        {local.children}
      </span>
      <span
        popover="manual"
        ref={popoverEl}
        id={id}
        class={contentClass()}
        role="tooltip"
        style={{ 'position-anchor': anchorName }}
      >
        {local.text}
      </span>
    </span>
  )
}
