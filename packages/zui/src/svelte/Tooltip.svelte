<script lang="ts">
import type { VariantProps } from 'cva'
import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import { attachTooltip } from '../shared/tooltip'
import { tooltipVariants } from '../shared/tooltipVariants'

type TooltipVariantProps = VariantProps<typeof tooltipVariants>

type Props = HTMLAttributes<HTMLSpanElement> & {
  text: string
  class?: string
  placement?: TooltipVariantProps['placement']
  shape?: TooltipVariantProps['shape']
  children?: Snippet
}

let {
  text,
  class: className,
  placement,
  shape,
  children,
  ...rest
}: Props = $props()

const id = `tooltip-${Math.random().toString(36).slice(2, 9)}`
const anchorName = `--${id}`
let triggerEl = $state<HTMLSpanElement | null>(null)
let popoverEl = $state<HTMLSpanElement | null>(null)

const contentClass = $derived(
  [
    'zui-tooltip-content',
    tooltipVariants({ placement })
      .split(' ')
      .find((c: string) => c.startsWith('zui-tooltip-placement-')),
  ]
    .filter(Boolean)
    .join(' '),
)

const wrapperClass = $derived(
  [
    'zui-tooltip',
    tooltipVariants({ shape })
      .split(' ')
      .find((c: string) => c.startsWith('zui-tooltip-shape-')),
    className,
  ]
    .filter(Boolean)
    .join(' '),
)

$effect(() => {
  if (triggerEl && popoverEl) return attachTooltip(triggerEl, popoverEl)
})
</script>

<span class={wrapperClass} {...rest}>
  <span bind:this={triggerEl} style="anchor-name: {anchorName};">
    {@render children?.()}
  </span>
  <span
    bind:this={popoverEl}
    popover="manual"
    {id}
    class={contentClass}
    role="tooltip"
    style="position-anchor: {anchorName};"
  >
    {text}
  </span>
</span>
