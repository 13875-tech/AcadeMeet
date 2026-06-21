"use client"

import { LogOut, X, LayoutDashboard, ChevronLeft, ChevronRight } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { useState } from "react"
import { useStore } from "@/lib/store"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

interface NavItem {
  icon: LucideIcon
  label: string
  active?: boolean
  badge?: number
}

interface DashboardSidebarProps {
  isOpen: boolean
  onToggle: () => void
  navItems: NavItem[]
  role: string
  userName: string
  userEmail: string
  onNavigate?: (view: string) => void
  onLogout?: () => void
}

export function DashboardSidebar({
  isOpen,
  onToggle,
  navItems,
  role,
  userName,
  userEmail,
  onNavigate,
  onLogout
}: DashboardSidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const { logout, currentUser } = useStore()

  const handleLogout = () => {
    logout()
    onLogout?.()
  }

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed)
  }

  const SidebarContent = (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className={cn("flex h-16 items-center px-4 border-b border-white/10", isCollapsed ? "justify-center" : "justify-between")}>
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-primary/20 flex items-center justify-center border border-primary/50 text-primary shrink-0">
            <LayoutDashboard className="h-5 w-5" />
          </div>
          {!isCollapsed && <span className="font-bold text-lg tracking-tight transition-opacity duration-300">AcadeMeet</span>}
        </div>

        {/* Mobile Close */}
        <Button variant="ghost" size="icon" className="md:hidden text-muted-foreground" onClick={onToggle}>
          <X className="h-5 w-5" />
        </Button>
      </div>

      {/* User Profile */}
      <div className="p-4" onClick={() => onNavigate?.('Settings')} role="button">
        <div className={cn("flex cursor-pointer items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5 transition-all duration-300 hover:bg-white/10", isCollapsed && "justify-center p-2")}>
          <Avatar className="h-10 w-10 border border-primary/20">
            <AvatarImage src={currentUser?.avatar || `/placeholder.svg?height=40&width=40`} />
            <AvatarFallback className="bg-primary/20 text-primary font-bold">
              {userName.split(" ").map(n => n[0]).join("")}
            </AvatarFallback>
          </Avatar>
          {!isCollapsed && (
            <div className="flex-1 overflow-hidden transition-opacity duration-300">
              <p className="truncate text-sm font-semibold text-foreground">{userName}</p>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px] h-4 px-1 py-0 border-primary/30 text-primary uppercase tracking-wider">{role}</Badge>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {!isCollapsed && (
          <div className="px-3 mb-2 transition-opacity duration-300">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest">Menu</p>
          </div>
        )}
        <TooltipProvider delayDuration={0}>
          {navItems.map((item) => (
            <Tooltip key={item.label}>
              <TooltipTrigger
                onClick={() => onNavigate?.(item.label)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group relative overflow-hidden",
                  item.active
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/5",
                  isCollapsed && "justify-center px-2"
                )}
              >
                {item.active && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-r-full shadow-[0_0_10px_rgba(var(--primary),0.5)]" />
                )}
                <item.icon className={cn("h-5 w-5 shrink-0 transition-colors", item.active && "text-primary glow")} />
                {!isCollapsed && (
                  <>
                    <span className="flex-1 text-left text-sm transition-opacity duration-300">{item.label}</span>
                    {item.badge && (
                      <Badge className="bg-primary text-primary-foreground h-5 px-1.5 shadow-sm">{item.badge}</Badge>
                    )}
                  </>
                )}
              </TooltipTrigger>
              {isCollapsed && <TooltipContent side="right">{item.label}</TooltipContent>}
            </Tooltip>
          ))}
        </TooltipProvider>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-white/10 space-y-2">
        {/* Collapse Toggle (Desktop) */}
        <Button
          variant="ghost"
          size="sm"
          className={cn("w-full hidden md:flex", isCollapsed ? "justify-center" : "justify-start gap-3")}
          onClick={toggleCollapse}
        >
          {isCollapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
          {!isCollapsed && <span>Collapse</span>}
        </Button>

        <Button
          variant="ghost"
          className={cn("w-full flex items-center text-muted-foreground hover:bg-white/5 hover:text-destructive transition-colors", isCollapsed ? "justify-center px-0" : "justify-start gap-3 px-3")}
          onClick={handleLogout}
        >
          <LogOut className="h-5 w-5 shrink-0" />
          {!isCollapsed && <span>Sign Out</span>}
        </Button>
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 md:hidden" onClick={onToggle} />}

      <div
        className={cn(
          "fixed top-0 left-0 z-50 h-full glass border-r bg-background/50 transition-all duration-300 ease-in-out",
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
          isCollapsed ? "w-20" : "w-64"
        )}
      >
        {SidebarContent}
      </div>

      {/* Spacer to push content */}
      <div className={cn("hidden md:block transition-all duration-300", isCollapsed ? "w-20" : "w-64")} />
    </>
  )
}
