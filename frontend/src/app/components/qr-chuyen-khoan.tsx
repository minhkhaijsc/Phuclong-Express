'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { chuoiVietQR, noiDungCK, soTaiKhoanHopLe, tenNganHang } from '@/lib/vietqr';

export interface TaiKhoanQR {
  TenTaiKhoanNganHang: string;
  MaNganHang?: string | null;
  SoTaiKhoan?: string | null;
  ChuTaiKhoan?: string | null;
  ChiNhanh?: string | null;
}

export const coQR = (tk?: TaiKhoanQR | null) => !!tk && !!tk.MaNganHang && soTaiKhoanHopLe(tk.SoTaiKhoan);

/**
 * Khung QR chuyển khoản: mã VietQR + thông tin tài khoản + nút chép.
 * Chỉ chạy ở trình duyệt (vẽ QR ra ảnh) — trang gọi qua next/dynamic, ssr:false.
 */
export default function QrChuyenKhoan({
  taiKhoan,
  soTien,
  noiDung,
  nho = false,
}: {
  taiKhoan: TaiKhoanQR;
  soTien?: number;
  noiDung?: string;
  nho?: boolean;
}) {
  const [anh, setAnh] = useState('');
  const [daChep, setDaChep] = useState('');
  const nd = noiDung ? noiDungCK(noiDung) : '';

  useEffect(() => {
    if (!coQR(taiKhoan)) return setAnh('');
    const chuoi = chuoiVietQR({ bin: taiKhoan.MaNganHang!, soTaiKhoan: taiKhoan.SoTaiKhoan!, soTien, noiDung: nd });
    QRCode.toDataURL(chuoi, { errorCorrectionLevel: 'M', margin: 1, width: 480 })
      .then(setAnh)
      .catch(() => setAnh(''));
  }, [taiKhoan, soTien, nd]);

  const chep = async (giaTri: string, ten: string) => {
    try {
      await navigator.clipboard.writeText(giaTri);
      setDaChep(ten);
      setTimeout(() => setDaChep(''), 1500);
    } catch {
      /* trình duyệt chặn — người dùng tự bôi đen chép */
    }
  };

  if (!coQR(taiKhoan)) return null;

  const dong = (nhan: string, giaTri: string, chepDuoc = false) => (
    <div className="flex items-start justify-between gap-3 py-1.5">
      <span className="shrink-0 text-xs text-slate-500">{nhan}</span>
      <span className="flex items-center gap-2 text-right text-sm font-semibold text-slate-800">
        <span className="break-all">{giaTri}</span>
        {chepDuoc && (
          <button
            type="button"
            onClick={() => chep(giaTri, nhan)}
            className="shrink-0 cursor-pointer rounded-md border border-slate-200 px-2 py-0.5 text-xs font-medium text-[#14264b] hover:bg-slate-50"
          >
            {daChep === nhan ? 'Đã chép' : 'Chép'}
          </button>
        )}
      </span>
    </div>
  );

  return (
    <div className={`flex ${nho ? 'flex-row items-center' : 'flex-col sm:flex-row'} gap-4 rounded-xl border border-[#14264b]/20 bg-white p-4`}>
      <div className="flex shrink-0 flex-col items-center">
        {anh ? (
          <img src={anh} alt="Mã QR chuyển khoản" className={nho ? 'h-28 w-28' : 'h-52 w-52'} />
        ) : (
          <div className={`${nho ? 'h-28 w-28' : 'h-52 w-52'} animate-pulse rounded bg-slate-100`} />
        )}
        {!nho && <span className="mt-1 text-xs text-slate-500">Quét bằng app ngân hàng bất kỳ</span>}
      </div>
      <div className="min-w-0 flex-1 divide-y divide-slate-100">
        {dong('Ngân hàng', tenNganHang(taiKhoan.MaNganHang))}
        {dong('Số tài khoản', taiKhoan.SoTaiKhoan!, true)}
        {taiKhoan.ChuTaiKhoan && dong('Chủ tài khoản', taiKhoan.ChuTaiKhoan)}
        {!nho && taiKhoan.ChiNhanh && dong('Chi nhánh', taiKhoan.ChiNhanh)}
        {!nho && soTien && soTien > 0 ? dong('Số tiền', new Intl.NumberFormat('vi-VN').format(soTien) + ' đ') : null}
        {!nho && nd && dong('Nội dung', nd, true)}
      </div>
    </div>
  );
}
