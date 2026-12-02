'use client';

import { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { FiCreditCard, FiEdit2, FiCheck, FiX, FiPlus, FiRefreshCw, FiTrash2 } from 'react-icons/fi';
import apiClient from '@/lib/api-client';
import { NGAN_HANG, soTaiKhoanHopLe, tenNganHang } from '@/lib/vietqr';
import { coQR } from '@/app/components/qr-chuyen-khoan';

const QrChuyenKhoan = dynamic(() => import('@/app/components/qr-chuyen-khoan'), { ssr: false });

interface BankAccount {
  ID: number;
  TenTaiKhoanNganHang: string;
  GhiChu: string;
  MaNganHang?: string | null;
  SoTaiKhoan?: string | null;
  ChuTaiKhoan?: string | null;
  ChiNhanh?: string | null;
}

type Form = { ten: string; ghiChu: string; maNganHang: string; soTaiKhoan: string; chuTaiKhoan: string; chiNhanh: string };
const FORM_TRONG: Form = { ten: '', ghiChu: '', maNganHang: '', soTaiKhoan: '', chuTaiKhoan: '', chiNhanh: '' };

const oNhap =
  'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-[#14264b] focus:outline-none focus:ring-2 focus:ring-[#14264b]/20';

export default function BankAccountsPage() {
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Một form dùng cho cả thêm lẫn sửa: id = null là thêm mới.
  const [moForm, setMoForm] = useState(false);
  const [suaId, setSuaId] = useState<number | null>(null);
  const [form, setForm] = useState<Form>(FORM_TRONG);
  const [loiForm, setLoiForm] = useState('');
  const [dangLuu, setDangLuu] = useState(false);

  const fetchAccounts = useCallback(async () => {
    try {
      const { data } = await apiClient.get<{ data: BankAccount[] }>('/bank-accounts');
      setAccounts(data.data || []);
    } catch (err) {
      console.error('Failed to fetch bank accounts:', err);
      setError('Không thể tải danh sách tài khoản ngân hàng');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const doi = (k: keyof Form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const moThem = () => {
    setSuaId(null);
    setForm(FORM_TRONG);
    setLoiForm('');
    setMoForm(true);
  };

  const moSua = (a: BankAccount) => {
    setSuaId(a.ID);
    setForm({
      ten: a.TenTaiKhoanNganHang,
      ghiChu: a.GhiChu || '',
      maNganHang: a.MaNganHang || '',
      soTaiKhoan: a.SoTaiKhoan || '',
      chuTaiKhoan: a.ChuTaiKhoan || '',
      chiNhanh: a.ChiNhanh || '',
    });
    setLoiForm('');
    setMoForm(true);
  };

  const dong = () => {
    setMoForm(false);
    setSuaId(null);
    setForm(FORM_TRONG);
    setLoiForm('');
  };

  // Chưa gõ tên thì gợi ý từ ngân hàng + số TK + chủ TK — đây là chữ hiện trong ô chọn ở màn Chuyển khoản.
  const tenGoiY = [tenNganHang(form.maNganHang), form.soTaiKhoan && `STK ${form.soTaiKhoan}`, form.chuTaiKhoan.trim().toUpperCase()].filter(Boolean).join(' - ');

  const luu = async () => {
    const ten = (form.ten.trim() || tenGoiY).trim();
    const soTK = form.soTaiKhoan.replace(/\s/g, '');
    if (!ten) return setLoiForm('Vui lòng nhập tên tài khoản');
    if (soTK && !soTaiKhoanHopLe(soTK)) return setLoiForm('Số tài khoản chỉ gồm 6–19 chữ số');
    if (soTK && !form.maNganHang) return setLoiForm('Chọn ngân hàng để tạo được mã QR');
    setDangLuu(true);
    setLoiForm('');
    const than = {
      tenTaiKhoanNganHang: ten,
      ghiChu: form.ghiChu.trim(),
      maNganHang: form.maNganHang || null,
      soTaiKhoan: soTK || null,
      chuTaiKhoan: form.chuTaiKhoan.trim().toUpperCase() || null,
      chiNhanh: form.chiNhanh.trim() || null,
    };
    try {
      const { data } = suaId === null ? await apiClient.post('/bank-accounts', than) : await apiClient.put(`/bank-accounts/${suaId}`, than);
      if (data && data.success === false) {
        setLoiForm(data.error || 'Có lỗi trong quá trình thực hiện');
        return;
      }
      dong();
      fetchAccounts();
    } catch (err) {
      console.error('Failed to save bank account:', err);
      setLoiForm('Có lỗi trong quá trình thực hiện');
    } finally {
      setDangLuu(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc muốn xóa tài khoản ngân hàng này không?')) return;
    try {
      await apiClient.delete(`/bank-accounts/${id}`);
      setAccounts((prev) => prev.filter((a) => a.ID !== id));
    } catch (err) {
      console.error('Failed to delete bank account:', err);
      setError('Xóa thất bại, vui lòng thử lại');
    }
  };

  const xemTruoc = {
    TenTaiKhoanNganHang: form.ten || tenGoiY,
    MaNganHang: form.maNganHang,
    SoTaiKhoan: form.soTaiKhoan.replace(/\s/g, ''),
    ChuTaiKhoan: form.chuTaiKhoan.trim().toUpperCase(),
    ChiNhanh: form.chiNhanh,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#14264b]/10">
            <FiCreditCard className="h-5 w-5 text-[#14264b]" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-800">Danh mục tài khoản ngân hàng</h1>
            {!loading && (
              <p className="text-sm text-slate-500">
                Tổng <span className="font-semibold text-slate-700">{accounts.length}</span> tài khoản · tài khoản có số TK + ngân hàng sẽ hiện mã QR ở màn Chuyển khoản
              </p>
            )}
          </div>
        </div>
        <button
          onClick={moThem}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#14264b] px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#4ab5dd] focus:outline-none focus:ring-2 focus:ring-[#14264b]/30"
        >
          <FiPlus className="h-4 w-4" />
          Thêm mới
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span className="h-2 w-2 flex-shrink-0 rounded-full bg-red-500" />
          {error}
        </div>
      )}

      {/* Form thêm / sửa */}
      {moForm && (
        <div className="overflow-hidden rounded-2xl border border-[#14264b]/30 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-slate-50/60 px-6 py-3">
            <h2 className="text-sm font-semibold text-slate-700">{suaId === null ? 'Thêm tài khoản mới' : 'Sửa tài khoản'}</h2>
          </div>
          <div className="grid gap-6 px-6 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="space-y-4">
              {loiForm && (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-red-500" />
                  {loiForm}
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600">Ngân hàng</label>
                  <select value={form.maNganHang} onChange={(e) => doi('maNganHang', e.target.value)} className={oNhap}>
                    <option value="">— Chọn ngân hàng —</option>
                    {NGAN_HANG.map((n) => (
                      <option key={n.bin} value={n.bin}>
                        {n.ten}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600">Số tài khoản</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.soTaiKhoan}
                    onChange={(e) => doi('soTaiKhoan', e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="Chỉ gồm chữ số"
                    className={oNhap}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600">Chủ tài khoản</label>
                  <input type="text" value={form.chuTaiKhoan} onChange={(e) => doi('chuTaiKhoan', e.target.value)} placeholder="VD: CT TNHH ..." className={oNhap} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600">Chi nhánh</label>
                  <input type="text" value={form.chiNhanh} onChange={(e) => doi('chiNhanh', e.target.value)} placeholder="Tuỳ chọn" className={oNhap} />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-medium text-slate-600">
                    Tên hiển thị <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.ten}
                    onChange={(e) => doi('ten', e.target.value)}
                    placeholder={tenGoiY || 'Tên hiện trong ô chọn ngân hàng'}
                    className={oNhap}
                  />
                  {!form.ten && tenGoiY && <p className="text-xs text-slate-400">Để trống sẽ dùng: {tenGoiY}</p>}
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-medium text-slate-600">Ghi chú</label>
                  <input type="text" value={form.ghiChu} onChange={(e) => doi('ghiChu', e.target.value)} placeholder="Ghi chú (tùy chọn)..." className={oNhap} />
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={luu}
                  disabled={dangLuu}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#14264b] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#4ab5dd] disabled:opacity-50"
                >
                  {dangLuu ? <FiRefreshCw className="h-3.5 w-3.5 animate-spin" /> : <FiCheck className="h-3.5 w-3.5" />}
                  Lưu
                </button>
                <button
                  onClick={dong}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
                >
                  <FiX className="h-3.5 w-3.5" />
                  Huỷ
                </button>
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-slate-600">Xem trước mã QR</p>
              {coQR(xemTruoc) ? (
                <>
                  <QrChuyenKhoan taiKhoan={xemTruoc} />
                  <p className="mt-2 text-xs text-slate-500">Quét thử bằng app ngân hàng: phải ra đúng tên chủ tài khoản thì mới lưu.</p>
                </>
              ) : (
                <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-slate-200 text-center text-sm text-slate-400">
                  Chọn ngân hàng và nhập số tài khoản để có mã QR
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="divide-y divide-slate-100">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-6 py-4">
                <div className="h-4 w-48 animate-pulse rounded bg-slate-100" />
                <div className="ml-4 h-4 w-64 animate-pulse rounded bg-slate-100" />
                <div className="ml-auto h-6 w-14 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : accounts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
              <FiCreditCard className="h-8 w-8 text-slate-400" />
            </div>
            <p className="text-sm font-medium text-slate-600">Chưa có tài khoản ngân hàng nào</p>
            <p className="mt-1 text-xs text-slate-400">Nhấn &quot;Thêm mới&quot; để bắt đầu</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60">
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Tên tài khoản</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Ngân hàng · Số TK</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Ghi chú</th>
                <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">QR</th>
                <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {accounts.map((account) => (
                <tr key={account.ID} className="group transition-colors hover:bg-[#14264b]/5">
                  <td className="px-6 py-3 font-medium text-slate-800">{account.TenTaiKhoanNganHang}</td>
                  <td className="px-6 py-3 text-slate-600">
                    {account.SoTaiKhoan ? (
                      <>
                        {tenNganHang(account.MaNganHang) || '—'} · <span className="font-mono">{account.SoTaiKhoan}</span>
                        {account.ChuTaiKhoan && <div className="text-xs text-slate-400">{account.ChuTaiKhoan}</div>}
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-6 py-3 text-slate-500">{account.GhiChu || '—'}</td>
                  <td className="px-6 py-3 text-center">
                    {coQR(account) ? (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">Có QR</span>
                    ) : (
                      <span className="text-xs text-slate-400">Chưa có</span>
                    )}
                  </td>
                  <td className="px-6 py-3">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => moSua(account)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-800"
                      >
                        <FiEdit2 className="h-3.5 w-3.5" />
                        Sửa
                      </button>
                      <button
                        onClick={() => handleDelete(account.ID)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <FiTrash2 className="h-3.5 w-3.5" />
                        Xoá
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
