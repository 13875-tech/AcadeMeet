"use client"

import { useState, useRef, useEffect } from "react"
import {
  Calendar,
  FileText,
  MessageSquare,
  Bell,
  Settings,
  Plus,
  Clock,
  Video,
  MapPin,
  MoreVertical,
  CheckCircle2,
  AlertCircle,
  Upload,
  Search,
  Trash2,
  TrendingUp,
  Brain,
  Zap,
  Activity,
  Send,
  User,
  Shield
} from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { DashboardHeader } from "@/components/dashboard-header"
import { RequestMeetingModal } from "@/components/request-meeting-modal"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useStore, type Project } from "@/lib/store"
import { format } from "date-fns"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend
} from 'recharts'

interface StudentDashboardProps {
  onBack: () => void
}

export function StudentDashboard({ onBack }: StudentDashboardProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [currentView, setCurrentView] = useState("My Meetings")
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false)
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false)
  const [chatInput, setChatInput] = useState("")
  const [isSending, setIsSending] = useState(false)

  // Form State
  const [logForm, setLogForm] = useState({
    subject: '',
    hours: '',
    date: new Date().toISOString().split('T')[0],
    environment: 'Home',
    sleep: '7',
    focus: '4',
    stress: '2'
  })
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  // Validation
  const validateSubject = (subject: string) => {
    return subject.length >= 3 && /^[a-zA-Z\s]+$/.test(subject)
  }

  const validateHours = (hours: string) => {
    const h = Number(hours)
    return !isNaN(h) && h > 0 && h <= 24
  }

  const validateSleep = (sleep: string) => {
    const s = Number(sleep)
    return !isNaN(s) && s >= 0 && s <= 24
  }

  const isFormValid =
    validateSubject(logForm.subject) &&
    validateHours(logForm.hours) &&
    validateSleep(logForm.sleep)

  // Store Data
  const {
    currentUser, users, meetings, notifications, projects, messages, documents,
    studyLogs, recommendations,
    addMeeting, addMessage, createProject, uploadDocument, fetchDocuments,
    addStudyLog, fetchStudyData, generateAIAnalysis,
    isLoading
  } = useStore()
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Helper to get user name
  const getUserName = (id?: string) => users.find(u => u.id === id)?.name || 'Unknown User'

  // Filter data for current user
  const myMeetings = meetings.filter(m => m.student_id === currentUser?.id)
  const myNotifications = notifications.filter(n => n.user_id === currentUser?.id)
  const myProject = projects.find(p => p.student_id === currentUser?.id)
  const myMessages = messages.filter(m => m.receiver_id === currentUser?.id || m.sender_id === currentUser?.id)

  const studentNavItems = [
    { icon: Calendar, label: "My Meetings", active: currentView === "My Meetings" },
    { icon: Brain, label: "Study Habits", active: currentView === "Study Habits" },
    { icon: FileText, label: "Project Progress", active: currentView === "Project Progress" },
    { icon: MessageSquare, label: "Messages", active: currentView === "Messages" },
    { icon: Bell, label: "Notifications", badge: myNotifications.filter(n => !n.read).length, active: currentView === "Notifications" },
    { icon: Settings, label: "Settings", active: currentView === "Settings" },
  ]

  const handleCreateMeeting = (meetingData: any) => {
    addMeeting({
      title: meetingData.topic,
      student_id: currentUser?.id,
      supervisor_id: myProject?.supervisor_id,
      date: meetingData.date?.toISOString().split('T')[0],
      time: meetingData.time,
      type: meetingData.type,
      participants: [currentUser?.id || '']
    })
    setIsRequestModalOpen(false)
  }

  const { updateMeetingStatus } = useStore()

  useEffect(() => {
    fetchStudyData()
  }, [])

  useEffect(() => {
    if (myProject?.id) {
      fetchDocuments(myProject.id)
    }
  }, [myProject?.id])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && myProject?.id && currentUser?.id) {
      await uploadDocument(myProject.id, currentUser.id, file)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [profileName, setProfileName] = useState(currentUser?.name || "")
  const [profileDepartment, setProfileDepartment] = useState(currentUser?.department || "")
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

  const handleSaveProfile = async () => {
    if (currentUser?.id) {
      setIsSending(true)
      const { useStore } = await import('@/lib/store')
      await useStore.getState().updateUser(currentUser.id, { name: profileName, department: profileDepartment })
      setIsSending(false)
    }
  }

  const handleSendChat = async () => {
    if (!chatInput.trim() || !myProject?.supervisor_id || !currentUser?.id) return
    setIsSending(true)
    try {
      await addMessage({
        sender_id: currentUser.id,
        receiver_id: myProject.supervisor_id,
        content: chatInput.trim()
      })
      setChatInput("")
    } catch (error) {
      console.error("Failed to send chat:", error)
    } finally {
      setIsSending(false)
    }
  }

  const mySupervisor = users.find(u => u.id === myProject?.supervisor_id)
  const chatMessages = messages.filter(m =>
    (m.sender_id === currentUser?.id && m.receiver_id === myProject?.supervisor_id) ||
    (m.sender_id === myProject?.supervisor_id && m.receiver_id === currentUser?.id)
  ).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())

  const renderContent = () => {
    switch (currentView) {
      case "My Meetings":
        return (
          <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-foreground">My Meetings</h1>
                <p className="text-muted-foreground">Manage your schedule and upcoming sessions</p>
              </div>
              <Button
                className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
                onClick={() => setIsRequestModalOpen(true)}
              >
                <Plus className="mr-2 h-4 w-4" />
                Request Meeting
              </Button>
            </div>

            {/* Upcoming Meetings List */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                {/* Pending Requests Section */}
                {myMeetings.filter(m => m.status === 'pending' && m.participants?.[0] !== currentUser?.id).length > 0 && (
                  <div className="space-y-4">
                    <h2 className="text-lg font-semibold flex items-center gap-2 text-yellow-500">
                      <Clock className="h-5 w-5" />
                      Pending Requests
                    </h2>
                    {myMeetings.filter(m => m.status === 'pending' && m.participants?.[0] !== currentUser?.id).map((meeting) => (
                      <Card key={meeting.id} className="glass border-yellow-500/30 overflow-hidden relative">
                        <div className="absolute top-0 left-0 w-1 h-full bg-yellow-500" />
                        <CardContent className="p-6 flex items-start gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between">
                              <div>
                                <h3 className="font-semibold text-foreground">{meeting.title}</h3>
                                <p className="text-sm text-muted-foreground">Proposed by {getUserName(meeting.participants?.[0])}</p>
                              </div>
                              <Badge className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20">Pending Confirmation</Badge>
                            </div>
                            <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
                              <div className="flex items-center gap-1.5">
                                <Calendar className="h-4 w-4" />
                                {format(new Date(meeting.date), "PPP")}
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Clock className="h-4 w-4" />
                                {meeting.time}
                              </div>
                            </div>
                            <div className="mt-6 flex gap-3">
                              <Button
                                size="sm"
                                className="bg-primary hover:bg-primary/90"
                                onClick={() => updateMeetingStatus(meeting.id, 'scheduled')}
                              >
                                Accept
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-destructive/50 text-destructive hover:bg-destructive/10"
                                onClick={() => updateMeetingStatus(meeting.id, 'cancelled')}
                              >
                                Decline
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}

                {/* Regular Meetings List */}
                <div className="space-y-4">
                  <h2 className="text-lg font-semibold text-foreground">Scheduled Meetings</h2>
                  {myMeetings.filter(m => m.status !== 'pending' || m.participants?.[0] === currentUser?.id).length === 0 ? (
                    <Card className="glass border-dashed border-2 flex items-center justify-center p-8 text-muted-foreground">
                      No meetings scheduled
                    </Card>
                  ) : (
                    myMeetings
                      .filter(m => m.status !== 'pending' || m.participants?.[0] === currentUser?.id)
                      .map((meeting) => (
                        <Card key={meeting.id} className="glass group hover:border-primary/50 transition-colors">
                          <CardContent className="p-6 flex items-start gap-4">
                            <div className="flex flex-col items-center justify-center p-3 rounded-lg bg-primary/10 text-primary min-w-[4rem]">
                              <span className="text-xs font-bold uppercase">{new Date(meeting.date).toLocaleString('default', { month: 'short' })}</span>
                              <span className="text-2xl font-bold">{new Date(meeting.date).getDate()}</span>
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between">
                                <div>
                                  <h3 className="font-semibold text-lg text-foreground group-hover:text-primary transition-colors">{meeting.title}</h3>
                                  <p className="text-sm text-muted-foreground">with {getUserName(meeting.supervisor_id === currentUser?.id ? meeting.student_id : meeting.supervisor_id)}</p>
                                </div>
                                <Badge variant="outline" className={
                                  meeting.status === 'scheduled' ? 'bg-primary/10 text-primary border-primary/20' :
                                    meeting.status === 'completed' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                                      meeting.status === 'cancelled' ? 'bg-destructive/10 text-destructive border-destructive/20' :
                                        'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                                }>{meeting.status === 'scheduled' ? 'Scheduled' : meeting.status === 'pending' ? 'Pending' : meeting.status === 'cancelled' ? 'Cancelled' : meeting.status}</Badge>
                              </div>

                              <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
                                <div className="flex items-center gap-1.5">
                                  <Clock className="h-4 w-4" />
                                  {meeting.time}
                                </div>
                                <div className="flex items-center gap-1.5">
                                  {meeting.type === "online" ? <Video className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
                                  {meeting.type === "online" ? "Video Call" : meeting.location || "On Campus"}
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-col gap-2">
                              {meeting.status !== 'cancelled' && (
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem
                                      className="text-destructive focus:text-destructive cursor-pointer"
                                      onClick={() => updateMeetingStatus(meeting.id, 'cancelled')}
                                    >
                                      Cancel Meeting
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      ))
                  )}
                </div>
              </div>

              {/* Stats/Sidebar */}
              <div className="space-y-6">
                <Card className="glass bg-gradient-to-br from-primary/10 via-card to-card border-primary/20">
                  <CardHeader>
                    <CardTitle className="text-lg">Next Session</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {myMeetings.filter(m => m.status === 'scheduled')[0] ? (
                      <div className="space-y-4">
                        <div className="text-3xl font-bold text-primary">
                          {/* Mock countdown */}
                          2 Days
                        </div>
                        <p className="text-sm text-muted-foreground">until your meeting with {getUserName(myMeetings[0].supervisor_id)}</p>
                        <Button className="w-full">Prepare Notes</Button>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No upcoming sessions</p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )

      case "Project Progress":
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Project Progress</h1>
              <p className="text-muted-foreground">{myProject?.title || "No Project Assigned"}</p>
            </div>

            {myProject ? (
              <>
                <Card className="glass">
                  <CardHeader>
                    <div className="flex justify-between items-center">
                      <CardTitle>Overall Completion</CardTitle>
                      <span className="text-2xl font-bold text-primary">{myProject.progress}%</span>
                    </div>
                    <Progress value={myProject.progress} className="h-2" />
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <h3 className="font-semibold text-lg">Milestones</h3>
                    <div className="space-y-4">
                      {(myProject.milestones || []).map((milestone) => (
                        <div key={milestone.id} className="flex items-center gap-4 p-4 rounded-lg border border-white/5 bg-white/5">
                          <div className={`h-6 w-6 rounded-full flex items-center justify-center border ${milestone.completed ? "bg-green-500 border-green-500 text-black" : "border-white/30"}`}>
                            {milestone.completed && <CheckCircle2 className="h-4 w-4" />}
                          </div>
                          <div className="flex-1">
                            <p className={`font-medium ${milestone.completed ? "text-muted-foreground line-through" : "text-foreground"}`}>{milestone.title}</p>
                            <p className="text-xs text-muted-foreground">Due: {milestone.dueDate}</p>
                          </div>
                          <Badge variant="outline">{milestone.completed ? "Completed" : "Pending"}</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card className="glass p-8 text-center text-muted-foreground">
                <p className="mb-4">You have not been assigned a project yet.</p>
                <Button onClick={() => setIsRegisterModalOpen(true)}>Register Project</Button>
              </Card>
            )}

            <Card className="glass">
              <CardHeader>
                <CardTitle>Document Upload</CardTitle>
                <CardDescription>Submit your thesis drafts and reports</CardDescription>
              </CardHeader>
              <CardContent>
                <Input
                  type="file"
                  className="hidden"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  disabled={isLoading}
                />
                <div
                  className={`border-2 border-dashed border-white/20 rounded-lg p-10 text-center hover:bg-white/5 transition-colors cursor-pointer ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                  onClick={() => !isLoading && fileInputRef.current?.click()}
                >
                  <Upload className={`h-10 w-10 text-muted-foreground mx-auto mb-4 ${isLoading ? 'animate-bounce' : ''}`} />
                  <p className="text-sm text-muted-foreground">
                    {isLoading ? 'Uploading...' : 'Drag and drop files here, or click to upload'}
                  </p>
                  <Button variant="outline" className="mt-4" disabled={isLoading}>
                    {isLoading ? 'Uploading...' : 'Select File'}
                  </Button>
                </div>

                {documents.length > 0 && (
                  <div className="mt-8 space-y-4">
                    <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Uploaded Documents</h4>
                    <div className="grid gap-3">
                      {documents.map((doc) => (
                        <div key={doc.id} className="flex items-center gap-4 p-3 rounded-lg bg-white/5 border border-white/10 group hover:border-primary/30 transition-colors">
                          <div className="h-10 w-10 rounded bg-primary/10 flex items-center justify-center text-primary">
                            <FileText className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{doc.file_name}</p>
                            <p className="text-xs text-muted-foreground">
                              {(doc.file_size || 0) / 1024 < 1024
                                ? `${((doc.file_size || 0) / 1024).toFixed(1)} KB`
                                : `${((doc.file_size || 0) / (1024 * 1024)).toFixed(1)} MB`}
                              {' • '}
                              {new Date(doc.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          <Button variant="ghost" size="sm" asChild>
                            <a
                              href={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/documents/${doc.file_path}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              View
                            </a>
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )

      case "Study Habits":
        return (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-foreground">AI Study Habit Analysis</h1>
                <p className="text-muted-foreground">Track your performance and get AI-powered recommendations</p>
              </div>
              <Button
                onClick={() => generateAIAnalysis()}
                variant="outline"
                className="gap-2"
                disabled={isLoading}
              >
                <Brain className="h-4 w-4" />
                Refresh AI Analysis
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column: Log and Recommendations */}
              <div className="lg:col-span-1 space-y-6">
                {/* Study Log Form */}
                <Card className="glass">
                  <CardHeader>
                    <CardTitle className="text-lg">Log Study Session</CardTitle>
                    <CardDescription>Enter details of your recent study session</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form className="space-y-4" onSubmit={(e) => {
                      e.preventDefault()
                      if (!isFormValid) return

                      addStudyLog({
                        hours: Number(logForm.hours),
                        subject: logForm.subject,
                        focus_level: Number(logForm.focus),
                        stress_level: Number(logForm.stress),
                        study_environment: logForm.environment,
                        sleep_hours: Number(logForm.sleep),
                        date: logForm.date
                      })

                      // Reset form to defaults but keep date
                      setLogForm({
                        ...logForm,
                        subject: '',
                        hours: '',
                        focus: '4',
                        stress: '2'
                      })
                      setTouched({})
                    }}>
                      <div className="space-y-2">
                        <Label>Subject</Label>
                        <div className="relative">
                          <Input
                            name="subject"
                            placeholder="e.g. Computer Science"
                            required
                            value={logForm.subject}
                            onChange={(e) => setLogForm({ ...logForm, subject: e.target.value })}
                            onBlur={() => setTouched({ ...touched, subject: true })}
                            className={
                              touched.subject
                                ? validateSubject(logForm.subject)
                                  ? "border-green-500 pr-10 focus-visible:ring-green-500"
                                  : "border-red-500 pr-10 focus-visible:ring-red-500"
                                : ""
                            }
                          />
                          {touched.subject && (
                            <div className="absolute right-3 top-2.5">
                              {validateSubject(logForm.subject) ? (
                                <CheckCircle2 className="h-5 w-5 text-green-500" />
                              ) : (
                                <AlertCircle className="h-5 w-5 text-red-500" />
                              )}
                            </div>
                          )}
                        </div>
                        {touched.subject && !validateSubject(logForm.subject) && (
                          <p className="text-xs text-red-500">Subject must use valid letters and be meaningful</p>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Hours Spent</Label>
                          <div className="relative">
                            <Input
                              name="hours"
                              type="number"
                              step="0.5"
                              placeholder="2.5"
                              required
                              value={logForm.hours}
                              onChange={(e) => setLogForm({ ...logForm, hours: e.target.value })}
                              onBlur={() => setTouched({ ...touched, hours: true })}
                              className={
                                touched.hours
                                  ? validateHours(logForm.hours)
                                    ? "border-green-500 pr-10 focus-visible:ring-green-500"
                                    : "border-red-500 pr-10 focus-visible:ring-red-500"
                                  : ""
                              }
                            />
                            {touched.hours && (
                              <div className="absolute right-3 top-2.5">
                                {validateHours(logForm.hours) ? (
                                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                                ) : (
                                  <AlertCircle className="h-5 w-5 text-red-500" />
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label>Date</Label>
                          <Input
                            name="date"
                            type="date"
                            required
                            value={logForm.date}
                            onChange={(e) => setLogForm({ ...logForm, date: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Study Environment</Label>
                          <select
                            name="environment"
                            id="environment-select"
                            title="Select study environment"
                            className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                            required
                            value={logForm.environment}
                            onChange={(e) => setLogForm({ ...logForm, environment: e.target.value })}
                          >
                            <option value="Home">Home</option>
                            <option value="Library">Library</option>
                            <option value="Hostel">Hostel</option>
                            <option value="Cafe">Cafe</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <Label>Sleep (Hours)</Label>
                          <div className="relative">
                            <Input
                              name="sleep"
                              type="number"
                              step="0.5"
                              placeholder="7"
                              required
                              value={logForm.sleep}
                              onChange={(e) => setLogForm({ ...logForm, sleep: e.target.value })}
                              onBlur={() => setTouched({ ...touched, sleep: true })}
                              className={
                                touched.sleep
                                  ? validateSleep(logForm.sleep)
                                    ? "border-green-500 pr-10 focus-visible:ring-green-500"
                                    : "border-red-500 pr-10 focus-visible:ring-red-500"
                                  : ""
                              }
                            />
                            {touched.sleep && (
                              <div className="absolute right-3 top-2.5">
                                {validateSleep(logForm.sleep) ? (
                                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                                ) : (
                                  <AlertCircle className="h-5 w-5 text-red-500" />
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-4 pt-2">
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <Label>Focus Level (1-5)</Label>
                            <span className="text-sm font-medium text-muted-foreground">{logForm.focus}/5</span>
                          </div>
                          <Input
                            name="focus"
                            type="range"
                            min="1"
                            max="5"
                            className="accent-primary"
                            value={logForm.focus}
                            onChange={(e) => setLogForm({ ...logForm, focus: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <Label>Stress Level (1-5)</Label>
                            <span className="text-sm font-medium text-muted-foreground">{logForm.stress}/5</span>
                          </div>
                          <Input
                            name="stress"
                            type="range"
                            min="1"
                            max="5"
                            className="accent-destructive"
                            value={logForm.stress}
                            onChange={(e) => setLogForm({ ...logForm, stress: e.target.value })}
                          />
                        </div>
                      </div>
                      <Button type="submit" className="w-full" disabled={isLoading || !isFormValid}>
                        {isLoading ? "Saving..." : "Log Session"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                {/* AI Recommendations */}
                <div className="space-y-4">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    <Zap className="h-5 w-5 text-yellow-500" />
                    AI Recommendations
                  </h3>
                  {recommendations.length === 0 ? (
                    <Card className="glass p-4 text-center text-muted-foreground text-sm">
                      Log more sessions for personalized recommendations
                    </Card>
                  ) : (
                    recommendations.slice(0, 3).map((rec) => (
                      <Card key={rec.id} className={`glass border-l-4 ${rec.priority === 'high' ? 'border-l-destructive' :
                        rec.priority === 'medium' ? 'border-l-yellow-500' : 'border-l-primary'
                        }`}>
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start mb-2">
                            <Badge variant="outline" className="capitalize text-[10px] h-5">
                              {rec.type}
                            </Badge>
                            <span className="text-[10px] text-muted-foreground">
                              {new Date(rec.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-sm leading-relaxed">{rec.recommendation}</p>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </div>

              {/* Right Column: Analytics */}
              <div className="lg:col-span-2 space-y-6">
                {/* Charts */}
                <Card className="glass">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle>Study Trends</CardTitle>
                      <CardDescription>Daily study hours and focus levels (1-5 scale)</CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[300px] w-full mt-4">
                      {studyLogs.length < 2 ? (
                        <div className="h-full flex items-center justify-center text-muted-foreground">
                          Log at least 2 sessions to see trends
                        </div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={[...studyLogs].reverse()}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                            <XAxis dataKey="date" stroke="rgba(255,255,255,0.5)" fontSize={12} tickFormatter={(val) => val.split('-').slice(1).join('/')} />
                            <YAxis stroke="rgba(255,255,255,0.5)" fontSize={12} />
                            <Tooltip
                              contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                              itemStyle={{ color: '#fff' }}
                            />
                            <Legend />
                            <Line type="monotone" dataKey="hours" stroke="#8b5cf6" strokeWidth={2} name="Hours" />
                            <Line type="monotone" dataKey="focus_level" stroke="#10b981" strokeWidth={2} name="Focus" />
                          </LineChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Focus vs Stress Relationship */}
                  <Card className="glass">
                    <CardHeader>
                      <CardTitle className="text-base">Focus vs Stress</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-[200px] w-full">
                        {studyLogs.length === 0 ? (
                          <div className="h-full flex items-center justify-center text-muted-foreground text-sm">No data</div>
                        ) : (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={[...studyLogs].slice(0, 5).reverse()}>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                              <XAxis dataKey="date" hide />
                              <YAxis domain={[0, 5]} hide />
                              <Tooltip cursor={{ fill: 'transparent' }} />
                              <Bar dataKey="focus_level" fill="#10b981" name="Focus" radius={[4, 4, 0, 0]} />
                              <Bar dataKey="stress_level" fill="#ef4444" name="Stress" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Performance Prediction */}
                  <Card className="glass bg-gradient-to-br from-primary/20 via-card to-card">
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <TrendingUp className="h-4 w-4" />
                        Performance Prediction
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col items-center justify-center space-y-4 py-8">
                      <Activity className="h-12 w-12 text-primary animate-pulse" />
                      <div className="text-center">
                        <p className="text-2xl font-bold">On Track</p>
                        <p className="text-sm text-muted-foreground">Based on current focus trends</p>
                      </div>
                      <Badge className="bg-green-500/20 text-green-500 border-green-500/50">Improving Trend</Badge>
                    </CardContent>
                  </Card>
                </div>

                {/* Historical Log Table */}
                <Card className="glass">
                  <CardHeader>
                    <CardTitle className="text-lg">Recent Sessions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead>
                          <tr className="border-b border-white/10 text-muted-foreground uppercase text-[10px] font-bold tracking-wider">
                            <th className="pb-3 px-2">Date</th>
                            <th className="pb-3 px-2">Subject</th>
                            <th className="pb-3 px-2">Hours</th>
                            <th className="pb-3 px-2 text-center">Focus</th>
                            <th className="pb-3 px-2 text-center">Stress</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {studyLogs.slice(0, 5).map((log) => (
                            <tr key={log.id} className="group hover:bg-white/5 transition-colors">
                              <td className="py-3 px-2 font-medium">{log.date}</td>
                              <td className="py-3 px-2 text-muted-foreground">{log.subject}</td>
                              <td className="py-3 px-2">{log.hours}h</td>
                              <td className="py-3 px-2">
                                <div className="flex justify-center">
                                  <Badge className={log.focus_level >= 4 ? "bg-green-500/20 text-green-500" : "bg-yellow-500/20 text-yellow-500"}>
                                    {log.focus_level}/5
                                  </Badge>
                                </div>
                              </td>
                              <td className="py-3 px-2">
                                <div className="flex justify-center">
                                  <Badge className={log.stress_level >= 4 ? "bg-destructive/20 text-destructive" : "bg-blue-500/20 text-blue-500"}>
                                    {log.stress_level}/5
                                  </Badge>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )

      case "Messages":
        return (
          <div className="h-[calc(100vh-8rem)] flex flex-col gap-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Messages</h1>
              <p className="text-muted-foreground">Chat with your supervisor</p>
            </div>
            <Card className="glass flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {myMessages.map(msg => (
                  <div key={msg.id} className={`flex ${msg.sender_id === currentUser?.id ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] rounded-2xl p-4 ${msg.sender_id === currentUser?.id ? "bg-primary text-primary-foreground" : "bg-white/10"}`}>
                      <p>{msg.content}</p>
                      <span className="text-[10px] opacity-70 mt-1 block text-right">{new Date(msg.created_at).toLocaleTimeString()}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-4 border-t border-white/10 flex gap-2">
                <Input placeholder="Type a message..." className="bg-white/5 border-white/10" />
                <Button onClick={() => { }}>Send</Button>
              </div>
            </Card>
          </div>
        )

      case "Messages":
        return (
          <div className="space-y-6 h-full flex flex-col">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Messages</h1>
              <p className="text-muted-foreground">Direct chat with your supervisor</p>
            </div>

            <Card className="glass flex flex-col flex-1 min-h-[500px] overflow-hidden">
              {mySupervisor ? (
                <>
                  <CardHeader className="border-b border-white/10 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-primary/20 text-primary">{mySupervisor.avatar}</AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle className="text-base">{mySupervisor.name}</CardTitle>
                        <CardDescription className="text-xs">Supervisor · {mySupervisor.department}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                    {chatMessages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50 space-y-2">
                        <MessageSquare className="h-10 w-10" />
                        <p>No messages yet. Send a message to your supervisor!</p>
                      </div>
                    ) : (
                      chatMessages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`flex ${msg.sender_id === currentUser?.id ? "justify-end" : "justify-start"}`}
                        >
                          <div className={`max-w-[80%] rounded-lg p-3 ${msg.sender_id === currentUser?.id
                            ? "bg-primary text-primary-foreground rounded-tr-none shadow-md"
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
                      placeholder="Type your message..."
                      className="bg-white/5 border-white/10"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                      disabled={isSending}
                    />
                    <Button onClick={handleSendChat} disabled={!chatInput.trim() || isSending}>
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </>
              ) : (
                <CardContent className="flex-1 flex flex-col items-center justify-center p-8 opacity-50 text-center">
                  <MessageSquare className="h-16 w-16 mb-4" />
                  <p>No supervisor assigned. Messaging will be available once a supervisor is assigned to your project.</p>
                </CardContent>
              )}
            </Card>
          </div>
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
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Meeting Reminders</Label>
                    <p className="text-xs text-muted-foreground">Get reminded 15 mins before</p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </CardContent>
            </Card>

            <Card className="glass border-destructive/20">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-destructive" />
                  <CardTitle className="text-destructive">Danger Zone</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <Button variant="destructive" className="w-full sm:w-auto">Request Account Deletion</Button>
              </CardContent>
            </Card>
          </div>
        )

      default:
        // Fallback for Notifications or unhandled
        return (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold text-foreground">{currentView}</h1>
            <div className="space-y-4">
              {myNotifications.map(n => (
                <Card key={n.id} className={`glass ${!n.read ? "border-l-4 border-l-primary" : ""}`}>
                  <CardContent className="p-4 flex gap-4">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Bell className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-semibold">{n.title}</h4>
                      <p className="text-sm text-muted-foreground">{n.message}</p>
                      <span className="text-xs text-muted-foreground mt-2 block">{new Date(n.created_at).toLocaleDateString()}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )
    }
  }

  return (
    <div className="flex h-screen bg-background text-foreground">
      <DashboardSidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        navItems={studentNavItems}
        role="Student"
        userName={currentUser?.name || "Alex Thompson"}
        userEmail={currentUser?.email || "alex@edu.com"}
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

        <main className="flex-1 overflow-auto p-4 md:p-6 pb-20 md:pb-6 relative">
          {/* Background glow effects */}
          <div className="absolute top-0 left-0 w-full h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none -z-10 translate-y-[-50%]" />

          <div className="max-w-7xl mx-auto relative z-10">
            {renderContent()}
          </div>
        </main>
      </div>

      <RequestMeetingModal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
        onSubmit={handleCreateMeeting}
      />

      <RegisterProjectModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        supervisors={users.filter(u => u.role === 'supervisor')}
        onSubmit={(data) => {
          createProject({
            student_id: currentUser?.id!,
            supervisor_id: data.supervisorId,
            title: data.title,
            description: data.description,
            repo_link: data.repoLink
          })
          setIsRegisterModalOpen(false)
        }}
      />
    </div>
  )
}

function RegisterProjectModal({ isOpen, onClose, supervisors, onSubmit }: {
  isOpen: boolean;
  onClose: () => void;
  supervisors: any[];
  onSubmit: (data: any) => void
}) {
  const [formData, setFormData] = useState({ title: '', description: '', repoLink: '', supervisorId: '' })

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-card border-white/10">
        <CardHeader>
          <CardTitle>Register Project</CardTitle>
          <CardDescription>Submit your project proposal</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Project Title</Label>
            <Input
              placeholder="Enter project title"
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea
              placeholder="Brief description of your project"
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Repository Link</Label>
            <Input
              placeholder="https://github.com/..."
              value={formData.repoLink}
              onChange={e => setFormData({ ...formData, repoLink: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Select Supervisor</Label>
            <select
              aria-label="Select Supervisor"
              className="w-full flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              value={formData.supervisorId}
              onChange={e => setFormData({ ...formData, supervisorId: e.target.value })}
            >
              <option value="">Select a supervisor</option>
              {supervisors.map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.department})</option>
              ))}
            </select>
          </div>
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={() => onSubmit(formData)} disabled={!formData.title || !formData.supervisorId}>Submit Proposal</Button>
        </CardFooter>
      </Card>
    </div>
  )
}
