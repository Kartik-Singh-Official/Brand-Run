import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase';

import { getGeminiApiKeys } from '@/lib/geminiClient';

export const dynamic = 'force-dynamic';

export async function GET() {
  const geminiKeys = getGeminiApiKeys();

  return NextResponse.json({
    ok: true,
    app: 'run-my-brand-jammie',
    vercelEnv: process.env.VERCEL_ENV || 'local',
    supabaseConfigured: isSupabaseConfigured(),
    geminiConfigured: geminiKeys.length > 0,
    geminiKeysCount: geminiKeys.length,
  });
}
