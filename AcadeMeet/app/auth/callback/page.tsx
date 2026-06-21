"use client"

import { useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useStore } from "@/lib/store"

function AuthCallbackHandler() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const { initialize, setupAuthListener } = useStore()

    useEffect(() => {
        // Ensure store is ready to listen for hash/code
        const unsubscribe = setupAuthListener()
        initialize(true)

        const timeout = setTimeout(() => {
            router.push("/")
        }, 2000)

        return () => {
            clearTimeout(timeout)
            unsubscribe()
        }
    }, [router, setupAuthListener, initialize])

    return (
        <div className="min-h-screen flex items-center justify-center bg-background">
            <div className="flex flex-col items-center gap-4 text-center">
                <div className="h-12 w-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
                <h1 className="text-xl font-semibold">Authenticating...</h1>
                <p className="text-muted-foreground">Please wait while we sync your session.</p>
            </div>
        </div>
    )
}

export default function AuthCallbackPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <AuthCallbackHandler />
        </Suspense>
    )
}
