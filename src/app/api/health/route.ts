import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        status: 'ok',
        database: 'connected',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
      },
      { status: 200 },
    );
  } catch {
    return NextResponse.json(
      {
        status: 'degraded',
        database: 'disconnected',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
      },
      { status: 503 },
    );
  }
}
