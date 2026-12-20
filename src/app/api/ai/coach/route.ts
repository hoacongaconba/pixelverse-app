import { NextResponse } from 'next/server';
import { coachLimiter, getClientIp } from '@/lib/server/rate-limit';
import { assertSameOrigin, NO_STORE_HEADERS, readJsonWithLimit } from '@/lib/server/security';
import { coachRequestSchema } from '@/lib/validation/schemas';
import { getAiCoachReply } from '@/lib/server/coach';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const csrfBlocked = assertSameOrigin(request);
  if (csrfBlocked) return csrfBlocked;

  const rl = coachLimiter.check(`coach:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'AI Pixel Coach đang bận. Vui lòng thử lại sau vài giây.' },
      { status: 429, headers: NO_STORE_HEADERS },
    );
  }

  const bodyResult = await readJsonWithLimit(request, 8_192);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = coachRequestSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    const firstErr = Object.values(parsed.error.flatten().fieldErrors).flat()[0];
    return NextResponse.json(
      { error: firstErr || 'Câu hỏi không hợp lệ.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const result = await getAiCoachReply(parsed.data);
  return NextResponse.json(result, { headers: NO_STORE_HEADERS });
}
