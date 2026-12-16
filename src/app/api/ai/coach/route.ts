import { NextResponse } from 'next/server';
import { coachLimiter, getClientIp } from '@/lib/server/rate-limit';
import { coachRequestSchema } from '@/lib/validation/schemas';
import { getAiCoachReply } from '@/lib/server/coach';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const rl = coachLimiter.check(`coach:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'AI Pixel Coach đang bận. Vui lòng thử lại sau vài giây.' },
      { status: 429 },
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Dữ liệu JSON không hợp lệ.' }, { status: 400 });
  }

  const parsed = coachRequestSchema.safeParse(raw);
  if (!parsed.success) {
    const firstErr = Object.values(parsed.error.flatten().fieldErrors).flat()[0];
    return NextResponse.json({ error: firstErr || 'Câu hỏi không hợp lệ.' }, { status: 400 });
  }

  const result = await getAiCoachReply(parsed.data);
  return NextResponse.json(result);
}
