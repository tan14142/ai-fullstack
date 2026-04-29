import { Rocket, LogOut } from "lucide-react"
import { Button } from "./ui/button"
import { useAuthStore } from "../stores/auth-store"
import { type PropsWithChildren } from "react"

export function AppLayout({ children }: PropsWithChildren) {
  const user = useAuthStore(state => state.user)
  const logout = useAuthStore(state => state.logout)

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="hidden border-r bg-white p-5 lg:block">
        <div className="mb-8 flex items-center gap-3">
          <div className="rounded-lg bg-primary p-2 text-primary-foreground">
            <Rocket className="h-4 w-4" />
          </div>
          <div>
            <div className="text-lg font-bold">Campaign Manager</div>
            <div className="text-xs text-muted-foreground">Enterprise Tier</div>
          </div>
        </div>

        <div className="mt-auto pt-10">
          <div className="rounded-md border p-3 text-sm">
            <div className="font-medium">{user?.name || user?.email || "User"}</div>
            <div className="text-muted-foreground">Active session</div>
          </div>
          <Button variant="ghost" className="mt-2 w-full justify-start gap-2" onClick={logout}>
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b bg-white px-4 py-3 lg:hidden">
        <div className="text-center text-xl font-bold">Campaign Manager</div>
        <button className="absolute top-4 right-4" onClick={logout} aria-label="Sign out">
          <LogOut className="h-5 w-5" />
        </button>
      </header>

      <div className="flex min-h-screen flex-col">
        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
