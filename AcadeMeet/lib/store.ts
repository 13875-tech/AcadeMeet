import { create } from 'zustand'
import { supabase } from './supabase'

export type UserRole = 'student' | 'supervisor' | 'coordinator' | 'admin'

export interface User {
    id: string
    email: string
    name: string
    role: UserRole
    avatar: string
    department?: string
    password?: string
    is_verified?: boolean
}

export interface Meeting {
    id: string
    title: string
    date: string
    time: string
    participants: string[]
    status: 'scheduled' | 'completed' | 'cancelled' | 'pending'
    type: 'online' | 'in-person'
    location?: string
    student_id?: string
    supervisor_id?: string
}

export interface Notification {
    id: string
    user_id: string
    title: string
    message: string
    read: boolean
    type?: string
    created_at: string
}

export interface Message {
    id: string
    sender_id: string
    receiver_id: string
    content: string
    read: boolean
    created_at: string
}

export interface Project {
    id: string
    student_id: string
    supervisor_id?: string
    title: string
    description?: string
    repo_link?: string
    semester?: string
    members?: {
        name: string
        reg_id: string
    }[]
    progress: number
    status: 'pending' | 'on-track' | 'at-risk' | 'delayed'
    milestones: {
        id: number
        title: string
        completed: boolean
        dueDate: string
    }[]
    created_at?: string
}

export interface Document {
    id: string
    project_id: string
    student_id: string
    file_name: string
    file_path: string
    file_type?: string
    file_size?: number
    created_at: string
}

export interface StudyLog {
    id: string
    student_id: string
    date: string
    hours: number
    subject: string
    focus_level: number
    stress_level: number
    study_environment?: string
    sleep_hours?: number
    created_at: string
}

export interface StudyRecommendation {
    id: string
    student_id: string
    type: string
    recommendation: string
    priority: 'low' | 'medium' | 'high'
    created_at: string
}

interface AppState {
    currentUser: User | null
    users: User[]
    meetings: Meeting[]
    notifications: Notification[]
    messages: Message[]
    projects: Project[]
    documents: Document[]
    studyLogs: StudyLog[]
    recommendations: StudyRecommendation[]
    isInitialized: boolean
    isLoading: boolean
    isRecovering: boolean
    error: string | null

    // Actions
    initialize: (force?: boolean) => Promise<void>
    setupAuthListener: () => () => void
    signIn: (email: string, password: string) => Promise<void>
    signup: (user: Partial<User>) => Promise<void>
    logout: () => void
    addMeeting: (meeting: Omit<Meeting, 'id' | 'status'>) => Promise<void>
    addMessage: (message: Omit<Message, 'id' | 'created_at' | 'read'>) => Promise<void>
    addNotification: (notification: Omit<Notification, 'id' | 'created_at'>) => Promise<void>
    createProject: (project: Omit<Project, 'id' | 'created_at' | 'status' | 'progress' | 'milestones'>) => Promise<void>
    updateMeetingStatus: (id: string, status: Meeting['status']) => Promise<void>
    markNotificationRead: (id: string) => Promise<void>
    updateProjectProgress: (studentId: string, progress: number) => Promise<void>
    uploadDocument: (projectId: string, student_id: string, file: File) => Promise<void>
    fetchDocuments: (projectId: string) => Promise<void>
    addStudyLog: (log: Omit<StudyLog, 'id' | 'created_at' | 'student_id'>) => Promise<void>
    fetchStudyData: () => Promise<void>

    generateAIAnalysis: () => Promise<void>
    verifyUser: (userId: string, isVerified: boolean) => Promise<void>
    updateUser: (id: string, updates: Partial<User>) => Promise<void>
    uploadAvatar: (userId: string, file: File) => Promise<string | null>
    signInWithGoogle: (role: UserRole) => Promise<void>
    resetPassword: (email: string) => Promise<void>
    updatePassword: (password: string) => Promise<void>
}

export const useStore = create<AppState>((set, get) => ({
    currentUser: null,
    users: [],
    meetings: [],
    notifications: [],
    messages: [],
    projects: [],
    documents: [],
    studyLogs: [],
    recommendations: [],
    isInitialized: false,
    isLoading: false,
    isRecovering: false,
    error: null,

    initialize: async (force = false) => {
        if ((get().isInitialized || get().isLoading) && !force) return
        set({ isLoading: true })

        try {
            // 1. Check for existing session
            const { data: { session }, error: sessionError } = await supabase.auth.getSession()

            if (sessionError) {
                // If token is invalid, clear it
                if (sessionError.message.includes("Refresh Token Not Found") || sessionError.message.includes("invalid refresh token")) {
                    await supabase.auth.signOut()
                    set({ currentUser: null, isInitialized: true, isLoading: false })
                    return
                }
                throw sessionError
            }

            if (session?.user) {
                const { data: profile } = await supabase
                    .from('users')
                    .select('*')
                    .eq('id', session.user.id)
                    .single()

                if (profile) {
                    set({ currentUser: profile as any })
                }
            }

            // 2. Fetch shared data
            const [{ data: users }, { data: meetings }, { data: messages }, { data: notifications }, { data: projects }] = await Promise.all([
                supabase.from('users').select('*'),
                supabase.from('meetings').select('*'),
                supabase.from('messages').select('*'),
                supabase.from('notifications').select('*'),
                supabase.from('projects').select('*')
            ])

            if (users) set({ users: users as any })
            if (meetings) set({ meetings: meetings as any })
            if (messages) set({ messages: messages as any })
            if (notifications) set({ notifications: notifications as any })
            if (projects) set({ projects: projects as any })

            set({ isInitialized: true })
        } catch (e: any) {
            console.error("Supabase initialization failed:", e)
            set({ error: e.message, isInitialized: true })
        } finally {
            set({ isLoading: false })
        }
    },

    setupAuthListener: () => {
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            console.log("Auth State Change:", event, session?.user?.email)

            if (event === 'PASSWORD_RECOVERY') {
                set({ isRecovering: true })
            }

            if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
                if (session?.user) {
                    const { data: profile } = await supabase
                        .from('users')
                        .select('*')
                        .eq('id', session.user.id)
                        .single()

                    if (profile) {
                        set({ currentUser: profile as any })
                    } else {
                        // For OAuth (Google), profile might not exist yet if trigger didn't run or we need specific role
                        const storedRole = localStorage.getItem('pending_role') as UserRole || 'student'
                        const name = session.user.user_metadata?.full_name || session.user.user_metadata?.name || 'User'

                        const newProfile = {
                            id: session.user.id,
                            email: session.user.email!,
                            name: name,
                            role: storedRole,
                            avatar: name.substring(0, 2).toUpperCase(),
                            department: 'General'
                        }

                        const { data: createdProfile, error } = await supabase
                            .from('users')
                            .upsert([newProfile])
                            .select()
                            .single()

                        if (createdProfile) {
                            set({ currentUser: createdProfile as any })
                            localStorage.removeItem('pending_role')
                        }
                    }
                    await get().initialize(true)
                }
            } else if (event === 'SIGNED_OUT') {
                set({
                    currentUser: null,
                    studyLogs: [],
                    recommendations: [],
                    meetings: [],
                    notifications: [],
                    messages: [],
                    projects: [],
                    documents: []
                })
            }
        })

        return () => subscription.unsubscribe()
    },

    signIn: async (email, password) => {
        set({ isLoading: true, error: null })
        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password
            })

            if (error) throw error;

            if (data.user) {
                const { data: profile, error: profileError } = await supabase
                    .from('users')
                    .select('*')
                    .eq('id', data.user.id)
                    .single()

                if (profile) {
                    set({ currentUser: profile as any })
                    await get().initialize(true)
                } else {
                    throw new Error("Log-in successful, but your profile was not found in the public database. Please ensure you have run the setup_database.sql script in your Supabase project.");
                }
            }
        } catch (e: any) {
            console.error("Login failed:", e)
            set({ error: e.message })
        } finally {
            set({ isLoading: false })
        }
    },

    signup: async (user) => {
        set({ isLoading: true, error: null })
        try {
            const { data, error } = await supabase.auth.signUp({
                email: user.email!,
                password: user.password || 'password123',
                options: {
                    data: {
                        name: user.name || 'User',
                        role: user.role,
                        avatar: (user.name || 'U').substring(0, 2).toUpperCase(),
                        department: user.department || 'General'
                    }
                }
            })

            if (error) throw error;

            if (data.session) {
                // Check if profile exists immediately (trigger should work fast)
                const { data: profile } = await supabase
                    .from('users')
                    .select('*')
                    .eq('id', data.user!.id)
                    .single()

                if (profile) {
                    set({ currentUser: profile as any })
                    await get().initialize(true)
                } else {
                    // Profile creation via trigger might be delayed or failed
                    set({ error: "Account created, but profile setup is pending. Please try logging in again in a few seconds." });
                }
            } else {
                set({ error: "Signup successful! Please check your email to confirm your account before logging in." });
            }

        } catch (e: any) {
            console.error("Signup failed:", e)
            set({ error: e.message })
        } finally {
            set({ isLoading: false })
        }
    },

    logout: () => {
        supabase.auth.signOut()
        set({ currentUser: null })
    },

    addMeeting: async (meeting) => {
        set({ isLoading: true })
        try {
            const currentUser = get().currentUser
            const status = currentUser?.role === 'student' ? 'pending' : 'scheduled'

            // Finalize participants list: [creator, other_party]
            const participants = [currentUser?.id || '']
            if (currentUser?.role === 'student' && meeting.supervisor_id) {
                participants.push(meeting.supervisor_id)
            } else if (currentUser?.role === 'supervisor' && meeting.student_id) {
                participants.push(meeting.student_id)
            } else if (meeting.participants.length > 0) {
                // If participants already provided (e.g. from coordinator), use them but ensure creator is first
                meeting.participants.forEach(p => {
                    if (p !== currentUser?.id) participants.push(p)
                })
            }

            // 1. Insert into Supabase
            const { data: newMeetingData, error } = await supabase
                .from('meetings')
                .insert([{ ...meeting, participants, status }])
                .select()
                .single()

            if (error) throw error

            if (newMeetingData) {
                set((state) => ({
                    meetings: [...state.meetings, newMeetingData as any]
                }))

                // 2. In-App Notification Logic
                const state = get()
                const currentUser = state.currentUser

                // Helper to send notification
                const notifyUser = async (targetId: string, title: string, msg: string) => {
                    await get().addNotification({
                        user_id: targetId,
                        title: title,
                        message: msg,
                        read: false,
                        type: 'meeting_request'
                    })
                }

                if (currentUser?.role === 'coordinator') {
                    // Notify Both
                    if (meeting.student_id) {
                        await notifyUser(meeting.student_id, "New Meeting Scheduled",
                            `Coordinator ${currentUser.name} scheduled a meeting: ${meeting.title}`)
                    }
                    if (meeting.supervisor_id) {
                        await notifyUser(meeting.supervisor_id, "New Meeting Scheduled",
                            `Coordinator ${currentUser.name} scheduled a meeting with ${state.users.find(u => u.id === meeting.student_id)?.name}: ${meeting.title}`)
                    }
                } else if (currentUser && currentUser.id === meeting.student_id) {
                    // Student created it -> Notify Supervisor
                    if (meeting.supervisor_id) {
                        await notifyUser(meeting.supervisor_id, "New Meeting Request",
                            `${currentUser.name} has requested a meeting: ${meeting.title}`)
                    }
                } else if (currentUser && currentUser.id === meeting.supervisor_id) {
                    // Supervisor created it -> Notify Student
                    if (meeting.student_id) {
                        await notifyUser(meeting.student_id, "New Meeting Scheduled",
                            `${currentUser.name} has scheduled a meeting: ${meeting.title}`)
                    }
                }

                // 3. Email Notification Logic
                import('./email').then(async ({ sendEmail }) => {
                    const student = state.users.find(u => u.id === meeting.student_id)
                    const supervisor = state.users.find(u => u.id === meeting.supervisor_id)

                    if (student && supervisor) {
                        if (currentUser?.role === 'coordinator') {
                            // Email Student
                            await sendEmail({
                                to: student.email,
                                subject: `New Meeting Scheduled: ${meeting.title}`,
                                body: `Dear ${student.name},\n\nCoordinator ${currentUser.name} has scheduled a meeting with ${supervisor.name} on ${meeting.date} at ${meeting.time}.\n\nTopic: ${meeting.title}`
                            })
                            // Email Supervisor
                            await sendEmail({
                                to: supervisor.email,
                                subject: `New Meeting Scheduled: ${meeting.title}`,
                                body: `Dear ${supervisor.name},\n\nCoordinator ${currentUser.name} has scheduled a meeting with ${student.name} on ${meeting.date} at ${meeting.time}.\n\nTopic: ${meeting.title}`
                            })
                        } else if (currentUser?.role === 'supervisor') {
                            await sendEmail({
                                to: student.email,
                                subject: `New Meeting Scheduled: ${meeting.title}`,
                                body: `Dear ${student.name},\n\nA new meeting has been scheduled with ${supervisor.name} on ${meeting.date} at ${meeting.time}.\n\nTopic: ${meeting.title}`
                            })
                        } else if (currentUser?.role === 'student') {
                            await sendEmail({
                                to: supervisor.email,
                                subject: `New Meeting Request: ${meeting.title}`,
                                body: `Dear ${supervisor.name},\n\nStudent ${student.name} has requested a meeting on ${meeting.date} at ${meeting.time}.\n\nTopic: ${meeting.title}`
                            })
                        }
                    }
                })
            }
        } catch (e: any) {
            console.error("Failed to add meeting:", e)
            set({ error: e.message })
            throw e // Re-throw so component can catch it
        } finally {
            set({ isLoading: false })
        }
    },

    addMessage: async (message) => {
        try {
            const { data, error } = await supabase
                .from('messages')
                .insert([message])
                .select()

            if (error) throw error
            if (data) {
                set((state) => ({ messages: [...state.messages, data[0] as any] }))
            }
        } catch (e: any) {
            console.error("Failed to add message:", e)
            set({ error: e.message })
        }
    },

    uploadAvatar: async (userId: string, file: File) => {
        set({ isLoading: true })
        try {
            const fileExt = file.name.split('.').pop()
            const fileName = `${userId}-${Math.random()}.${fileExt}`
            const filePath = `${fileName}`

            // 1. Upload to storage
            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, file)

            if (uploadError) {
                console.error("Avatar upload error:", uploadError)
                return null
            }

            // 2. Get public URL
            const { data: { publicUrl } } = supabase.storage
                .from('avatars')
                .getPublicUrl(filePath)

            // 3. Update user profile
            await get().updateUser(userId, { avatar: publicUrl })
            return publicUrl
        } catch (error) {
            console.error("Failed to upload avatar", error)
            return null
        } finally {
            set({ isLoading: false })
        }
    },

    addNotification: async (notification) => {
        const { data, error } = await supabase
            .from('notifications')
            .insert([notification])
            .select()

        if (data) {
            set((state) => ({ notifications: [...state.notifications, data[0] as any] }))
        }
    },

    createProject: async (projectData) => {
        const { data, error } = await supabase
            .from('projects')
            .insert([{
                ...projectData,
                status: 'pending',
                progress: 0,
                milestones: []
            }])
            .select()
            .single()

        if (error) {
            console.error("Error creating project:", error)
            return
        }

        if (data) {
            set((state) => ({ projects: [...state.projects, data as any] }))

            // Notify Supervisor
            if (projectData.supervisor_id) {
                const supervisor = get().users.find(u => u.id === projectData.supervisor_id)
                const student = get().currentUser
                if (supervisor) {
                    await get().addNotification({
                        user_id: supervisor.id,
                        title: "New Project Request",
                        message: `${student?.name || 'A student'} has requested to register a project: ${projectData.title}`,
                        read: false
                    })
                }
            }
        }
    },

    updateMeetingStatus: async (id, status) => {
        const meeting = get().meetings.find(m => m.id === id)
        const { error } = await supabase
            .from('meetings')
            .update({ status })
            .eq('id', id)

        if (!error) {
            set((state) => ({
                meetings: state.meetings.map((m) =>
                    m.id === id ? { ...m, status } : m
                )
            }))

            // Bidirectional Notification Logic
            if (meeting && (status === 'scheduled' || status === 'cancelled')) {
                const currentUser = get().currentUser
                const creatorId = meeting.participants?.[0]
                const otherPartyId = meeting.participants?.find(p => p !== creatorId)

                // If the user updating the status is NOT the creator, notify the creator
                const targetId = currentUser?.id === creatorId ? otherPartyId : creatorId

                if (targetId) {
                    const statusLabel = status === 'scheduled' ? 'Accepted' : 'Declined'
                    const notificationTitle = `Meeting ${statusLabel}`
                    const userName = currentUser?.name || 'The participant'
                    const notificationMessage = `${userName} has ${statusLabel.toLowerCase()} your meeting request: ${meeting.title}`

                    await get().addNotification({
                        user_id: targetId,
                        title: notificationTitle,
                        message: notificationMessage,
                        read: false,
                        type: 'meeting_status'
                    })
                }
            }
        }
    },

    markNotificationRead: async (id) => {
        const { error } = await supabase
            .from('notifications')
            .update({ read: true })
            .eq('id', id)

        if (!error) {
            set((state) => ({
                notifications: state.notifications.map((n) =>
                    n.id === id ? { ...n, read: true } : n
                )
            }))
        }
    },

    updateProjectProgress: async (studentId, progress) => {
        set((state) => ({
            projects: state.projects.map((p) =>
                p.student_id === studentId ? { ...p, progress } : p
            )
        }))
    },

    uploadDocument: async (projectId, studentId, file) => {
        set({ isLoading: true })
        try {
            const fileExt = file.name.split('.').pop()
            const fileName = `${Math.random()}.${fileExt}`
            const filePath = `${projectId}/${fileName}`

            // 1. Upload to Storage
            const { error: uploadError } = await supabase.storage
                .from('documents')
                .upload(filePath, file)

            if (uploadError) throw uploadError

            // 2. Insert into DB
            const { data, error: dbError } = await supabase
                .from('project_documents')
                .insert([{
                    project_id: projectId,
                    student_id: studentId,
                    file_name: file.name,
                    file_path: filePath,
                    file_type: file.type,
                    file_size: file.size
                }])
                .select()
                .single()

            if (dbError) throw dbError

            if (data) {
                set((state) => ({ documents: [data as any, ...state.documents] }))
            }
        } catch (e: any) {
            console.error("Upload failed:", e)
            set({ error: e.message })
        } finally {
            set({ isLoading: false })
        }
    },

    fetchDocuments: async (projectId) => {
        const { data, error } = await supabase
            .from('project_documents')
            .select('*')
            .eq('project_id', projectId)
            .order('created_at', { ascending: false })

        if (data) {
            set({ documents: data as any })
        }
    },

    addStudyLog: async (log) => {
        const student = get().currentUser;
        const student_id = student?.id;

        console.log("addStudyLog called with:", log);
        console.log("Current user in store:", student);

        if (!student_id) {
            console.error("addStudyLog aborted: No student_id found in store.");
            set({ error: "Session expired or user profile not loaded. Please log in again." });
            return;
        }

        const payload = { ...log, student_id };
        console.log("Attempting insertion with payload:", payload);

        const { data, error } = await supabase
            .from('study_logs')
            .insert([payload])
            .select()

        if (error) {
            console.error("Full Supabase Error:", error);
            console.error("Payload attempted:", payload);
            set({ error: error.message || "Failed to add study log" });
            return
        }

        if (data) {
            set((state) => ({ studyLogs: [data[0] as any, ...state.studyLogs] }))
            // Auto-trigger analysis for immediate feedback after 3 logs
            if (get().studyLogs.length >= 1) {
                await get().generateAIAnalysis()
            }
        }
    },

    fetchStudyData: async () => {
        const student_id = get().currentUser?.id
        if (!student_id) return

        const [{ data: logs }, { data: recs }] = await Promise.all([
            supabase.from('study_logs').select('*').eq('student_id', student_id).order('date', { ascending: false }),
            supabase.from('study_recommendations').select('*').eq('student_id', student_id).order('created_at', { ascending: false })
        ])

        if (logs) set({ studyLogs: logs as any[] })
        if (recs) set({ recommendations: recs as any[] })
    },

    generateAIAnalysis: async () => {
        const student_id = get().currentUser?.id
        const logs = get().studyLogs
        if (!student_id || logs.length === 0) return

        set({ isLoading: true })

        try {
            // Call our Groq API route
            const response = await fetch('/api/analyze-study', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ logs: logs.slice(0, 10) }) // Send last 10 logs for context
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                console.error("API Error Response:", errorData);
                throw new Error(errorData.error || `Failed to get AI analysis: ${response.status}`);
            }

            const data = await response.json();
            console.log("AI Analysis response received:", data);

            // The API now returns { "recommendations": [...] }
            const newRecommendations: Omit<StudyRecommendation, 'id' | 'created_at' | 'student_id'>[] =
                Array.isArray(data) ? data : (data.recommendations || []);

            // Persistence
            if (newRecommendations && newRecommendations.length > 0) {
                const { data, error } = await supabase
                    .from('study_recommendations')
                    .insert(newRecommendations.map(r => ({ ...r, student_id })))
                    .select()

                if (error) throw error

                if (data) {
                    set(state => ({ recommendations: [...data as any, ...state.recommendations] }))
                }
            }
        } catch (e: any) {
            console.error("Groq AI Analysis failed. Full error object:", e);
            // If it's an Error object, it might not stringify to {} in console.log if logged alone, 
            // but if we want to be sure we see properties:
            if (e instanceof Error) {
                console.error("Error Message:", e.message);
                console.error("Error Stack:", e.stack);
            }
            set({ error: e.message || "Unknown AI Analysis error" });
        } finally {
            set({ isLoading: false })
        }
    },

    verifyUser: async (userId, isVerified) => {
        try {
            const { error } = await supabase
                .from('users')
                .update({ is_verified: isVerified })
                .eq('id', userId)

            if (error) throw error

            set((state) => ({
                users: state.users.map((u) =>
                    u.id === userId ? { ...u, is_verified: isVerified } : u
                )
            }))
        } catch (e: any) {
            console.error("Failed to verify user:", e)
            set({ error: e.message })
        }
    },

    updateUser: async (id, updates) => {
        set({ isLoading: true })
        try {
            const { error } = await supabase
                .from('users')
                .update(updates)
                .eq('id', id)

            if (error) throw error

            set((state) => ({
                users: state.users.map((u) => u.id === id ? { ...u, ...updates } : u),
                currentUser: state.currentUser?.id === id ? { ...state.currentUser, ...updates } : state.currentUser
            }))
        } catch (e: any) {
            console.error("Failed to update user:", e)
            set({ error: e.message })
        } finally {
            set({ isLoading: false })
        }
    },

    signInWithGoogle: async (role: UserRole) => {
        set({ isLoading: true, error: null })
        try {
            localStorage.setItem('pending_role', role)
            const { error } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: window.location.origin
                }
            })
            if (error) throw error
        } catch (e: any) {
            console.error("Google sign-in failed:", e)
            set({ error: e.message })
            localStorage.removeItem('pending_role')
        } finally {
            set({ isLoading: false })
        }
    },

    resetPassword: async (email) => {
        set({ isLoading: true, error: null })
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: `${window.location.origin}/auth/callback?type=recovery`,
            })
            if (error) throw error
            set({ error: "Password reset link sent to your email!" })
        } catch (e: any) {
            console.error("Reset password failed:", e)
            set({ error: e.message })
        } finally {
            set({ isLoading: false })
        }
    },

    updatePassword: async (password) => {
        set({ isLoading: true, error: null })
        try {
            const { error } = await supabase.auth.updateUser({ password })
            if (error) throw error
            set({ isRecovering: false, error: "Password updated successfully! Please log in." })
            await supabase.auth.signOut()
        } catch (e: any) {
            console.error("Update password failed:", e)
            set({ error: e.message })
        } finally {
            set({ isLoading: false })
        }
    }
}))
