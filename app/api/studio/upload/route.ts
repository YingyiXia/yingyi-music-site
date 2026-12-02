import { NextResponse } from 'next/server';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { denyUnlessAuthed } from '@/lib/studio/guard';

// Issues a short-lived client-upload token; the browser then sends the file straight to Blob.
export async function POST(req: Request) {
  const denied = await denyUnlessAuthed();
  if (denied) return denied;
  const body = (await req.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: ['audio/mpeg', 'image/jpeg', 'image/png', 'image/webp'],
        maximumSizeInBytes: 40 * 1024 * 1024,
        addRandomSuffix: true,
      }),
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
