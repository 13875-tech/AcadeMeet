"use client"

import { useState, useEffect } from "react"
import { AuthPage, AuthData } from "@/components/auth-page"
import { StudentDashboard } from "@/components/dashboards/student-dashboard"
import { SupervisorDashboard } from "@/components/dashboards/supervisor-dashboard"
import { CoordinatorDashboard } from "@/components/dashboards/coordinator-dashboard"
import { AdminDashboard } from "@/components/dashboards/admin-dashboard"
import { useStore, UserRole } from "@/lib/store"

export default function Home() {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null)
  const { signIn, signup, logout, error, currentUser, initialize, setupAuthListener, isInitialized, isLoading, isRecovering } = useStore()

  useEffect(() => {
    // Setup auth listener
    const unsubscribe = setupAuthListener()

    // Check initial session
    initialize()

    return () => unsubscribe()
  }, [])

  // Automatically sync selectedRole with currentUser's role when they log in
  useEffect(() => {
    if (currentUser) {
      const pendingRole = localStorage.getItem('pending_role') as UserRole | null

      if (pendingRole) {
        // Exception: Allow 'admin' to login via 'coordinator' portal
        const isMismatch = currentUser.role !== pendingRole && !(pendingRole === 'coordinator' && currentUser.role === 'admin')

        if (isMismatch) {
          logout()
          useStore.setState({
            error: `Access Denied: You are registered as a ${currentUser.role}. Please use the correct portal.`
          })
          localStorage.removeItem('pending_role')
          return
        }
        localStorage.removeItem('pending_role')
      }

      if (!selectedRole) {
        setSelectedRole(currentUser.role)
      }
    }
  }, [currentUser, selectedRole, logout])

  const handleLogin = async (data: AuthData) => {
    if (data.isSignup) {
      await signup({
        email: data.email,
        role: data.role,
        name: data.name,
        password: data.password,
        department: data.department || 'General'
      })
    } else {
      await signIn(data.email, data.password || "")

      // Check if the logged-in user's role matches the selected portal
      const user = useStore.getState().currentUser

      // Exception: Allow 'admin' to login via 'coordinator' portal
      const isMismatch = user && user.role !== data.role && !(data.role === 'coordinator' && user.role === 'admin')

      if (isMismatch) {
        logout()
        // We need to set the error in the store so it shows up on the AuthPage
        useStore.setState({
          error: `Access Denied: You are registered as a ${user!.role}. Please use the correct portal.`
        })
        return
      }
    }
  }

  const handleLogout = () => {
    logout()
    setSelectedRole(null)
  }

  // Loading state while checking auth
  if (!isInitialized || (isLoading && !currentUser)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="text-muted-foreground animate-pulse">Initializing Portal...</p>
        </div>
      </div>
    )
  }

  // If not logged in or no role detected yet, or in password recovery mode, show AuthPage
  if (!currentUser || !selectedRole || isRecovering) {
    return <AuthPage onLogin={handleLogin} error={error} />
  }
  // Check verification status
  if (currentUser && !currentUser.is_verified) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="max-w-md w-full glass p-8 rounded-xl border-l-4 border-l-yellow-500 flex flex-col items-center text-center space-y-4">
          <div className="h-16 w-16 bg-yellow-500/10 rounded-full flex items-center justify-center mb-2">
            <span className="text-3xl">⏳</span>
          </div>
          <h1 className="text-2xl font-bold text-foreground">Verification Pending</h1>
          <p className="text-muted-foreground">
            Your account is currently under review by the administrator.
            You will be able to access the dashboard once your account is verified.
          </p>
          <div className="pt-4 w-full">
            <button
              onClick={handleLogout}
              className="w-full py-2 px-4 bg-secondary hover:bg-secondary/80 text-secondary-foreground rounded-lg transition-colors"
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {selectedRole === "student" && <StudentDashboard onBack={handleLogout} />}
      {selectedRole === "supervisor" && <SupervisorDashboard onBack={handleLogout} />}
      {selectedRole === "coordinator" && <CoordinatorDashboard onBack={handleLogout} />}
      {selectedRole === "admin" && <AdminDashboard onBack={handleLogout} />}
    </div>
  )
}
