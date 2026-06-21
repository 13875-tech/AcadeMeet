"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import {
    ArrowLeft,
    FileText,
    Calendar,
    CheckCircle2,
    Clock,
    Download,
    Mail,
    Building2,
    ExternalLink,
    Send,
    X,
    MessageSquare
} from "lucide-react"
import { useStore, User, Project, Document } from "@/lib/store"
import { useEffect, useState } from "react"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"

interface StudentProfileViewProps {
    student: User
    project?: Project
    documents: Document[]
    onBack: () => void
}

export function StudentProfileView({ student, project, documents, onBack }: StudentProfileViewProps) {
    const { fetchDocuments, addMessage, currentUser, messages } = useStore()
    const [isMessageModalOpen, setIsMessageModalOpen] = useState(false)
    const [messageContent, setMessageContent] = useState("")
    const [isSending, setIsSending] = useState(false)

    useEffect(() => {
        if (project?.id) {
            fetchDocuments(project.id)
        }
    }, [project?.id, fetchDocuments])

    const handleSendMessage = async () => {
        if (!messageContent.trim() || !currentUser?.id) return

        setIsSending(true)
        try {
            await addMessage({
                sender_id: currentUser.id,
                receiver_id: student.id,
                content: messageContent.trim()
            })
            setMessageContent("")
            setIsMessageModalOpen(false)
        } catch (error) {
            console.error("Failed to send message:", error)
        } finally {
            setIsSending(false)
        }
    }

    const conversation = messages.filter(m =>
        (m.sender_id === currentUser?.id && m.receiver_id === student.id) ||
        (m.sender_id === student.id && m.receiver_id === currentUser?.id)
    ).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())

    return (
        <div className="space-y-6">
            <Button variant="ghost" onClick={onBack} className="mb-4">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Students
            </Button>

            {/* Profile Header */}
            <Card className="glass overflow-hidden border-primary/20">
                <div className="h-32 bg-gradient-to-r from-primary/20 to-accent/20" />
                <CardContent className="relative pt-0 pb-6 -mt-12">
                    <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 px-4">
                        <div className="flex flex-col md:flex-row items-center md:items-end gap-6">
                            <Avatar className="h-24 w-24 border-4 border-background shadow-xl">
                                <AvatarImage src={student.avatar || `/placeholder.svg?height=96&width=96`} />
                                <AvatarFallback className="text-2xl font-bold bg-primary/20 text-primary">{student.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <div className="text-center md:text-left">
                                <h1 className="text-3xl font-bold text-foreground">{student.name}</h1>
                                <div className="flex flex-wrap justify-center md:justify-start gap-4 mt-2 text-muted-foreground text-sm">
                                    <div className="flex items-center gap-1">
                                        <Building2 className="h-4 w-4" />
                                        {student.department}
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <Mail className="h-4 w-4" />
                                        {student.email}
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <Button className="bg-primary hover:bg-primary/90" onClick={() => setIsMessageModalOpen(true)}>
                                Send Message
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Messaging Modal */}
            {isMessageModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <Card className="w-full max-w-md bg-card border-white/10 shadow-2xl">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <div>
                                <CardTitle className="text-xl">Send Message</CardTitle>
                                <CardDescription>Message to {student.name}</CardDescription>
                            </div>
                            <Button variant="ghost" size="icon" onClick={() => setIsMessageModalOpen(false)}>
                                <X className="h-4 w-4" />
                            </Button>
                        </CardHeader>
                        <CardContent className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <Label htmlFor="message">Your Message</Label>
                                <Textarea
                                    id="message"
                                    placeholder="Type your message here..."
                                    className="min-h-[120px] bg-white/5 border-white/10"
                                    value={messageContent}
                                    onChange={(e) => setMessageContent(e.target.value)}
                                />
                            </div>
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2 border-t border-white/10 pt-4">
                            <Button variant="ghost" onClick={() => setIsMessageModalOpen(false)}>
                                Cancel
                            </Button>
                            <Button
                                onClick={handleSendMessage}
                                disabled={!messageContent.trim() || isSending}
                                className="bg-primary text-primary-foreground"
                            >
                                {isSending ? (
                                    "Sending..."
                                ) : (
                                    <>
                                        <Send className="mr-2 h-4 w-4" />
                                        Send Message
                                    </>
                                )}
                            </Button>
                        </CardFooter>
                    </Card>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Project Details */}
                <div className="lg:col-span-2 space-y-6">
                    <Card className="glass">
                        <CardHeader>
                            <div className="flex items-start justify-between">
                                <div>
                                    <CardTitle className="text-xl">Project: {project?.title || "Untitled Project"}</CardTitle>
                                    <CardDescription className="mt-1">{project?.description || "No description provided."}</CardDescription>
                                </div>
                                <Badge className={
                                    project?.status === 'on-track' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                                        project?.status === 'at-risk' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' :
                                            project?.status === 'delayed' ? 'bg-destructive/10 text-destructive border-destructive/20' :
                                                'bg-primary/10 text-primary border-primary/20'
                                }>
                                    {project?.status?.toUpperCase() || 'PENDING'}
                                </Badge>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-sm font-medium text-muted-foreground">Overall Progress</span>
                                    <span className="text-lg font-bold text-primary">{project?.progress || 0}%</span>
                                </div>
                                <Progress value={project?.progress || 0} className="h-2" />
                            </div>

                            <div className="space-y-4">
                                <h3 className="font-semibold text-foreground flex items-center gap-2">
                                    <CheckCircle2 className="h-4 w-4 text-primary" />
                                    Milestones
                                </h3>
                                {(project?.milestones || []).length === 0 ? (
                                    <p className="text-sm text-muted-foreground italic">No milestones defined yet.</p>
                                ) : (
                                    <div className="grid gap-3">
                                        {project?.milestones.map((milestone) => (
                                            <div key={milestone.id} className="flex items-center gap-3 p-3 rounded-lg border border-white/5 bg-white/5">
                                                <div className={`h-5 w-5 rounded-full flex items-center justify-center border ${milestone.completed ? "bg-green-500 border-green-500 text-black" : "border-white/30"}`}>
                                                    {milestone.completed && <CheckCircle2 className="h-3 w-3" />}
                                                </div>
                                                <div className="flex-1">
                                                    <p className={`text-sm font-medium ${milestone.completed ? "text-muted-foreground line-through" : "text-foreground"}`}>{milestone.title}</p>
                                                    <p className="grow text-[10px] text-muted-foreground">Due: {milestone.dueDate}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Repository Link */}
                    {project?.repo_link && (
                        <Card className="glass border-primary/10">
                            <CardHeader className="py-4">
                                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                                    <ExternalLink className="h-4 w-4 text-primary" />
                                    Project Repository
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="py-0 pb-4">
                                <a
                                    href={project.repo_link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary hover:underline text-sm break-all"
                                >
                                    {project.repo_link}
                                </a>
                            </CardContent>
                        </Card>
                    )}
                </div>

                {/* Uploaded Documents */}
                <div className="space-y-6">
                    <Card className="glass flex flex-col h-full min-h-[400px]">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <FileText className="h-5 w-5 text-primary" />
                                Submissions
                            </CardTitle>
                            <CardDescription>Submitted thesis drafts and reports</CardDescription>
                        </CardHeader>
                        <CardContent className="flex-1 space-y-4">
                            {documents.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-50">
                                    <FileText className="h-12 w-12 mb-2" />
                                    <p className="text-sm">No documents submitted yet.</p>
                                </div>
                            ) : (
                                <div className="grid gap-3">
                                    {documents.map((doc) => (
                                        <div key={doc.id} className="p-3 rounded-lg border border-white/5 bg-white/5 group hover:border-primary/30 transition-colors">
                                            <div className="flex items-start gap-3">
                                                <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center text-primary shrink-0">
                                                    <FileText className="h-4 w-4" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-xs font-medium truncate text-foreground">{doc.file_name}</p>
                                                    <p className="text-[10px] text-muted-foreground mt-1">
                                                        {new Date(doc.created_at).toLocaleDateString()}
                                                    </p>
                                                </div>
                                                <Button variant="ghost" size="icon" className="h-7 w-7" asChild>
                                                    <a
                                                        href={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/documents/${doc.file_path}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        <Download className="h-3.5 w-3.5" />
                                                    </a>
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Message History */}
            <Card className="glass mt-6">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <MessageSquare className="h-5 w-5 text-primary" />
                        Communication History
                    </CardTitle>
                    <CardDescription>Recent messages exchanged with {student.name}</CardDescription>
                </CardHeader>
                <CardContent>
                    {conversation.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground italic">
                            No messages exchanged yet.
                        </div>
                    ) : (
                        <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                            {conversation.map((msg) => (
                                <div
                                    key={msg.id}
                                    className={`flex ${msg.sender_id === currentUser?.id ? "justify-end" : "justify-start"}`}
                                >
                                    <div className={`max-w-[80%] rounded-lg p-3 ${msg.sender_id === currentUser?.id
                                        ? "bg-primary text-primary-foreground rounded-tr-none"
                                        : "bg-white/5 border border-white/10 text-foreground rounded-tl-none"
                                        }`}>
                                        <p className="text-sm">{msg.content}</p>
                                        <p className={`text-[10px] mt-1 opacity-70 ${msg.sender_id === currentUser?.id ? "text-right" : "text-left"}`}>
                                            {new Date(msg.created_at).toLocaleString()}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
                <CardFooter className="border-t border-white/5 pt-4">
                    <Button variant="outline" className="w-full" onClick={() => setIsMessageModalOpen(true)}>
                        <Send className="mr-2 h-4 w-4" />
                        Reply to {student.name}
                    </Button>
                </CardFooter>
            </Card>
        </div>
    )
}
