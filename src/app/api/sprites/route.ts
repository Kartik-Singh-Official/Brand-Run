import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const spritesRoot = path.join(process.cwd(), 'public', 'sprites');
  const files: Record<string, string> = {};

  try {
    if (fs.existsSync(spritesRoot)) {
      const slugs = fs.readdirSync(spritesRoot, { withFileTypes: true });
      for (const entry of slugs) {
        if (!entry.isDirectory()) continue;
        const slugDir = path.join(spritesRoot, entry.name);
        const assets = fs.readdirSync(slugDir, { withFileTypes: true });

        // Prefer .webp over .png if both exist for a slot
        const ordered = assets
          .filter((a) => a.isFile() && /\.(png|webp)$/i.test(a.name))
          .sort((a, b) => (a.name.endsWith('.png') ? -1 : 1) - (b.name.endsWith('.png') ? -1 : 1));

        for (const asset of ordered) {
          const base = asset.name.replace(/\.(png|webp)$/i, '');
          const key = `${entry.name}/${base}`;
          files[key] = `/sprites/${entry.name}/${asset.name}`;
        }
      }
    }
  } catch {
    // Safe empty manifest fallback
  }

  return NextResponse.json(
    { files },
    {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    }
  );
}
