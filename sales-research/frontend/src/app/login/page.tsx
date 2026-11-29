"use client"

import { useState } from "react"
import { useAuth } from "@/context/auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Eye, EyeOff, Zap, BarChart3, Target, Shield } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"

const LOADING_STEPS = [
  "Signing in...",
  "Verifying credentials...",
  "Loading your workspace...",
]

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [loadingStep, setLoadingStep] = useState(0)
  const [error, setError] = useState("")
  const { login } = useAuth()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isLoading) return

    setError("")
    setIsLoading(true)
    setLoadingStep(0)

    const stepTimer1 = setTimeout(() => setLoadingStep(1), 700)
    const stepTimer2 = setTimeout(() => setLoadingStep(2), 1400)

    try {
      await login(email, password)
    } catch (err) {
      clearTimeout(stepTimer1)
      clearTimeout(stepTimer2)
      setError("Invalid email or password. Please try again.")
      setIsLoading(false)
      setLoadingStep(0)
    }
  }

  const features = [
    { icon: Zap, label: "AI-powered lead scoring and research" },
    { icon: BarChart3, label: "Buyer journey intelligence and signals" },
    { icon: Target, label: "Automated outreach sequence builder" },
    { icon: Shield, label: "Competitor intel and audience discovery" },
  ]

  return (
    <div className="flex min-h-screen bg-background">
      {/* Left panel — brand */}
      <div className="hidden lg:flex lg:w-[55%] flex-col justify-between p-12 relative overflow-hidden inverse">
        {/* Background gradient orbs */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-primary/10 blur-[120px]" />
          <div className="absolute bottom-[-10%] right-[-5%] w-[400px] h-[400px] rounded-full bg-info/8 blur-[100px]" />
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Zap className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <span className="text-paper font-semibold text-lg tracking-tight">Glial</span>
              <span className="text-muted-foreground text-xs font-medium ml-2">by Innovize AI</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-10">
          <div className="space-y-4">
            <p className="text-xs font-semibold text-primary uppercase tracking-[0.2em]">Revenue Intelligence Platform</p>
            <h1 className="text-5xl font-semibold text-paper leading-[1.1] tracking-tight">
              Know your buyer<br />
              <span className="text-muted-foreground">before you reach out.</span>
            </h1>
            <p className="text-muted-foreground text-base leading-relaxed max-w-sm">
              AI research, intent signals, and outreach sequences - built for teams that close on context, not volume.
            </p>
            <p className="text-muted-foreground text-xs">Glial · by Innovize AI</p>
          </div>

          <div className="space-y-4">
            {features.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-md inverse-raised flex items-center justify-center flex-shrink-0">
                  <Icon className="w-3.5 h-3.5 text-primary" />
                </div>
                <span className="text-muted-foreground/70 text-sm">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10">
          <p className="text-muted-foreground text-xs">© 2026 Innovize AI. All rights reserved.</p>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-16 bg-card">
        <div className="w-full max-w-sm space-y-8">
          {/* Mobile logo */}
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center">
              <Zap className="w-3.5 h-3.5 text-primary-foreground" />
            </div>
            <div>
              <span className="font-semibold text-base tracking-tight">Glial</span>
              <span className="text-muted-foreground text-xs font-medium ml-1.5">by Innovize AI</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Sign in
            </h2>
            <p className="text-sm text-muted-foreground">
              Enter your credentials to access your workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
                className="h-11 bg-muted/50 border-border focus-visible:ring-primary"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  className="h-11 pr-10 bg-muted/50 border-border focus-visible:ring-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-error/10 border border-error/25">
                <div className="w-1.5 h-1.5 rounded-full bg-error flex-shrink-0" />
                <p className="text-xs text-error">{error}</p>
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-11 font-semibold text-sm transition-all"
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <Spinner size="md" />
                  {LOADING_STEPS[loadingStep]}
                </span>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
