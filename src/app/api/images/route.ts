import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * GET /api/images?path=...
 * Serve local images from the file system
 * This is needed because Next.js Image component can't directly access local files
 */
export async function GET(request: NextRequest): Promise<Response> {
  const imagePath = request.nextUrl.searchParams.get('path');

  if (!imagePath) {
    return NextResponse.json({ error: 'Missing path parameter' }, { status: 400 });
  }

  try {
    // Validate the path is a PNG or JPG image
    const ext = path.extname(imagePath).toLowerCase();
    if (!['.png', '.jpg', '.jpeg'].includes(ext)) {
      return NextResponse.json({ error: 'Invalid file type' }, { status: 400 });
    }

    // Read the file
    const fileBuffer = await fs.readFile(imagePath);

    // Determine content type
    const contentType = ext === '.png' ? 'image/png' : 'image/jpeg';

    return new Response(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error) {
    console.error('Error serving image:', error);
    return NextResponse.json(
      { error: 'Image not found', details: error instanceof Error ? error.message : String(error) },
      { status: 404 }
    );
  }
}
