import type { ComponentProps } from "react"
import { cn } from "cn"

const fieldClass =
  "w-full rounded-md border border-ink-3 bg-white px-3 py-2 text-base text-olive outline-none focus:border-belly focus:ring-2 focus:ring-belly/30"

function Input({ className, ...props }: ComponentProps<"input">) {
  return <input data-slot="input" className={cn(fieldClass, className)} {...props} />
}

function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea data-slot="textarea" className={cn(fieldClass, "resize-y", className)} {...props} />
}

export { Input, Textarea }
