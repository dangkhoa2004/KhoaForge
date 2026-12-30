// Firebase names its errors. A visitor reads what happened and what to do next.
const TEXTS: Record<string, string> = {
  'invalid-credential': 'Email hoặc mật khẩu không đúng.',
  'wrong-password': 'Email hoặc mật khẩu không đúng.',
  'user-not-found': 'Email hoặc mật khẩu không đúng.',
  'user-mismatch': 'Bạn vừa chọn một tài khoản khác. Hãy chọn đúng tài khoản đang đăng nhập.',
  'invalid-email': 'Địa chỉ email không hợp lệ.',
  'email-already-in-use': 'Email này đã có tài khoản. Hãy đăng nhập hoặc đặt lại mật khẩu.',
  'weak-password': 'Mật khẩu quá yếu. Hãy dùng ít nhất 8 ký tự.',
  'password-does-not-meet-requirements': 'Mật khẩu chưa đạt yêu cầu. Hãy thêm chữ hoa, chữ số hoặc ký tự đặc biệt.',
  'user-disabled': 'Tài khoản này đã bị khóa.',
  'too-many-requests': 'Bạn đã thử quá nhiều lần. Hãy đợi vài phút rồi thử lại.',
  'quota-exceeded': 'Hôm nay hệ thống đã gửi hết số email cho phép. Hãy thử lại vào ngày mai.',
  'network-request-failed': 'Không kết nối được. Hãy kiểm tra mạng rồi thử lại.',
  'popup-blocked': 'Trình duyệt đã chặn cửa sổ đăng nhập. Hãy cho phép cửa sổ bật lên rồi thử lại.',
  'account-exists-with-different-credential': 'Email này đã đăng ký theo cách khác. Hãy đăng nhập theo cách bạn đã dùng trước đó.',
  'expired-action-code': 'Liên kết đã hết hạn. Hãy yêu cầu một email mới.',
  'invalid-action-code': 'Liên kết không đúng hoặc đã được dùng. Hãy yêu cầu một email mới.',
  'requires-recent-login': 'Vì lý do an toàn, hãy đăng xuất, đăng nhập lại rồi thử lần nữa.',
  'user-token-expired': 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.',
  'operation-not-allowed': 'Cách đăng nhập này chưa được bật.',
  'unauthorized-continue-uri': 'Địa chỉ website này chưa được phép gửi email.',
  'unauthorized-domain': 'Địa chỉ website này chưa được phép đăng nhập.',
}
const codeOf = (error: unknown) => String((error as { code?: unknown } | null)?.code ?? '').replace(/^auth\//, '')
// Closing the window of Google is a decision, not an error.
export const wasCancelled = (error: unknown) => ['popup-closed-by-user', 'cancelled-popup-request', 'user-cancelled'].includes(codeOf(error))
export function explain(error: unknown) {
  const text = TEXTS[codeOf(error)]
  if (!text) console.warn(error)
  return text ?? 'Có lỗi xảy ra. Hãy thử lại sau ít phút.'
}
