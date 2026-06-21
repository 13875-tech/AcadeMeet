"use client"

import React, { useState, useEffect } from "react"
import {
  Calendar,
  Clock,
  Users,
  Plus,
  Search,
  Filter,
  Video,
  MapPin,
  MoreVertical,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  MessageSquare,
  FileText,
  Bell,
  ArrowRight,
  Download,
  Send,
  Settings,
  User
} from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { DashboardHeader } from "@/components/dashboard-header"
import { ScheduleMeetingModal } from "@/components/schedule-meeting-modal"
import { StudentProfileView } from "@/components/student-profile-view"
import { useStore } from "@/lib/store"

interface SupervisorDashboardProps {
  onBack: () => void
}

export function SupervisorDashboard({ onBack }: SupervisorDashboardProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [currentView, setCurrentView] = useState("Schedule")
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false)
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null)
  const [activeChatId, setActiveChatId] = useState<string | null>(null)
  const [chatInput, setChatInput] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [profileName, setProfileName] = useState("")
  const [profileDepartment, setProfileDepartment] = useState("")
  const avatarInputRef = React.useRef<HTMLInputElement>(null)

  const [studentFilter, setStudentFilter] = useState<'all' | 'at-risk'>('all')

  const { currentUser, users, meetings, notifications, projects, documents, messages, updateMeetingStatus, addMessage } = useStore()

  // Filter Data
  const myStudents = users.filter(u => u.role === 'student')
  const filteredStudents = studentFilter === 'all'
    ? myStudents
    : myStudents.filter(u => projects.find(p => p.student_id === u.id)?.status === 'at-risk')

  const myMeetings = meetings.filter(m => m.supervisor_id === currentUser?.id)
  const upcomingMeetings = myMeetings
    .filter(m => new Date(m.date) >= new Date(new Date().setHours(0, 0, 0, 0)) && m.status !== 'cancelled')
    .sort((a, b) => new Date(a.date + ' ' + a.time).getTime() - new Date(b.date + ' ' + b.time).getTime())
  const pendingRequests = myMeetings.filter(m => m.status === 'pending')

  // Fetch Data on mount
  useEffect(() => {
    // Fetch documents for all students to populate reports
    myStudents.forEach(student => {
      const project = projects.find(p => p.student_id === student.id)
      if (project) {
        useStore.getState().fetchDocuments(project.id)
      }
    })
  }, [myStudents.length, projects.length])

  useEffect(() => {
    if (currentUser) {
      setProfileName(currentUser.name || "")
      setProfileDepartment(currentUser.department || "")
    }
  }, [currentUser])

  // Helper to get user name
  const getUserName = (id?: string) => users.find(u => u.id === id)?.name || 'Unknown User'

  const supervisorNavItems = [
    { icon: Calendar, label: "Schedule", active: currentView === "Schedule" },
    { icon: Users, label: "My Students", active: currentView === "My Students" },
    { icon: FileText, label: "Reports", active: currentView === "Reports" },
    { icon: MessageSquare, label: "Messages", active: currentView === "Messages" },
    { icon: Bell, label: "Notifications", badge: notifications.filter(n => !n.read).length, active: currentView === "Notifications" },
    { icon: Settings, label: "Settings", active: currentView === "Settings" },
  ]

  const handleAcceptRequest = (id: string) => {
    updateMeetingStatus(id, 'scheduled')
  }

  const handleDeclineRequest = (id: string) => {
    updateMeetingStatus(id, 'cancelled')
  }

  const getStudentProgress = (studentId: string) => {
    return projects.find(p => p.student_id === studentId)?.progress || 0
  }

  const handleViewProfile = (studentId: string) => {
    setSelectedStudentId(studentId)
    setCurrentView("Student Profile")
  }

  const handleSendChat = async () => {
    if (!chatInput.trim() || !activeChatId || !currentUser?.id) return
    setIsSending(true)
    try {
      await addMessage({
        sender_id: currentUser.id,
        receiver_id: activeChatId,
        content: chatInput.trim()
      })
      setChatInput("")
    } catch (error) {
      console.error("Failed to send chat:", error)
    } finally {
      setIsSending(false)
    }
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && currentUser?.id) {
      setIsUploadingAvatar(true)
      await useStore.getState().uploadAvatar(currentUser.id, file)
      setIsUploadingAvatar(false)
    }
  }

  const handleSaveProfile = async () => {
    if (currentUser?.id) {
      setIsSending(true)
      await useStore.getState().updateUser(currentUser.id, { name: profileName, department: profileDepartment })
      setIsSending(false)
    }
  }

  const activeChatStudent = users.find(u => u.id === activeChatId)
  const chatMessages = messages.filter(m =>
    (m.sender_id === currentUser?.id && m.receiver_id === activeChatId) ||
    (m.sender_id === activeChatId && m.receiver_id === currentUser?.id)
  ).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())

  const atRiskCount = projects.filter(p => p.status === 'at-risk').length

  const renderContent = () => {
    switch (currentView) {
      case "Schedule":
        return (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Welcome, {currentUser?.name || "Supervisor"}!</h1>
                <p className="text-muted-foreground">Manage your students and schedule meetings</p>
              </div>
              <Button
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
                onClick={() => setIsScheduleModalOpen(true)}
              >
                <Plus className="mr-2 h-4 w-4" />
                Schedule Meeting
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card
                className="glass cursor-pointer hover:bg-white/10 transition-colors"
                onClick={() => {
                  setStudentFilter('all')
                  setCurrentView("My Students")
                }}
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Users className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-foreground">{myStudents.length}</p>
                      <p className="text-sm text-muted-foreground">Active Students</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="glass">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center">
                      <Calendar className="h-5 w-5 text-accent" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-foreground">{upcomingMeetings.length}</p>
                      <p className="text-sm text-muted-foreground">Upcoming Meetings</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card
                className="glass cursor-pointer hover:bg-white/10 transition-colors"
                onClick={() => {
                  document.getElementById('pending-requests')?.scrollIntoView({ behavior: 'smooth' })
                }}
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-warning/10 flex items-center justify-center">
                      <Clock className="h-5 w-5 text-warning" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-foreground">{pendingRequests.length}</p>
                      <p className="text-sm text-muted-foreground">Pending Requests</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card
                className="glass cursor-pointer hover:bg-white/10 transition-colors"
                onClick={() => {
                  setStudentFilter('at-risk')
                  setCurrentView("My Students")
                }}
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-destructive/10 flex items-center justify-center">
                      <AlertTriangle className="h-5 w-5 text-destructive" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-foreground">{atRiskCount}</p>
                      <p className="text-sm text-muted-foreground">At-Risk Students</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <Card className="glass">
                  <CardHeader>
                    <CardTitle>Upcoming Meetings</CardTitle>
                    <CardDescription>Your schedule for the upcoming days</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {upcomingMeetings.length === 0 ? <p className="text-muted-foreground">No upcoming meetings.</p> : upcomingMeetings.map((meeting) => (
                      <div
                        key={meeting.id}
                        className="flex items-center gap-4 p-4 rounded-lg border border-white/5 bg-white/5 hover:bg-white/10 transition-colors"
                      >
                        <div className="text-center shrink-0 w-16">
                          <div className="text-xs text-muted-foreground">{new Date(meeting.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</div>
                          <div className="text-sm font-medium text-primary">{meeting.time}</div>
                        </div>
                        <div className="h-full w-px bg-white/10" />
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          {meeting.type === "online" ? <Video className="h-5 w-5 text-primary" /> : <MapPin className="h-5 w-5 text-primary" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-foreground">{meeting.title}</h4>
                          <p className="text-sm text-muted-foreground">with {getUserName(meeting.student_id)}</p>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon"><MoreVertical className="h-4 w-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem className="cursor-pointer">Start Meeting</DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive cursor-pointer"
                              onClick={() => updateMeetingStatus(meeting.id, 'cancelled')}
                            >
                              Cancel Meeting
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    ))}
                  </CardContent>
                </Card>
                <Button variant="outline" className="w-full glass" onClick={() => setCurrentView("My Students")}>
                  View All Students <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>

              <div className="space-y-6">
                <Card className="glass" id="pending-requests">
                  <CardHeader>
                    <CardTitle>Pending Requests</CardTitle>
                    <CardDescription>Meeting requests from students</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {pendingRequests.length === 0 ? <p className="text-sm text-muted-foreground">No pending requests</p> :
                      pendingRequests.map((request) => (
                        <div key={request.id} className="p-4 rounded-lg border border-white/5 bg-white/5 space-y-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="font-semibold text-foreground">{request.title}</h4>
                              <p className="text-sm text-muted-foreground">{getUserName(request.student_id)}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Calendar className="h-3 w-3" /> {request.date}
                            <Clock className="h-3 w-3 ml-2" /> {request.time}
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" className="flex-1 bg-green-500/20 text-green-500 hover:bg-green-500/30" onClick={() => handleAcceptRequest(request.id)}>
                              <CheckCircle2 className="mr-1 h-4 w-4" /> Accept
                            </Button>
                            <Button size="sm" variant="outline" className="flex-1 bg-transparent hover:bg-white/5" onClick={() => handleDeclineRequest(request.id)}>
                              <XCircle className="mr-1 h-4 w-4" /> Decline
                            </Button>
                          </div>
                        </div>
                      ))}
                  </CardContent>
                </Card>

                <Card className="glass">
                  <CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader>
                  <CardContent className="space-y-2">
                    <Button variant="outline" className="w-full justify-start bg-transparent border-white/10 hover:bg-white/5" onClick={() => setIsScheduleModalOpen(true)}>
                      <Plus className="mr-2 h-4 w-4" /> Schedule Group Meeting
                    </Button>
                    <Button variant="outline" className="w-full justify-start bg-transparent border-white/10 hover:bg-white/5" onClick={() => setCurrentView("Reports")}>
                      <FileText className="mr-2 h-4 w-4" /> Generate Progress Report
                    </Button>
                    <Button variant="outline" className="w-full justify-start bg-transparent border-white/10 hover:bg-white/5" onClick={() => setCurrentView("Messages")}>
                      <MessageSquare className="mr-2 h-4 w-4" /> Send Broadcast Message
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )

      case "My Students":
        return (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-foreground">My Students</h1>
                <p className="text-muted-foreground">Track progress and manage your supervision</p>
              </div>
              <Button onClick={() => setIsScheduleModalOpen(true)}>
                <Plus className="mr-2 h-4 w-4" /> Add New Student
              </Button>
            </div>

            <Card className="glass">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{studentFilter === 'at-risk' ? 'At-Risk Students' : 'Enrolled Students'}</CardTitle>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Search students..." className="pl-9 w-64 bg-black/20 border-white/5" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {studentFilter === 'at-risk' && filteredStudents.length === 0 && (
                    <div className="p-4 text-center text-muted-foreground">No at-risk students found.</div>
                  )}
                  {filteredStudents.map((student) => (
                    <div key={student.id} className="flex items-center gap-4 p-4 rounded-lg border border-white/5 hover:bg-white/5 transition-colors">
                      <Avatar className="h-12 w-12 border border-white/10">
                        <AvatarImage src={student.avatar || `/placeholder.svg?height=48&width=48`} />
                        <AvatarFallback className="bg-primary/20 text-primary font-bold">{student.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-foreground">{student.name}</h4>
                          <Badge variant="outline" className={`border-opacity-50 ${projects.find(p => p.student_id === student.id)?.status === 'at-risk'
                            ? 'border-red-500 text-red-500'
                            : 'border-green-500 text-green-500'
                            }`}>
                            {projects.find(p => p.student_id === student.id)?.status === 'at-risk' ? 'At Risk' : 'On Track'}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground truncate">{student.department}</p>
                        <div className="flex items-center gap-4 mt-2">
                          <div className="flex-1 max-w-sm"><Progress value={getStudentProgress(student.id)} className="h-2" /></div>
                          <span className="text-xs text-muted-foreground">{getStudentProgress(student.id)}%</span>
                        </div>
                      </div>
                      <Button variant="outline" size="sm" className="border-white/10 hover:bg-white/5" onClick={() => handleViewProfile(student.id)}>
                        View Profile
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )

      case "Reports":
        // Filter documents that belong to my students' projects
        const myStudentIds = myStudents.map(s => s.id)
        const studentReports = documents.filter(d => myStudentIds.includes(d.student_id))

        return (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Reports & Documents</h1>
                <p className="text-muted-foreground">Access student progress reports and documentation</p>
              </div>
            </div>
            <Card className="glass">
              <CardContent className="p-6">
                <div className="space-y-4">
                  {studentReports.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">No reports or documents found.</p>
                  ) : (
                    studentReports.map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between p-4 border border-white/5 rounded-lg hover:bg-white/5">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 bg-primary/10 rounded-lg flex items-center justify-center"><FileText className="h-5 w-5 text-primary" /></div>
                          <div>
                            <p className="font-medium text-foreground">{doc.file_name}</p>
                            <p className="text-sm text-muted-foreground">Uploaded by {getUserName(doc.student_id)} on {new Date(doc.created_at).toLocaleDateString()}</p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm" className="border-white/10 hover:bg-white/5" asChild>
                          <a href={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/documents/${doc.file_path}`} target="_blank" rel="noopener noreferrer">
                            <Download className="mr-2 h-4 w-4" /> Download
                          </a>
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )

      case "Messages":
        return (
          <div className="space-y-6 h-full flex flex-col">
            <h1 className="text-2xl font-bold text-foreground">Messages</h1>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-1 min-h-[550px] max-h-[700px]">
              {/* Contact List */}
              <Card className="glass md:col-span-1 flex flex-col overflow-hidden">
                <div className="p-4 border-b border-white/10">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Search students..." className="pl-9 bg-black/20 border-white/5" />
                  </div>
                </div>
                <div className="flex-1 overflow-auto p-2">
                  {myStudents.map(student => (
                    <div
                      key={student.id}
                      onClick={() => setActiveChatId(student.id)}
                      className={`p-3 rounded-lg hover:bg-white/5 cursor-pointer flex gap-3 mb-1 transition-colors ${activeChatId === student.id ? "bg-white/10 border border-white/10" : ""}`}
                    >
                      <Avatar>
                        <AvatarFallback className="bg-primary/20 text-primary">{student.avatar}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 overflow-hidden">
                        <span className="font-semibold text-foreground block truncate">{student.name}</span>
                        <p className="text-sm text-muted-foreground truncate">{student.department}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Chat View */}
              <Card className="glass md:col-span-2 flex flex-col overflow-hidden">
                {activeChatStudent ? (
                  <>
                    <CardHeader className="border-b border-white/10 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs bg-primary/20 text-primary">{activeChatStudent.avatar}</AvatarFallback>
                        </Avatar>
                        <div>
                          <CardTitle className="text-sm font-bold">{activeChatStudent.name}</CardTitle>
                          <CardDescription className="text-[10px]">Student · {activeChatStudent.department}</CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                      {chatMessages.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50 space-y-2">
                          <MessageSquare className="h-8 w-8" />
                          <p className="text-sm">No messages yet. Start the conversation!</p>
                        </div>
                      ) : (
                        chatMessages.map((msg) => (
                          <div
                            key={msg.id}
                            className={`flex ${msg.sender_id === currentUser?.id ? "justify-end" : "justify-start"}`}
                          >
                            <div className={`max-w-[80%] rounded-lg p-3 ${msg.sender_id === currentUser?.id
                              ? "bg-primary text-primary-foreground rounded-tr-none shadow-lg"
                              : "bg-white/5 border border-white/10 text-foreground rounded-tl-none"
                              }`}>
                              <p className="text-sm">{msg.content}</p>
                              <p className={`text-[10px] mt-1 opacity-70 ${msg.sender_id === currentUser?.id ? "text-right" : "text-left"}`}>
                                {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </CardContent>
                    <div className="p-4 border-t border-white/10 flex gap-2">
                      <Input
                        placeholder="Type a message..."
                        className="bg-white/5 border-white/10"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                        disabled={isSending}
                      />
                      <Button size="icon" onClick={handleSendChat} disabled={!chatInput.trim() || isSending}>
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-muted-foreground opacity-50">
                    <MessageSquare className="h-16 w-16 mb-4" />
                    <p className="text-lg font-medium">Select a student</p>
                    <p className="text-sm">Choose someone from the list to start chatting</p>
                  </div>
                )}
              </Card>
            </div>
          </div>
        )

      case "Notifications":
        return (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Notifications</h1>
                <p className="text-muted-foreground">Stay updated with your students' activities</p>
              </div>
            </div>
            <Card className="glass">
              <CardContent className="p-0">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    <Bell className="h-12 w-12 mx-auto mb-4 opacity-20" />
                    <p>No notifications yet</p>
                  </div>
                ) : (
                  <div className="divide-y divide-white/10">
                    {notifications.map((notification) => (
                      <div key={notification.id} className={`p-4 flex items-start gap-4 hover:bg-white/5 transition-colors ${!notification.read ? "bg-white/5" : ""}`}>
                        <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${!notification.read ? "bg-primary/20 text-primary" : "bg-white/10 text-muted-foreground"}`}>
                          <Bell className="h-5 w-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className={`font-semibold text-foreground ${!notification.read ? "text-primary" : ""}`}>{notification.title}</h4>
                          <p className="text-sm text-muted-foreground">{notification.message}</p>
                          <p className="text-xs text-muted-foreground mt-1">{new Date(notification.created_at).toLocaleString()}</p>
                        </div>
                        {!notification.read && (
                          <div className="h-2 w-2 rounded-full bg-primary shrink-0 mt-2" />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )

      case "Student Profile":
        const selectedStudent = users.find(u => u.id === selectedStudentId)
        if (!selectedStudent) return <div>Student not found</div>
        const project = projects.find(p => p.student_id === selectedStudent.id)
        return (
          <StudentProfileView
            student={selectedStudent}
            project={project}
            documents={documents}
            onBack={() => setCurrentView("My Students")}
          />
        )

      case "Settings":
        return (
          <div className="space-y-6 max-w-3xl">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Settings</h1>
              <p className="text-muted-foreground">Manage your account preferences</p>
            </div>

            <Card className="glass">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <User className="h-5 w-5 text-primary" />
                  <CardTitle>Profile Information</CardTitle>
                </div>
                <CardDescription>Update your personal details</CardDescription>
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
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input value={currentUser?.email || ""} disabled />
                  </div>
                  <div className="space-y-2">
                    <Label>Department</Label>
                    <Input
                      value={profileDepartment}
                      onChange={(e) => setProfileDepartment(e.target.value)}
                    />
                  </div>
                </div>
                <Button className="w-fit" onClick={handleSaveProfile} disabled={isSending}>Save Changes</Button>
              </CardContent>
            </Card>

            <Card className="glass">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-primary" />
                  <CardTitle>Notifications</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Email Notifications</Label>
                    <p className="text-xs text-muted-foreground">Receive updates via email</p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </CardContent>
            </Card>
          </div>
        )

      default:
        return <div>Section not implemented</div>
    }
  }

  return (
    <div className="flex h-screen bg-background text-foreground">
      <DashboardSidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        navItems={supervisorNavItems}
        role="Supervisor"
        userName={currentUser?.name || "Dr. Sarah Johnson"}
        userEmail={currentUser?.email || "sarah@edu.com"}
        onNavigate={setCurrentView}
        onLogout={onBack}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader
          onBack={onBack}
          title={currentView}
          user={currentUser ? { name: currentUser.name, role: currentUser.role } : undefined}
          onMenuClick={() => setSidebarOpen(!sidebarOpen)}
          onNavigate={(view) => setCurrentView(view)}
          onLogout={onBack}
        />
        <main className="flex-1 overflow-auto p-6 relative">
          <div className="absolute top-0 right-0 w-full h-96 bg-accent/5 rounded-full blur-3xl pointer-events-none -z-10 translate-y-[-50%]" />
          <div className="max-w-7xl mx-auto relative z-10">{renderContent()}</div>
        </main>
      </div>

      <ScheduleMeetingModal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        students={myStudents}
      />
    </div>
  )
}
