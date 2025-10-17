"use client"

import * as React from "react"
import * as CollapsiblePrimitive from "@radix-ui/react-collapsible"

const SmootherCollapsible = CollapsiblePrimitive.Root

const SmootherCollapsibleTrigger = CollapsiblePrimitive.CollapsibleTrigger

const SmootherCollapsibleContent = React.forwardRef<
  React.ElementRef<typeof CollapsiblePrimitive.CollapsibleContent>,
  React.ComponentPropsWithoutRef<typeof CollapsiblePrimitive.CollapsibleContent>
>(({ children, ...props }, ref) => {
  const contentRef = React.useRef<HTMLDivElement>(null)
  const [height, setHeight] = React.useState(0)

  React.useEffect(() => {
    const updateHeight = () => {
      if (contentRef.current) {
        const newHeight = contentRef.current.scrollHeight
        setHeight(newHeight)
      }
    }

    // Немного откладываем вычисление высоты, чтобы контент успел отрендериться
    const timeoutId = setTimeout(updateHeight, 10)

    // Обновляем высоту при изменении размера окна
    window.addEventListener('resize', updateHeight)
    return () => {
      clearTimeout(timeoutId)
      window.removeEventListener('resize', updateHeight)
    }
  }, [children])

  return (
    <CollapsiblePrimitive.CollapsibleContent
      ref={ref}
      style={{
        '--collapsible-height': `${height}px`,
      } as React.CSSProperties}
      className="collapsible-height-transition overflow-hidden data-[state=closed]:max-h-0 data-[state=open]:max-h-[var(--collapsible-height)]"
      {...props}
    >
      <div
        ref={contentRef}
        className="collapsible-smooth data-[state=closed]:opacity-0 data-[state=open]:opacity-100"
      >
        {children}
      </div>
    </CollapsiblePrimitive.CollapsibleContent>
  )
})
SmootherCollapsibleContent.displayName = "SmootherCollapsibleContent"

export { SmootherCollapsible, SmootherCollapsibleTrigger, SmootherCollapsibleContent }