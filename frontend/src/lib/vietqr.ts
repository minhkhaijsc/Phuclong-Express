/**
 * Mã VietQR (chuẩn NAPAS, dựng trên EMVCo QR) — app ngân hàng nào ở Việt Nam
 * cũng quét được, tự điền sẵn ngân hàng, số tài khoản, số tiền, nội dung.
 *
 * Tự dựng chuỗi ở đây chứ không gọi dịch vụ ảnh ngoài (img.vietqr.io…): khỏi
 * phụ thuộc bên thứ ba, và số tài khoản không phải gửi đi đâu cả.
 */

/** Mã BIN NAPAS của ngân hàng — thứ VietQR cần, không phải tên. */
export const NGAN_HANG: { bin: string; ten: string }[] = [
  { bin: '970436', ten: 'Vietcombank' },
  { bin: '970418', ten: 'BIDV' },
  { bin: '970415', ten: 'VietinBank' },
  { bin: '970405', ten: 'Agribank' },
  { bin: '970407', ten: 'Techcombank' },
  { bin: '970422', ten: 'MB Bank' },
  { bin: '970416', ten: 'ACB' },
  { bin: '970432', ten: 'VPBank' },
  { bin: '970423', ten: 'TPBank' },
  { bin: '970403', ten: 'Sacombank' },
  { bin: '970443', ten: 'SHB' },
  { bin: '970437', ten: 'HDBank' },
  { bin: '970441', ten: 'VIB' },
  { bin: '970448', ten: 'OCB' },
  { bin: '970426', ten: 'MSB' },
  { bin: '970440', ten: 'SeABank' },
  { bin: '970431', ten: 'Eximbank' },
  { bin: '970449', ten: 'LPBank' },
  { bin: '970408', ten: 'GPBank' },
  { bin: '970412', ten: 'PVcomBank' },
  { bin: '970425', ten: 'ABBANK' },
  { bin: '970428', ten: 'Nam A Bank' },
  { bin: '970409', ten: 'Bac A Bank' },
];

export const tenNganHang = (bin?: string | null) => NGAN_HANG.find((n) => n.bin === bin)?.ten ?? '';

/** Bỏ dấu, chỉ giữ chữ số + chữ + khoảng trắng — app ngân hàng hay cắt/đổi ký tự lạ. */
export function noiDungCK(s: string, toiDa = 50): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, toiDa);
}

export const soTaiKhoanHopLe = (s?: string | null) => !!s && /^[0-9]{6,19}$/.test(s);

const truong = (id: string, giaTri: string) => id + String(giaTri.length).padStart(2, '0') + giaTri;

/** CRC-16/CCITT-FALSE (đa thức 0x1021, khởi đầu 0xFFFF) — EMVCo bắt buộc ở trường 63. */
function crc16(s: string): string {
  let crc = 0xffff;
  for (let i = 0; i < s.length; i++) {
    crc ^= s.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Chuỗi để vẽ QR. Có số tiền thì là QR "động" (12) — người quét không phải gõ
 * lại tiền; không có thì "tĩnh" (11), người quét tự nhập.
 */
export function chuoiVietQR(p: { bin: string; soTaiKhoan: string; soTien?: number; noiDung?: string }): string {
  const nguoiNhan = truong('00', 'A000000727') + truong('01', truong('00', p.bin) + truong('01', p.soTaiKhoan)) + truong('02', 'QRIBFTTA');
  const tien = p.soTien && p.soTien > 0 ? Math.round(p.soTien) : 0;
  const nd = p.noiDung ? noiDungCK(p.noiDung) : '';
  const than =
    truong('00', '01') +
    truong('01', tien ? '12' : '11') +
    truong('38', nguoiNhan) +
    truong('53', '704') +
    (tien ? truong('54', String(tien)) : '') +
    truong('58', 'VN') +
    (nd ? truong('62', truong('08', nd)) : '') +
    '6304';
  return than + crc16(than);
}
