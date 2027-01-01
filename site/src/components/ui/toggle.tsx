"use client"

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import "./toggle.css"

const toggleVariants = cva("ui-toggle group/toggle",
  {
    variants: {
      variant: {
        default: "ui-toggle--variant-default",
        outline: "ui-toggle--variant-outline",
      },
      size: {
        default: "ui-toggle--size-default",
        sm: "ui-toggle--size-sm",
        lg: "ui-toggle--size-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Toggle({
  className,
  variant = "default",
  size = "default",
  ...props
}: TogglePrimitive.Props & VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Toggle, toggleVariants }
