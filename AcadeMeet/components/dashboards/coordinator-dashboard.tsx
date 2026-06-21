"use client"

import React, { useState, useEffect, useRef } from "react"
import {
  Calendar as CalendarIcon,
  Users,
  BarChart3,
  Settings,
  Download,
  Filter,
  Search,
  TrendingUp,
  AlertTriangle,
  FileText,
  Bell,
  UserPlus,
  Building2,
  Clock,
  ArrowRight
} from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { DashboardHeader } from "@/components/dashboard-header"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { useStore } from "@/lib/store"
import { toast } from "sonner"
import { format } from "date-fns"
import { cn } from "@/lib/utils"

function ScheduleMeetingForm({ users, onClose }: { users: any[], onClose: () => void }) {
  const [date, setDate] = useState<Date>()
  const [isLoading, setIsLoading] = useState(false)
  const [isCalendarOpen, setIsCalendarOpen] = useState(false)
  const [studentId, setStudentId] = useState("")
  const [supervisorId, setSupervisorId] = useState("")
  const { addMeeting } = useStore()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    const formData = new FormData(e.target as HTMLFormElement)

    if (!date) {
      toast.error("Please select a date")
      setIsLoading(false)
      return
    }

    if (!studentId || !supervisorId) {
      toast.error("Please select both a student and a supervisor")
      setIsLoading(false)
      return
    }

    try {
      await addMeeting({
        title: formData.get('title') as string,
        date: format(date, 'yyyy-MM-dd'),
        time: formData.get('time') as string,
        student_id: studentId,
        supervisor_id: supervisorId,
        type: 'in-person',
        participants: [studentId, supervisorId]
      })

      toast.success("Meeting scheduled & emails sent")
      onClose()
    } catch (error: any) {
      toast.error(`Failed to schedule: ${error.message || "Unknown error"}`)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 py-4">
      <div className="space-y-2">
        <Label>Topic</Label>
        <Input name="title" required placeholder="Thesis Review" className="bg-white/5 border-white/10" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2 flex flex-col">
          <Label className="mb-2">Date</Label>
          <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant={"outline"}
                className={cn(
                  "w-full justify-start text-left font-normal bg-white/5 border-white/10",
                  !date && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {date ? format(date, "PPP") : <span>Pick a date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={date}
                onSelect={(d) => {
                  setDate(d)
                  setIsCalendarOpen(false)
                }}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
        <div className="space-y-2">
          <Label>Time</Label>
          <Input name="time" type="time" required className="bg-white/5 border-white/10" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Student</Label>
          <Select value={studentId} onValueChange={setStudentId}>
            <SelectTrigger className="bg-white/5 border-white/10">
              <SelectValue placeholder="Select Student" />
            </SelectTrigger>
            <SelectContent>
              {users.filter(u => u.role === 'student').map(s => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Supervisor</Label>
          <Select value={supervisorId} onValueChange={setSupervisorId}>
            <SelectTrigger className="bg-white/5 border-white/10">
              <SelectValue placeholder="Select Faculty" />
            </SelectTrigger>
            <SelectContent>
              {users.filter(u => u.role === 'supervisor').map(s => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <DialogFooter>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Scheduling..." : "Confirm Schedule"}
        </Button>
      </DialogFooter>
    </form>
  )
}

interface CoordinatorDashboardProps {
  onBack: () => void
}

export function CoordinatorDashboard({ onBack }: CoordinatorDashboardProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [currentView, setCurrentView] = useState("Overview")
  const [selectedSupervisorId, setSelectedSupervisorId] = useState<string | null>(null)

  const { currentUser, users, meetings, signup, projects = [] } = useStore() // Ensure projects has default
  const [isAddSupervisorOpen, setIsAddSupervisorOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [pushEnabled, setPushEnabled] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPushEnabled(Notification.permission === 'granted')
    }
  }, [])

  // Report Calculations
  const activeTheses = projects.filter(p => p.status !== 'pending').length
  const totalSubmissions = projects.length

  // Calculate average progress
  const avgProgress = projects.length > 0
    ? Math.round(projects.reduce((acc, curr) => acc + curr.progress, 0) / projects.length)
    : 0

  // Progress buckets for chart [0-20, 21-40, 41-60, 61-80, 81-100]
  const progressBuckets = [0, 0, 0, 0, 0]
  projects.forEach(p => {
    const bucketIndex = Math.min(Math.floor((p.progress - 1) / 20), 4)
    if (bucketIndex >= 0) progressBuckets[bucketIndex]++
  })
  const maxBucket = Math.max(...progressBuckets, 1) // Avoid divide by zero

  // Recent completed milestones
  const allMilestones = projects.flatMap(p =>
    p.milestones
      .filter(m => m.completed)
      .map(m => ({
        ...m,
        projectName: p.title,
        studentName: users.find(u => u.id === p.student_id)?.name || "Unknown Student",
        projectId: p.id
      }))
  ).slice(0, 5) // Take first 5 for now since we don't have completed_at dates to sort strictly


  // Export Functionality
  const handleExport = () => {
    const headers = ["ID", "Title", "Date", "Supervisor", "Student", "Status"]
    const rows = meetings.map(m => [m.id, m.title, m.date, m.supervisor_id || 'N/A', m.student_id || 'N/A', m.status])

    const csvContent = "data:text/csv;charset=utf-8,"
      + headers.join(",") + "\n"
      + rows.map(e => e.join(",")).join("\n")

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", "program_report.csv")
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Add Supervisor Functionality
  const handleAddSupervisor = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    const formData = new FormData(e.target as HTMLFormElement)

    try {
      await signup({
        email: formData.get("email") as string,
        password: "password123", // Default password
        name: formData.get("name") as string,
        role: "supervisor",
        department: formData.get("department") as string
      })
      setIsAddSupervisorOpen(false)
      // In a real app we'd show a generic toast here
      alert("Supervisor added successfully!")
    } catch (error) {
      console.error(error)
      alert("Failed to add supervisor.")
    } finally {
      setIsLoading(false)
    }
  }

  const allStudents = users.filter(u => u.role === 'student')
  const supervisors = users.filter(u => u.role === 'supervisor').map(s => ({
    ...s,
    students: 5, // Mock metric
    avgProgress: 65, // Mock metric
    meetingsThisMonth: meetings.filter(m => m.supervisor_id === s.id).length,
    status: "active" as const
  }))

  const coordinatorNavItems = [
    { icon: BarChart3, label: "Overview", active: currentView === "Overview" },
    { icon: Users, label: "Supervisors", active: currentView === "Supervisors" },
    { icon: CalendarIcon, label: "All Meetings", active: currentView === "All Meetings" },
    { icon: FileText, label: "Reports", active: currentView === "Reports" },
    { icon: Settings, label: "Settings", active: currentView === "Settings" },
  ]

  const renderContent = () => {
    switch (currentView) {
      case "Overview":
        return (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Program Overview</h1>
                <p className="text-muted-foreground">Monitor all supervisors, students, and meetings</p>
              </div>
              <div className="flex items-center gap-2">
                <Select defaultValue="all">
                  <SelectTrigger className="w-40 bg-card border-white/10">
                    <SelectValue placeholder="Department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Departments</SelectItem>
                    <SelectItem value="cs">Computer Science</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" className="border-white/10 hover:bg-white/5" onClick={handleExport}>
                  <Download className="mr-2 h-4 w-4" />
                  Export Report
                </Button>

                <Dialog>
                  <DialogTrigger asChild>
                    <Button>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      Schedule Meeting
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="bg-black/90 border-white/10 text-white">
                    <DialogHeader>
                      <DialogTitle>Schedule a Meeting</DialogTitle>
                      <DialogDescription>Arrange a session between a student and supervisor.</DialogDescription>
                    </DialogHeader>
                    <ScheduleMeetingForm users={users} onClose={() => { }} />
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <Card className="glass cursor-pointer hover:bg-white/10 transition-colors" onClick={() => setCurrentView("Reports")}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Users className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-foreground">{allStudents.length}</p>
                      <p className="text-sm text-muted-foreground">Total Students</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="glass cursor-pointer hover:bg-white/10 transition-colors" onClick={() => setCurrentView("Supervisors")}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center">
                      <Building2 className="h-5 w-5 text-accent" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-foreground">{supervisors.length}</p>
                      <p className="text-sm text-muted-foreground">Supervisors</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="glass cursor-pointer hover:bg-white/10 transition-colors" onClick={() => setCurrentView("All Meetings")}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-chart-3/10 flex items-center justify-center">
                      <CalendarIcon className="h-5 w-5 text-chart-3" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-foreground">{meetings.length}</p>
                      <p className="text-sm text-muted-foreground">Meetings</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )

      case "Supervisors":
        return (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Supervisors</h1>
                <p className="text-muted-foreground">Manage faculty members and their advisees</p>
              </div>
              <Dialog open={isAddSupervisorOpen} onOpenChange={setIsAddSupervisorOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <UserPlus className="mr-2 h-4 w-4" />
                    Add Supervisor
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-black/90 border-white/10 text-white">
                  <DialogHeader>
                    <DialogTitle>Add New Faculty Member</DialogTitle>
                    <DialogDescription>
                      Create a new account for a supervisor. They will receive an email with their default credentials.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleAddSupervisor} className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name</Label>
                      <Input id="name" name="name" placeholder="Dr. Jane Smith" required className="bg-white/5 border-white/10" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address</Label>
                      <Input id="email" name="email" type="email" placeholder="jane.smith@edu.com" required className="bg-white/5 border-white/10" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="department">Department</Label>
                      <Select name="department" defaultValue="Computer Science">
                        <SelectTrigger className="bg-white/5 border-white/10">
                          <SelectValue placeholder="Select Department" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Computer Science">Computer Science</SelectItem>
                          <SelectItem value="Engineering">Engineering</SelectItem>
                          <SelectItem value="Mathematics">Mathematics</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <DialogFooter>
                      <Button type="submit" disabled={isLoading}>
                        {isLoading ? "Adding..." : "Create Account"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <Card className="glass">
              <CardHeader className="flex flex-row items-center justify-between">
                <div className="relative w-full max-w-sm">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Search supervisors..." className="pl-9 bg-black/20 border-white/5" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {supervisors.map((supervisor) => (
                    <div
                      key={supervisor.id}
                      className="flex items-center gap-4 p-4 rounded-lg border border-white/5 hover:bg-white/5 transition-colors"
                    >
                      <Avatar className="h-12 w-12 border border-white/10">
                        <AvatarFallback className="bg-primary/20 text-primary font-bold">
                          {supervisor.avatar}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-foreground">{supervisor.name}</h4>
                        </div>
                        <p className="text-sm text-muted-foreground">{supervisor.department}</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-white/10 hover:bg-white/5"
                        onClick={() => {
                          setSelectedSupervisorId(supervisor.id)
                          setCurrentView("Supervisor Details")
                        }}
                      >
                        View Details
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )

      case "All Meetings":
        return (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-foreground">All Meetings</h1>
                <p className="text-muted-foreground">Schedule analysis across departments</p>
              </div>
            </div>
            <Card className="glass">
              <CardContent className="p-6">
                <div className="space-y-4">
                  {meetings.map((meeting: any) => (
                    <div key={meeting.id} className="flex items-center justify-between p-4 border border-white/5 rounded-lg">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center">
                          <CalendarIcon className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <h4 className="font-medium text-foreground">{meeting.title}</h4>
                          <p className="text-sm text-muted-foreground">{meeting.supervisor} with {meeting.student}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-foreground">{meeting.date}</p>
                        <Badge variant="outline">{meeting.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )

      case "Reports":
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground">System Reports</h1>
              <p className="text-muted-foreground">Detailed analysis of program performance</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="glass md:col-span-2">
                <CardHeader>
                  <CardTitle>Program Completion Rate</CardTitle>
                  <CardDescription>Student progress distribution (Average: {avgProgress}%)</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[200px] flex items-end justify-around gap-2 px-4">
                    {progressBuckets.map((count, i) => {
                      const height = (count / maxBucket) * 100
                      const range = `${i * 20 + 1}-${(i + 1) * 20}%`
                      return (
                        <div key={i} className="w-full bg-primary/20 hover:bg-primary/40 transition-colors rounded-t-sm relative group">
                          <div style={{ height: `${height}%` }} className="absolute bottom-0 w-full bg-primary rounded-t-sm transition-all duration-500"></div>
                          <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                            {count} Students ({range})
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <div className="flex justify-between mt-2 text-xs text-muted-foreground px-2">
                    <span>0-20%</span><span>21-40%</span><span>41-60%</span><span>61-80%</span><span>81-100%</span>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-6">
                <Card className="glass">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg">Total Projects</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold">{totalSubmissions}</div>
                    <p className="text-xs text-green-500 flex items-center mt-1">
                      <TrendingUp className="h-3 w-3 mr-1" /> Active this semester
                    </p>
                  </CardContent>
                </Card>
                <Card className="glass">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg">Active Theses</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold">{activeTheses}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Across {Array.from(new Set(users.map(u => u.department))).length} departments
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>

            <Card className="glass">
              <CardHeader>
                <CardTitle>Recent Completed Milestones</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {allMilestones.length === 0 ? (
                    <div className="text-center text-muted-foreground py-4">No milestones completed yet.</div>
                  ) : (
                    allMilestones.map((m, i) => (
                      <div key={i} className="flex items-center justify-between border-b border-white/5 pb-4 last:border-0">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-green-500/20 flex items-center justify-center text-green-500">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-medium text-sm">{m.title}</p>
                            <p className="text-xs text-muted-foreground">Student: {m.studentName} • Project: {m.projectName}</p>
                          </div>
                        </div>
                        <span className="text-xs text-muted-foreground">Due: {m.dueDate}</span>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )

      case "Settings":
        return <SettingsView />

      case "Supervisor Details":
        const selectedSupervisor = users.find(u => u.id === selectedSupervisorId)
        if (!selectedSupervisor) return <div>Supervisor not found</div>

        const supervisorStudents = projects.filter(p => users.find(u => u.id === p.student_id)).map(p => {
          const student = users.find(u => u.id === p.student_id)
          // We need to verify if this project is supervised by the selected supervisor
          // Currently projects don't have supervisor_id directly on them in the mock data structure usually, 
          // but assuming 'myStudents' logic: supervisor tracks students assigned to them.
          // Let's assume meetings or a direct link. 
          // Based on schema `projects` has `student_id`. `users` has `role`.
          // Let's filter students by checking if they have meetings with this supervisor or if we just assign them all for now.
          // Better: Filter `users` where role is student and maybe we add a `supervisor_id` to student mock data or project? 
          // The store `projects` just has `student_id`.
          // Let's rely on meetings to find relationship or just show all students for this demo if assignment isn't explicit in store.
          // Wait, `meetings` has `supervisor_id` and `student_id`.
          // Actually, let's mock it: show students who have had meetings with this supervisor.
          const hasMeeting = meetings.some(m => m.supervisor_id === selectedSupervisor.id && m.student_id === student?.id)
          return hasMeeting ? { ...student, projectTitle: p.title, progress: p.progress } : null
        }).filter(Boolean) as any[]

        // Fallback: If no meetings, just show some students for demo purposes (e.g. first 3 students)
        const displayStudents = supervisorStudents.length > 0 ? supervisorStudents : users.filter(u => u.role === 'student').slice(0, 3).map(s => {
          const p = projects.find(proj => proj.student_id === s.id)
          return { ...s, projectTitle: p?.title || "Untitled Project", progress: p?.progress || 0 }
        })


        return (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={() => setCurrentView("Supervisors")}>
                <ArrowRight className="h-4 w-4 rotate-180 mr-2" />
                Back to List
              </Button>
              <h1 className="text-2xl font-bold text-foreground">{selectedSupervisor.name}</h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="glass md:col-span-1">
                <CardHeader>
                  <CardTitle>Profile</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center text-center space-y-4">
                  <Avatar className="h-32 w-32">
                    <AvatarFallback className="text-4xl bg-primary/20 text-primary">{selectedSupervisor.avatar || selectedSupervisor.name[0]}</AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="text-xl font-bold">{selectedSupervisor.name}</h3>
                    <p className="text-muted-foreground">{selectedSupervisor.department}</p>
                    <p className="text-sm text-muted-foreground">{selectedSupervisor.email}</p>
                  </div>
                  <div className="w-full grid grid-cols-2 gap-4 pt-4 text-center">
                    <div className="bg-white/5 p-3 rounded-lg">
                      <div className="text-2xl font-bold text-primary">{displayStudents.length}</div>
                      <div className="text-xs text-muted-foreground">Students</div>
                    </div>
                    <div className="bg-white/5 p-3 rounded-lg">
                      <div className="text-2xl font-bold text-accent">{meetings.filter(m => m.supervisor_id === selectedSupervisor.id).length}</div>
                      <div className="text-xs text-muted-foreground">Meetings</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="glass md:col-span-2">
                <CardHeader>
                  <CardTitle>Assigned Students</CardTitle>
                  <CardDescription>Students currently supervised by {selectedSupervisor.name}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {displayStudents.map((student: any) => (
                      <div key={student.id} className="flex items-center justify-between p-4 border border-white/5 rounded-lg">
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarFallback>{student.name[0]}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{student.name}</p>
                            <p className="text-xs text-muted-foreground">{student.projectTitle}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <Progress value={student.progress} className="w-24 h-2" />
                          <span className="text-sm">{student.progress}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )

      default:
        return (
          <div className="flex items-center justify-center h-64 text-muted-foreground">
            Section "{currentView}" is under construction.
          </div>
        )
    }
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <DashboardSidebar
        role="coordinator"
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        navItems={coordinatorNavItems}
        onNavigate={setCurrentView}
        onLogout={onBack}
        userName={currentUser?.name || "Coordinator"}
        userEmail={currentUser?.email || ""}
      />
      <main className={cn(
        "flex-1 transition-all duration-300 ease-in-out",
        sidebarOpen ? "ml-64" : "ml-20"
      )}>
        <DashboardHeader
          user={currentUser ? { name: currentUser.name, role: currentUser.role } : undefined}
          onBack={onBack}
          title={currentView}
          onMenuClick={() => setSidebarOpen(!sidebarOpen)}
          onNavigate={(view) => setCurrentView(view)}
          onLogout={onBack}
        />
        <div className="p-6">
          {renderContent()}
        </div>
      </main>
    </div>
  )
}

function SettingsView() {
  const { currentUser } = useStore()
  const [name, setName] = useState(currentUser?.name || "")
  const [isLoading, setIsLoading] = useState(false)
  const [pushEnabled, setPushEnabled] = useState(false)

  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const avatarInputRef = useRef<HTMLInputElement>(null)

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && currentUser?.id) {
      setIsUploadingAvatar(true)
      const { useStore } = await import('@/lib/store')
      await useStore.getState().uploadAvatar(currentUser.id, file)
      setIsUploadingAvatar(false)
    }
  }

  useEffect(() => {
    if (currentUser?.name) setName(currentUser.name)
  }, [currentUser])

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPushEnabled(Notification.permission === 'granted')
    }
  }, [])

  const handleSaveSettings = async () => {
    if (!currentUser) return
    setIsLoading(true)
    try {
      const { updateUser } = useStore.getState()
      await updateUser(currentUser.id, { name })
      toast.success("Profile updated successfully")
    } catch (error) {
      toast.error("Failed to update profile")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground">Configure system preferences</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="glass">
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>Manage how you receive alerts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="email-notifs">Email Notifications</Label>
              <Switch id="email-notifs" defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="push-notifs">Push Notifications</Label>
              <Switch
                id="push-notifs"
                checked={pushEnabled}
                onCheckedChange={async (checked) => {
                  if (checked) {
                    const permission = await Notification.requestPermission()
                    if (permission === 'granted') {
                      setPushEnabled(true)
                      toast.success("Push notifications enabled")
                    } else {
                      setPushEnabled(false)
                      toast.error("Permission denied")
                    }
                  } else {
                    setPushEnabled(false)
                  }
                }}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="weekly-digest">Weekly Digest</Label>
              <Switch id="weekly-digest" />
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader>
            <CardTitle>System Preferences</CardTitle>
            <CardDescription>General dashboard settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="dark-mode">Dark Mode</Label>
              <Switch id="dark-mode" defaultChecked disabled />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="auto-lock">Auto-lock Session</Label>
              <Switch id="auto-lock" defaultChecked />
            </div>
          </CardContent>
        </Card>

        <Card className="glass md:col-span-2">
          <CardHeader>
            <CardTitle>Profile Settings</CardTitle>
            <CardDescription>Update your personal information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center gap-6">
              <Avatar className="h-20 w-20 border-2 border-primary/20">
                <AvatarImage src={currentUser?.avatar || `/placeholder.svg?height=80&width=80`} />
                <AvatarFallback className="bg-primary/20 text-primary text-xl font-bold">
                  {currentUser?.name?.substring(0, 2).toUpperCase() || "US"}
                </AvatarFallback>
              </Avatar>
              <div className="space-y-2">
                <h3 className="font-semibold text-sm">Profile Picture</h3>
                <div className="flex items-center gap-2">
                  <Input
                    type="file"
                    className="hidden"
                    ref={avatarInputRef}
                    accept="image/*"
                    onChange={handleAvatarUpload}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={isUploadingAvatar}
                  >
                    {isUploadingAvatar ? "Uploading..." : "Upload New"}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">Recommended: Square image, max 2MB</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-white/5 border-white/10"
                />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input defaultValue={currentUser?.email || ""} disabled className="bg-white/5 border-white/10" />
              </div>
            </div>
            <div className="pt-2">
              <Button onClick={handleSaveSettings} disabled={isLoading}>
                {isLoading ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
