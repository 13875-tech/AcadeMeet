"use client"

import { Menu, Bell, Search, Settings, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useStore } from "@/lib/store"
import { formatDistanceToNow } from "date-fns"

interface DashboardHeaderProps {
  onBack: () => void
  title: string
  user?: { name: string; role: string }
  onMenuClick?: () => void
  onNavigate?: (view: string) => void
  onLogout?: () => void
}

export function DashboardHeader({ onBack, title, user, onMenuClick, onNavigate, onLogout }: DashboardHeaderProps) {
  const { currentUser, notifications, markNotificationRead } = useStore()

  const userNotifications = notifications.filter((n) => n.user_id === currentUser?.id)
  const unreadCount = userNotifications.filter((n) => !n.read).length

  return (
    <header className="h-16 border-b border-white/10 bg-card/50 backdrop-blur-md flex items-center justify-between px-4 md:px-6 sticky top-0 z-10">
      <div className="flex items-center gap-4">
        {onMenuClick && (
          <Button variant="ghost" size="icon" className="md:hidden" onClick={onMenuClick}>
            <Menu className="h-5 w-5" />
          </Button>
        )}
        <h2 className="text-lg font-semibold text-foreground tracking-tight">{title}</h2>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative hidden md:block group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input
            placeholder="Search..."
            className="pl-9 w-64 bg-black/20 border-white/5 focus:border-primary/50 transition-all text-sm rounded-full"
          />
        </div>

        <div className="h-8 w-[1px] bg-white/10 mx-2 hidden md:block" />

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative hover:bg-white/5 rounded-full">
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <Badge className="absolute top-1 right-1 h-3 w-3 p-0 flex items-center justify-center bg-primary rounded-full border-2 border-background animate-pulse" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-0" align="end">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <span className="font-semibold text-sm">Notifications</span>
              {unreadCount > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {unreadCount} unread
                </Badge>
              )}
            </div>
            <div className="max-h-[300px] overflow-y-auto">
              {userNotifications.filter(n => !n.read).length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  No notifications yet.
                </div>
              ) : (
                <div className="flex flex-col">
                  {userNotifications
                    .filter(n => !n.read)
                    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                    .map((notification) => (
                      <div
                        key={notification.id}
                        className={`flex flex-col gap-1 p-4 border-b border-white/5 last:border-0 transition-colors ${!notification.read ? "bg-primary/5 hover:bg-primary/10 cursor-pointer" : "opacity-70"
                          }`}
                        onClick={() => {
                          if (!notification.read) {
                            markNotificationRead(notification.id)
                          }
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-medium text-sm leading-none flex items-center gap-2">
                            {notification.title}
                            {!notification.read && <span className="h-2 w-2 rounded-full bg-primary flex-shrink-0" />}
                          </span>
                          <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                            {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2">{notification.message}</p>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </PopoverContent>
        </Popover>

        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div
                className="hidden md:flex items-center gap-3 ml-2 pl-2 border-l border-white/10 cursor-pointer hover:bg-white/5 p-2 rounded-lg transition-colors"
                role="button"
              >
                <div className="text-right">
                  <p className="text-sm font-medium leading-none">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.role}</p>
                </div>
                <Avatar className="h-8 w-8 border border-white/10">
                  <AvatarImage src={currentUser?.avatar || ''} />
                  <AvatarFallback className="bg-primary/20 text-xs font-bold text-primary">{user.name.charAt(0)}</AvatarFallback>
                </Avatar>
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 mt-2">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onNavigate?.('Settings')} className="cursor-pointer">
                Profile Information
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onNavigate?.('Settings')} className="cursor-pointer">
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onLogout || onBack} className="cursor-pointer text-destructive focus:text-destructive">
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </header>
  )
}
