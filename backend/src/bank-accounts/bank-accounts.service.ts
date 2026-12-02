import { Injectable, Inject } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';

export interface BankAccount {
  ID: number;
  TenTaiKhoanNganHang: string;
  GhiChu: string;
  MaNganHang: string | null;
  SoTaiKhoan: string | null;
  ChuTaiKhoan: string | null;
  ChiNhanh: string | null;
}

/** Thông tin để tạo mã VietQR — đều tuỳ chọn; đủ ngân hàng + số TK thì màn Chuyển khoản hiện QR. */
interface ThongTinQR {
  maNganHang?: string | null;
  soTaiKhoan?: string | null;
  chuTaiKhoan?: string | null;
  chiNhanh?: string | null;
}

export interface CreateBankAccountDto extends ThongTinQR {
  tenTaiKhoanNganHang: string;
  ghiChu?: string;
}

export type UpdateBankAccountDto = CreateBankAccountDto;

/** Chuẩn hoá + kiểm thông tin QR. Trả câu lỗi nếu sai. */
function chuanQR(d: ThongTinQR): { loi?: string; v: Record<string, string | null> } {
  const maNganHang = (d.maNganHang ?? '').toString().trim() || null;
  const soTaiKhoan = (d.soTaiKhoan ?? '').toString().replace(/\s/g, '') || null;
  const chuTaiKhoan = (d.chuTaiKhoan ?? '').toString().trim().toUpperCase().slice(0, 150) || null;
  const chiNhanh = (d.chiNhanh ?? '').toString().trim().slice(0, 200) || null;
  const v = { maNganHang, soTaiKhoan, chuTaiKhoan, chiNhanh };
  if (maNganHang && !/^[0-9]{6}$/.test(maNganHang)) return { loi: 'Mã ngân hàng không hợp lệ', v };
  if (soTaiKhoan && !/^[0-9]{6,19}$/.test(soTaiKhoan)) return { loi: 'Số tài khoản chỉ gồm 6–19 chữ số', v };
  if (soTaiKhoan && !maNganHang) return { loi: 'Chọn ngân hàng cho số tài khoản', v };
  return { v };
}

/**
 * Bank Accounts Service (DanhMucTaiKhoanNganHang)
 *
 * CRUD operations for bank account catalog
 */
@Injectable()
export class BankAccountsService {
  constructor(@Inject('SEQUELIZE') private sequelize: Sequelize) {}

  /**
   * Get all bank accounts
   */
  async findAll(): Promise<BankAccount[]> {
    try {
      const [data]: any[] = await this.sequelize.query(`
        SELECT ID, TenTaiKhoanNganHang, GhiChu, MaNganHang, SoTaiKhoan, ChuTaiKhoan, ChiNhanh
        FROM dbo.TaiKhoanNganHang
        WHERE DaXoa = 0
        ORDER BY TenTaiKhoanNganHang
      `);
      return data || [];
    } catch (error) {
      console.error('Error getting bank accounts:', error.message);
      return [];
    }
  }

  /**
   * Create new bank account (ThemTaiKhoanNganHang)
   */
  async create(createDto: CreateBankAccountDto, nguoiTao: string): Promise<{ success: boolean; id?: number; error?: string }> {
    const qr = chuanQR(createDto);
    if (qr.loi) return { success: false, error: qr.loi };
    try {
      const [result]: any[] = await this.sequelize.query(
        `INSERT INTO dbo.TaiKhoanNganHang (TenTaiKhoanNganHang, GhiChu, MaNganHang, SoTaiKhoan, ChuTaiKhoan, ChiNhanh)
         VALUES (:ten, :ghiChu, :maNganHang, :soTaiKhoan, :chuTaiKhoan, :chiNhanh);
         SELECT SCOPE_IDENTITY() as ID;`,
        { replacements: { ten: createDto.tenTaiKhoanNganHang, ghiChu: createDto.ghiChu || '', ...qr.v } },
      );
      const id = result[0]?.ID;

      await this.logAction(
        nguoiTao,
        'DanhMucTaiKhoanNganHang:ThemTaiKhoanNganHang',
        'Chinh sua',
        '',
        `TaiKhoanNganHangName: ${createDto.tenTaiKhoanNganHang}; GhiChu: ${createDto.ghiChu || ''}; NganHang: ${qr.v.maNganHang ?? ''}; SoTK: ${qr.v.soTaiKhoan ?? ''}`,
      );

      return { success: true, id };
    } catch (error) {
      console.error('Error creating bank account:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update bank account (CapNhatTaiKhoanNganHang)
   */
  async update(id: number, updateDto: UpdateBankAccountDto, nguoiCapNhat: string): Promise<{ success: boolean; error?: string }> {
    const qr = chuanQR(updateDto);
    if (qr.loi) return { success: false, error: qr.loi };
    try {
      await this.sequelize.query(
        `UPDATE dbo.TaiKhoanNganHang
         SET TenTaiKhoanNganHang = :ten, GhiChu = :ghiChu,
             MaNganHang = :maNganHang, SoTaiKhoan = :soTaiKhoan, ChuTaiKhoan = :chuTaiKhoan, ChiNhanh = :chiNhanh
         WHERE ID = :id`,
        { replacements: { ten: updateDto.tenTaiKhoanNganHang, ghiChu: updateDto.ghiChu || '', ...qr.v, id } },
      );

      await this.logAction(
        nguoiCapNhat,
        'DanhMucTaiKhoanNganHang:CapNhatTaiKhoanNganHang',
        'Chinh sua',
        String(id),
        `TaiKhoanNganHangName: ${updateDto.tenTaiKhoanNganHang}; GhiChu: ${updateDto.ghiChu || ''}; NganHang: ${qr.v.maNganHang ?? ''}; SoTK: ${qr.v.soTaiKhoan ?? ''}`,
      );

      return { success: true };
    } catch (error) {
      console.error('Error updating bank account:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Soft delete bank account (XoaTaiKhoanNganHang)
   */
  async remove(id: number, nguoiXoa: string): Promise<{ success: boolean; error?: string }> {
    try {
      await this.sequelize.query(
        `UPDATE dbo.TaiKhoanNganHang SET DaXoa = 1 WHERE ID = :id`,
        { replacements: { id } },
      );

      await this.logAction(
        nguoiXoa,
        'DanhMucTaiKhoanNganHang:XoaTaiKhoanNganHang',
        'Xoa',
        String(id),
        `TaiKhoanNganHangID: ${id}`,
      );

      return { success: true };
    } catch (error) {
      console.error('Error deleting bank account:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Log system action (ThemSystemLogs)
   */
  private async logAction(nguoiTao: string, nguon: string, hanhDong: string, doiTuong: string, noiDung: string): Promise<void> {
    try {
      await this.sequelize.query(
        `INSERT INTO dbo.tbSystemLogs (NguoiTao, NgayTao, Nguon, HanhDong, DoiTuong, NoiDung)
         VALUES (:nguoiTao, GETDATE(), :nguon, :hanhDong, :doiTuong, :noiDung)`,
        { replacements: { nguoiTao, nguon, hanhDong, doiTuong, noiDung } },
      );
    } catch (error) {
      console.error('Error logging action:', error.message);
    }
  }
}
