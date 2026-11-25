/**
 * Khoá ký token đăng nhập.
 *
 * VÌ SAO KHÔNG CÒN GIÁ TRỊ DỰ PHÒNG: tới 25/11/2026 code viết
 * `process.env.JWT_SECRET || 'your_jwt_secret_key_here'` và
 * `process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key'`. Trên máy thật,
 * JWT_SECRET đặt đúng bằng chuỗi mẫu đó, còn JWT_REFRESH_SECRET thì không đặt —
 * tức là ai đọc được mã nguồn cũng tự ký được token vào BẤT KỲ tài khoản nào,
 * kể cả Admin. Thêm vào đó jwt.strategy còn in khoá ra log khi khởi động.
 *
 * Giờ: thiếu khoá, khoá ngắn, hoặc khoá là chuỗi mẫu → API KHÔNG CHẠY, báo lỗi
 * rõ ràng. Thà sập lúc khởi động còn hơn chạy với khoá ai cũng biết.
 * Không bao giờ in khoá ra log.
 */
const CHUOI_MAU = ['your_jwt_secret_key_here', 'your-refresh-secret-key', 'secret', 'changeme'];

function lay(ten: string): string {
  const v = process.env[ten];
  if (!v || v.length < 32 || CHUOI_MAU.includes(v) || /^your[_-]/i.test(v)) {
    throw new Error(
      `[auth] ${ten} chưa đặt hoặc không an toàn (cần chuỗi ngẫu nhiên ≥ 32 ký tự, không phải chuỗi mẫu). API không khởi động.`,
    );
  }
  return v;
}

export const khoaTruyCap = (): string => lay('JWT_SECRET');
export const khoaGiaHan = (): string => lay('JWT_REFRESH_SECRET');
