import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

export async function GET() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    // Debug: Return env check
    if (!supabaseUrl || !supabaseKey) {
        const availableKeys = Object.keys(process.env).filter(k => k.startsWith('NEXT'));
        return NextResponse.json({
            status: 'error',
            message: 'Env vars missing',
            hasUrl: !!supabaseUrl,
            hasKey: !!supabaseKey,
            availableNextKeys: availableKeys
        }, { status: 200 })
    }

    try {
        const supabase = createClient(supabaseUrl, supabaseKey)
        const { count, error } = await supabase
            .from('users')
            .select('*', { count: 'exact', head: true })

        if (error) {
            return NextResponse.json({ status: 'db_error', message: error.message, code: error.code || 'unknown' }, { status: 200 })
        }

        return NextResponse.json({ status: 'connected', count }, { status: 200 })

    } catch (e: any) {
        return NextResponse.json({ status: 'catch_error', message: e.message || String(e) }, { status: 200 })
    }
}
