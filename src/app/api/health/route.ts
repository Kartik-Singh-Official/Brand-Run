import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  const geminiConfigured = Boolean(
    process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.includes('your_gemini')
  );

  return NextResponse.json({
    ok: true,
    app: 'run-my-brand-jammie',
    vercelEnv: process.env.VERCEL_ENV || 'local',
    supabaseConfigured: isSupabaseConfigured(),
    geminiConfigured,
  });
}
