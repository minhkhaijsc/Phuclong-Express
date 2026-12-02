-- Migration: thêm thông tin để tạo mã VietQR cho danh mục tài khoản ngân hàng.
-- Màn Chuyển khoản hiện mã QR cho tài khoản có đủ MaNganHang + SoTaiKhoan.
-- Chỉ THÊM cột (cho phép NULL) — dòng cũ giữ nguyên, SP_LayTaiKhoanNganHang (SELECT *) tự trả thêm cột.
-- Idempotent — chạy lại an toàn.

IF COL_LENGTH('dbo.TaiKhoanNganHang', 'MaNganHang') IS NULL
    ALTER TABLE dbo.TaiKhoanNganHang ADD MaNganHang varchar(10) NULL;   -- mã BIN NAPAS, vd 970436 = Vietcombank
GO
IF COL_LENGTH('dbo.TaiKhoanNganHang', 'SoTaiKhoan') IS NULL
    ALTER TABLE dbo.TaiKhoanNganHang ADD SoTaiKhoan varchar(30) NULL;
GO
IF COL_LENGTH('dbo.TaiKhoanNganHang', 'ChuTaiKhoan') IS NULL
    ALTER TABLE dbo.TaiKhoanNganHang ADD ChuTaiKhoan nvarchar(150) NULL;
GO
IF COL_LENGTH('dbo.TaiKhoanNganHang', 'ChiNhanh') IS NULL
    ALTER TABLE dbo.TaiKhoanNganHang ADD ChiNhanh nvarchar(200) NULL;
GO
