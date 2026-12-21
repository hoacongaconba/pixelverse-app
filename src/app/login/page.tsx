import type { Metadata } from 'next';
import { LoginClient } from '@/components/features/LoginClient';
import { getEnabledOAuthProviders } from '@/lib/server/oauth';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Đăng nhập — PixelVerse',
  description: 'Đăng nhập bằng Email, mạng xã hội hoặc tài khoản Demo 1 chạm để trải nghiệm trọn bộ PixelVerse.',
};

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  cancelled: 'Bạn đã hủy đăng nhập mạng xã hội. Bạn có thể thử lại bất cứ lúc nào.',
  invalid_state: 'Phiên xác thực đã hết hạn hoặc không khớp. Vui lòng bấm đăng nhập lại.',
  provider_unavailable: 'Cổng đăng nhập này chưa được kích hoạt trên máy chủ.',
  rate_limited: 'Bạn thao tác quá nhanh. Vui lòng đợi vài giây rồi thử lại.',
  exchange_failed: 'Không thể xác thực thông tin từ nhà cung cấp. Vui lòng thử lại hoặc đăng nhập bằng Email.',
  invalid_provider: 'Nhà cung cấp đăng nhập không được hỗ trợ.',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ oauthError?: string }>;
}) {
  const params = await searchParams;
  const enabledProviders = getEnabledOAuthProviders();
  const initialError = params.oauthError
    ? OAUTH_ERROR_MESSAGES[params.oauthError] ?? 'Đăng nhập mạng xã hội thất bại. Vui lòng thử lại.'
    : '';

  return <LoginClient enabledProviders={enabledProviders} initialError={initialError} />;
}
