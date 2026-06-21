"use client"

import { useState } from "react"
import { Users, Shield, CheckCircle2, XCircle, Search, Filter, LogOut, Lock } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { useStore } from "@/lib/store"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface AdminDashboardProps {
    onBack: () => void
}

export function AdminDashboard({ onBack }: AdminDashboardProps) {
    const { users, verifyUser, isLoading, currentUser } = useStore()
    const [searchTerm, setSearchTerm] = useState("")
    const [filterRole, setFilterRole] = useState<"all" | "student" | "supervisor" | "coordinator">("all")

    // Filter users based on search and role
    const filteredUsers = users.filter(user => {
        const name = user.name || ""
        const email = user.email || ""
        const matchesSearch = name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            email.toLowerCase().includes(searchTerm.toLowerCase())
        const matchesRole = filterRole === "all" || user.role === filterRole
        const isSelf = user.id === currentUser?.id
        return matchesSearch && matchesRole && !isSelf
    }).sort((a, b) => {
        // pending users first
        if (a.is_verified === b.is_verified) return 0
        return a.is_verified ? 1 : -1
    })

    // Count pending unverified users (excluding admins, though admins also need verification if not manual)
    const pendingCount = users.filter(u => !u.is_verified && u.role !== 'admin').length

    const handleVerify = async (userId: string, status: boolean) => {
        await verifyUser(userId, status)
    }

    return (
        <div className="min-h-screen bg-background p-6">
            <div className="max-w-7xl mx-auto space-y-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
                            <Shield className="h-8 w-8 text-primary" />
                            System Administration
                        </h1>
                        <p className="text-muted-foreground">Master control panel for user verification and system access</p>
                    </div>
                    <div className="flex items-center gap-4">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <div className="flex items-center gap-4 cursor-pointer hover:bg-white/5 p-2 rounded-lg transition-colors" role="button">
                                    <div className="text-right hidden md:block">
                                        <p className="text-sm font-medium">{currentUser?.name}</p>
                                        <p className="text-xs text-muted-foreground">Super Admin</p>
                                    </div>
                                    <Avatar>
                                        <AvatarImage src={currentUser?.avatar || ''} />
                                        <AvatarFallback className="bg-primary text-primary-foreground">AD</AvatarFallback>
                                    </Avatar>
                                </div>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56 mt-2">
                                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={onBack} className="cursor-pointer text-destructive focus:text-destructive">
                                    <LogOut className="h-4 w-4 mr-2" />
                                    Log out
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <Button variant="outline" size="icon" onClick={onBack} className="hidden md:flex">
                            <LogOut className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card className="glass border-l-4 border-l-primary">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">Total Users</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-4xl font-bold">{users.length}</div>
                        </CardContent>
                    </Card>
                    <Card className="glass border-l-4 border-l-yellow-500">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Requests</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-4xl font-bold text-yellow-500">{pendingCount}</div>
                            <p className="text-xs text-muted-foreground mt-1">Requiring immediate attention</p>
                        </CardContent>
                    </Card>
                    <Card className="glass border-l-4 border-l-destructive">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">System Status</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center gap-2 text-green-500 font-bold text-lg">
                                <CheckCircle2 className="h-5 w-5" /> Operational
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">Database connection active</p>
                        </CardContent>
                    </Card>
                </div>

                <Card className="glass">
                    <CardHeader>
                        <CardTitle>User Verification Queue</CardTitle>
                        <CardDescription>Review and approve new account registrations</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex flex-col md:flex-row gap-4 mb-6">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Search by name or email..."
                                    className="pl-9 h-10 bg-white/5 border-white/10"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <Tabs defaultValue="all" onValueChange={(v) => setFilterRole(v as any)} className="w-[500px]">
                                <TabsList className="grid w-full grid-cols-4 bg-muted/20">
                                    <TabsTrigger value="all">All</TabsTrigger>
                                    <TabsTrigger value="student">Student</TabsTrigger>
                                    <TabsTrigger value="supervisor">Faculty</TabsTrigger>
                                    <TabsTrigger value="coordinator">Coord</TabsTrigger>
                                </TabsList>
                            </Tabs>
                        </div>

                        <div className="rounded-lg border border-white/10 overflow-hidden">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-white/5 text-muted-foreground uppercase text-xs font-bold tracking-wider">
                                    <tr>
                                        <th className="px-6 py-4">Identity</th>
                                        <th className="px-6 py-4">Role Request</th>
                                        <th className="px-6 py-4">Department</th>
                                        <th className="px-6 py-4">Status</th>
                                        <th className="px-6 py-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {filteredUsers.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                                                <div className="flex flex-col items-center gap-2">
                                                    <Search className="h-8 w-8 opacity-20" />
                                                    <p>No matching users found</p>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredUsers.map((user) => (
                                            <tr key={user.id} className="group hover:bg-white/5 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <Avatar className="h-9 w-9">
                                                            <AvatarImage src={user.avatar || `/placeholder.svg?height=36&width=36`} />
                                                            <AvatarFallback className="bg-primary/20 text-primary">{user.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                                                        </Avatar>
                                                        <div>
                                                            <p className="font-semibold text-foreground">{user.name}</p>
                                                            <p className="text-xs text-muted-foreground">{user.email}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <Badge variant="outline" className={`capitalize ${user.role === 'coordinator' ? 'border-purple-500/50 text-purple-500' :
                                                        user.role === 'supervisor' ? 'border-blue-500/50 text-blue-500' :
                                                            'border-white/20'
                                                        }`}>
                                                        {user.role}
                                                    </Badge>
                                                </td>
                                                <td className="px-6 py-4 text-muted-foreground">
                                                    {user.department || "—"}
                                                </td>
                                                <td className="px-6 py-4">
                                                    {user.is_verified ? (
                                                        <Badge className="bg-green-500/15 text-green-500 hover:bg-green-500/25 border-0">
                                                            Verified
                                                        </Badge>
                                                    ) : (
                                                        <Badge className="bg-yellow-500/15 text-yellow-500 hover:bg-yellow-500/25 border-0 animate-pulse">
                                                            Pending Review
                                                        </Badge>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    {!user.is_verified && (
                                                        <div className="flex items-center justify-end gap-2">
                                                            <Button
                                                                size="sm"
                                                                className="h-8 bg-green-600 hover:bg-green-700 text-white shadow-lg shadow-green-900/20"
                                                                onClick={() => handleVerify(user.id, true)}
                                                                disabled={isLoading}
                                                            >
                                                                <CheckCircle2 className="h-4 w-4 mr-1.5" />
                                                                Approve
                                                            </Button>
                                                        </div>
                                                    )}
                                                    {user.is_verified && (
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            className="h-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                                            onClick={() => handleVerify(user.id, false)}
                                                            disabled={isLoading}
                                                        >
                                                            <Lock className="h-3 w-3 mr-1.5" />
                                                            Revoke Access
                                                        </Button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
