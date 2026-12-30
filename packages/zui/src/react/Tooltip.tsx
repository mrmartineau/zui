import type { VariantProps } from 'cva'
import { type HTMLAttributes, type ReactNode, useId, useRef } from 'react'
import { attachTooltip } from '../shared/tooltip'
import { tooltipVariants } from '../shared/tooltipVariants'
import { useIsomorphicLayoutEffect } from './useIsomorphicLayoutEffect'

type TooltipVariantProps = VariantProps<typeof tooltipVariants>

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right'

export type TooltipProps = HTMLAttributes<HTMLSpanElement> &
  TooltipVariantProps & {
    text: string
    children: ReactNode
  }

export function Tooltip({
  text,
  placement,
  shape,
  className,
  children,
  ...props
}: TooltipProps) {
  const reactId = useId()
  const id = `tooltip-${reactId.replace(/:/g, '')}`
  const anchorName = `--${id}`
  const triggerRef = useRef<HTMLSpanElement>(null)
  const popoverRef = useRef<HTMLSpanElement>(null)

  const contentClass = [
    'zui-tooltip-content',
    tooltipVariants({ placement })
      .split(' ')
      .find((c) => c.startsWith('zui-tooltip-placement-')),
  ]
    .filter(Boolean)
    .join(' ')

  // Layout effect: a parent can focus the control in its own layout effect
  useIsomorphicLayoutEffect(() => {
    if (!triggerRef.current || !popoverRef.current) return
    return attachTooltip(triggerRef.current, popoverRef.current)
  }, [])

  return (
    <span
      className={[
        'zui-tooltip',
        tooltipVariants({ shape: shape })
          .split(' ')
          .find((c) => c.startsWith('zui-tooltip-shape-')),
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      <span ref={triggerRef} style={{ anchorName } as React.CSSProperties}>
        {children}
      </span>
      <span
        popover="manual"
        ref={popoverRef}
        id={id}
        className={contentClass}
        role="tooltip"
        style={{ positionAnchor: anchorName } as React.CSSProperties}
      >
        {text}
      </span>
    </span>
  )
}
