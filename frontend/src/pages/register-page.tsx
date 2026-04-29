import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { Mail, Lock, Rocket, User } from "lucide-react"
import { api } from "../lib/api"
import { useAuthStore } from "../stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"
import { Button } from "../components/ui/button"

export function RegisterPage() {
  const navigate = useNavigate()
  const setAuth = useAuthStore(state => state.setAuth)

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")

  const registerMutation = useMutation({
    mutationFn: api.register,
    onSuccess: data => {
      setAuth(data.token, data.user)
      navigate("/campaigns")
    },
  })

  return (
    <div className="min-h-screen bg-gradient-to-r from-slate-50 to-slate-100">
      <div className="mx-auto flex min-h-screen max-w-6xl items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 inline-flex rounded-xl bg-primary p-3 text-primary-foreground">
              <Rocket className="h-5 w-5" />
            </div>
            <h1 className="text-4xl font-bold text-primary">Campaign Manager</h1>
            <p className="mt-2 text-muted-foreground">
              Create your account to start building campaigns.
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Create Account</CardTitle>
              <CardDescription>
                Register with your details to access your dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                className="space-y-4"
                onSubmit={event => {
                  event.preventDefault()
                  registerMutation.mutate({
                    name: name.trim(),
                    email,
                    password,
                  })
                }}>
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="name"
                      value={name}
                      onChange={event => setName(event.target.value)}
                      className="pl-9"
                      placeholder="Jane Doe"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={event => setEmail(event.target.value)}
                      className="pl-9"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={event => setPassword(event.target.value)}
                      className="pl-9"
                      minLength={6}
                      required
                    />
                  </div>
                </div>

                {registerMutation.error ? (
                  <p role="alert" className="text-sm text-red-600">
                    {registerMutation.error.message}
                  </p>
                ) : null}

                <Button className="w-full" type="submit" disabled={registerMutation.isPending}>
                  {registerMutation.isPending ? "Creating account..." : "Register"}
                </Button>

                <p className="text-center text-sm text-muted-foreground">
                  Already have an account?{" "}
                  <Link to="/login" className="font-medium text-primary hover:underline">
                    Sign In
                  </Link>
                </p>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
