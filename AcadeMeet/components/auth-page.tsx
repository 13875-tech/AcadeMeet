"use client"

import { useState, useEffect } from "react"
import { GraduationCap, Users, Building2, ArrowRight, Brain } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { useStore } from "@/lib/store"

type UserRole = "student" | "supervisor" | "coordinator" | "admin"

export interface AuthData {
  role: UserRole
  email: string
  name?: string
  department?: string
  password?: string // Not used for now in store but good to have
  isSignup: boolean
}

interface AuthPageProps {
  onLogin: (data: AuthData) => void
  error: string | null
}

export function AuthPage({ onLogin, error }: AuthPageProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<UserRole>("student")
  const [isLogin, setIsLogin] = useState(true)
  const [isForgot, setIsForgot] = useState(false)
  const { signInWithGoogle, resetPassword, updatePassword, isRecovering } = useStore()



  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    // Gather form data
    const formData = new FormData(e.target as HTMLFormElement)
    const email = formData.get("email") as string
    const name = formData.get("name") as string
    const department = formData.get("department") as string
    const password = formData.get("password") as string

    if (isRecovering) {
      updatePassword(password)
      return
    }

    if (isForgot) {
      resetPassword(email)
      setIsForgot(false)
      setIsLogin(true)
      return
    }

    // Simulate network delay for UX
    setTimeout(() => {
      setIsLoading(false)
      onLogin({
        role: activeTab,
        email,
        name,
        department,
        password,
        isSignup: !isLogin
      })
    }, 1000)
  }

  const handleGoogleLogin = async () => {
    setIsLoading(true)
    try {
      await signInWithGoogle(activeTab)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full flex bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/20 via-background to-background">
      {/* Left Column - Branding (Hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-black/40 backdrop-blur-sm border-r border-white/10 p-12 flex-col justify-between overflow-hidden">
        {/* Background Orbs */}
        <div className="absolute top-[-20%] left-[-20%] w-[600px] h-[600px] bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-accent/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-8">
            <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center text-primary-foreground shadow-[0_0_20px_rgba(var(--primary),0.5)]">
              <GraduationCap className="h-6 w-6" />
            </div>
            <span className="text-2xl font-bold tracking-tight text-white">AcadeMeet</span>
          </div>
          <h1 className="text-5xl font-extrabold tracking-tight text-white mb-6 leading-tight">
            Elevate Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Academic Journey</span>
          </h1>
          <p className="text-lg text-white/70 max-w-md leading-relaxed">
            The next-generation platform for managing university research, scheduling meetings, and tracking academic progress with precision.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4 mt-auto max-h-[40%] overflow-y-auto custom-scrollbar pr-2">
          <div className="glass p-5 rounded-xl border-white/10 hover:border-primary/50 transition-colors group">
            <Users className="h-8 w-8 text-accent mb-3 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold text-white mb-1">Collaborative</h3>
            <p className="text-sm text-white/60">Seamless connection between students and supervisors.</p>
          </div>
          <div className="glass p-5 rounded-xl border-white/10 hover:border-primary/50 transition-colors group">
            <Building2 className="h-8 w-8 text-primary mb-3 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold text-white mb-1">Institutional</h3>
            <p className="text-sm text-white/60">Built for departmental oversight and management.</p>
          </div>
          <div className="glass p-5 rounded-xl border-primary/20 bg-primary/5 hover:border-primary/50 transition-colors group xl:col-span-2">
            <Brain className="h-8 w-8 text-primary mb-3 group-hover:scale-110 transition-transform animate-pulse" />
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-white">AI Study Insights</h3>
              <span className="text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider">New</span>
            </div>
            <p className="text-sm text-white/60">Analyze study habits, stress levels, and get personalized academic recommendations.</p>
          </div>
        </div>
      </div>

      {/* Right Column - Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 relative">
        <div className="w-full max-w-md space-y-8 relative z-10">
          <div className="text-center md:text-left">
            <h2 className="text-3xl font-bold tracking-tight mb-2">Welcome Back</h2>
            <p className="text-muted-foreground">Sign in to access your dashboard</p>
          </div>

          <Tabs defaultValue="student" className="w-full" onValueChange={(v) => setActiveTab(v as UserRole)}>
            <TabsList className="grid w-full grid-cols-3 bg-muted/50 p-1 rounded-xl">
              <TabsTrigger value="student" className="rounded-lg data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-lg text-xs md:text-sm">Student</TabsTrigger>
              <TabsTrigger value="supervisor" className="rounded-lg data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-lg text-xs md:text-sm">Faculty</TabsTrigger>
              <TabsTrigger value="coordinator" className="rounded-lg data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-lg text-xs md:text-sm">Coord</TabsTrigger>
            </TabsList>

            <div className="mt-8">
              <Card className="glass border-white/10">
                <CardHeader>
                  <CardTitle className="text-xl">
                    {/* Dynamic Title based on Active Tab and Auth Mode */}
                    {activeTab === "student" && (
                      <div className="flex items-center justify-between gap-2">
                        <span>
                          {isRecovering ? "Update Password" : isForgot ? "Reset Password" : isLogin ? "Student Portal" : "Student Registration"}
                        </span>
                        <Badge variant="secondary" className="bg-primary/20 text-primary text-[10px] animate-pulse">AI Powered</Badge>
                      </div>
                    )}
                    {activeTab === "supervisor" && (isRecovering ? "Update Password" : isForgot ? "Reset Password" : isLogin ? "Faculty Access" : "Faculty Registration")}
                    {activeTab === "coordinator" && (isRecovering ? "Update Password" : isForgot ? "Reset Password" : isLogin ? "Coordinator Access" : "Coordinator Registration")}
                  </CardTitle>
                  <CardDescription>
                    {isRecovering ? "Enter your new password below" : isForgot ? "Enter your email to receive a reset link" : isLogin ? "Enter your credentials to continue" : "Create an account to get started"}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {error && (
                    <div className={`p-3 rounded-lg mb-4 text-sm ${error.includes("successful") || error.includes("check your email") ? "bg-green-500/10 border border-green-500/20 text-green-500" : "bg-destructive/10 border border-destructive/20 text-destructive"}`}>
                      {error}
                    </div>
                  )}
                  <form onSubmit={handleLogin} className="space-y-4">
                    {!isLogin && (
                      <>
                        <div className="space-y-2">
                          <Label htmlFor="name">Full Name</Label>
                          <Input
                            id="name"
                            name="name"
                            type="text"
                            placeholder="John Doe"
                            className="bg-black/20 border-white/10 focus:border-primary/50"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="id-number">ID Number</Label>
                          <Input
                            id="id-number"
                            name="idNumber"
                            type="text"
                            placeholder={activeTab === 'student' ? "ST-123456" : "Fac-7890"}
                            className="bg-black/20 border-white/10 focus:border-primary/50"
                            required
                          />
                        </div>
                      </>
                    )}
                    {!isLogin && (activeTab === 'supervisor' || activeTab === 'coordinator') && (
                      <div className="space-y-2">
                        <Label htmlFor="department">Department Name</Label>
                        <Input
                          id="department"
                          name="department"
                          type="text"
                          placeholder="e.g. Computer Science"
                          className="bg-black/20 border-white/10 focus:border-primary/50"
                          required
                        />
                      </div>
                    )}
                    {!isForgot && !isRecovering && (
                      <div className="space-y-2">
                        <Label htmlFor="email">Email Address</Label>
                        <Input
                          id="email"
                          name="email"
                          type="email"
                          placeholder="name@university.edu"
                          className="bg-black/20 border-white/10 focus:border-primary/50"
                          required
                        />
                      </div>
                    )}
                    {isForgot && (
                      <div className="space-y-2">
                        <Label htmlFor="email">Email Address</Label>
                        <Input
                          id="email"
                          name="email"
                          type="email"
                          placeholder="name@university.edu"
                          className="bg-black/20 border-white/10 focus:border-primary/50"
                          required
                        />
                        <Button variant="link" size="sm" className="px-0 font-normal text-muted-foreground hover:text-primary" onClick={() => setIsForgot(false)}>
                          Back to login
                        </Button>
                      </div>
                    )}
                    {!isForgot && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="password">{isRecovering ? "New Password" : "Password"}</Label>
                          {isLogin && !isRecovering && (
                            <Button variant="link" size="sm" className="px-0 font-normal text-muted-foreground hover:text-primary" onClick={() => { setIsForgot(true); setIsLogin(false); }}>
                              Forgot password?
                            </Button>
                          )}
                        </div>
                        <Input
                          id="password"
                          name="password"
                          type="password"
                          className="bg-black/20 border-white/10 focus:border-primary/50"
                          required
                        />
                      </div>
                    )}

                    <Button className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity text-black font-bold h-11 mt-4" disabled={isLoading}>
                      {isLoading ? (
                        <span className="flex items-center gap-2">
                          <span className="h-4 w-4 border-2 border-black/30 border-t-black rounded-full animate-spin"></span>
                          {isRecovering ? "Updating..." : isForgot ? "Sending..." : isLogin ? "Authenticating..." : "Creating Account..."}
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          {isRecovering ? "Update Password" : isForgot ? "Send Reset Link" : isLogin ? "Sign In" : "Create Account"} <ArrowRight className="h-4 w-4" />
                        </span>
                      )}
                    </Button>
                  </form>

                  <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t border-white/10"></span>
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-[#111] px-2 text-muted-foreground whitespace-nowrap">Or continue with</span>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    className="w-full bg-white/5 border-white/10 hover:bg-white/10 text-white font-medium h-11 transition-all flex items-center justify-center gap-3"
                    onClick={handleGoogleLogin}
                    disabled={isLoading}
                  >
                    <svg className="h-5 w-5" viewBox="0 0 24 24">
                      <path
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        fill="#4285F4"
                      />
                      <path
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        fill="#34A853"
                      />
                      <path
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                        fill="#FBBC05"
                      />
                      <path
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        fill="#EA4335"
                      />
                    </svg>
                    Google
                  </Button>

                  <div className="mt-6 text-center text-sm">
                    <span className="text-muted-foreground">
                      {isLogin ? "Don't have an account? " : "Already have an account? "}
                    </span>
                    <Button
                      variant="link"
                      className="p-0 text-primary font-semibold hover:text-accent transition-colors"
                      onClick={() => setIsLogin(!isLogin)}
                    >
                      {isLogin ? "Sign up" : "Sign in"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
