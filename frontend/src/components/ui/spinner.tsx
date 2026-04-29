import { LoaderCircle } from "lucide-react"
import { cn } from "../../lib/utils"

type SpinnerProps = {
  className?: string
  label?: string
}

export function Spinner({ className, label = "Loading..." }: SpinnerProps) {
  return (
    <div className={cn("inline-flex items-center gap-2 text-sm text-muted-foreground", className)}>
      <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}
