import { NextResponse } from 'next/server';

export const NO_STORE_HEADERS: Record<string, string> = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
  Pragma: 'no-cache',
};

/**
 * Verifies same-origin for mutating browser requests (defense-in-depth alongside SameSite=Lax cookies).
 * Returns a 403 NextResponse if Origin mismatches request host; returns null when allowed.
 */
export function assertSameOrigin(request: Request): NextResponse | null {
  const origin = request.headers.get('origin');
  if (!origin) return null;

  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return NextResponse.json(
      { error: 'Nguồn yêu cầu (Origin) không hợp lệ.' },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim().toLowerCase();
  const headerHost = request.headers.get('host')?.trim().toLowerCase();
  let urlHost = '';
  try {
    urlHost = new URL(request.url).host.toLowerCase();
  } catch {
    urlHost = '';
  }

  const allowedHosts = new Set([forwardedHost, headerHost, urlHost].filter(Boolean) as string[]);
  if (allowedHosts.size > 0 && !allowedHosts.has(originHost)) {
    return NextResponse.json(
      { error: 'Yêu cầu cross-origin bị từ chối bởi chính sách bảo mật CSRF.' },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  return null;
}

export type BoundedJsonResult =
  | { ok: true; data: unknown }
  | { ok: false; response: NextResponse };

/**
 * Safely parses JSON request body while enforcing a strict byte ceiling to prevent DoS.
 */
export async function readJsonWithLimit(
  request: Request,
  maxBytes: number = 16_384,
): Promise<BoundedJsonResult> {
  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Kích thước dữ liệu gửi lên vượt quá giới hạn cho phép.' },
        { status: 413, headers: NO_STORE_HEADERS },
      ),
    };
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Không thể đọc nội dung yêu cầu.' },
        { status: 400, headers: NO_STORE_HEADERS },
      ),
    };
  }

  if (Buffer.byteLength(rawText, 'utf8') > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Kích thước dữ liệu gửi lên vượt quá giới hạn cho phép.' },
        { status: 413, headers: NO_STORE_HEADERS },
      ),
    };
  }

  try {
    const parsed: unknown = JSON.parse(rawText);
    return { ok: true, data: parsed };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Dữ liệu JSON không hợp lệ.' },
        { status: 400, headers: NO_STORE_HEADERS },
      ),
    };
  }
}
