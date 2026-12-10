-- Migration 10/12/2026: Tổng công nợ theo user — "Đến ngày" lấy trọn ngày cuối.
--
-- Lỗi cùng kiểu SP_Lay_CongNo1: backend gửi @DenNgay 'yyyy-MM-dd' (00:00) nên
-- NgayGhiNo between @TuNgay and @DenNgay bỏ mọi phát sinh có giờ của ngày cuối
-- (HP818 30–31/10: Phần thu 0 thay vì 5.024.194). Tiền ordered (ngaymuahang < @DenNgay)
-- cũng thiếu trọn ngày cuối.
-- Sửa: @DenNgay = 0h ngày hôm sau; phát sinh so >= @TuNgay AND < @DenNgay.
-- Bản trước khi sửa: _backup/ple-sp/SP_BaoCao_TongCongNoTheoUser-truoc-20261210.sql
GO
ALTER PROCEDURE [dbo].[SP_BaoCao_TongCongNoTheoUser]
	@username nvarchar(100)
	,@TuNgay datetime
	,@DenNgay datetime

AS
BEGIN
	-- Đến ngày lấy TRỌN ngày: đổi thành 0h ngày hôm sau, mọi chỗ so < @DenNgay (10/12/2026).
	SET @DenNgay = DATEADD(day, 1, CAST(@DenNgay AS date));
	IF(@username = '')
	BEGIN
		select 
			U.[UserName]
			,ISNULL((select sum([CanDoi]) from [CONGNO] where HienTai = 1 and DaXoa = 0 and Status =1 and [NgayGhiNo] < @TuNgay and UserName = U.UserName), 0) as DauKy
			,ISNULL(sum([DR]), 0) as PhanThu
			,ISNULL(sum([CR]), 0) as PhanChi
			--,sum([CR]) - sum([DR])  as ChenhLech
			,ISNULL((select sum([CanDoi]) from [CONGNO] where HienTai = 1 and DaXoa = 0 and Status =1 and [NgayGhiNo] < @TuNgay and UserName = U.UserName),0) + ISNULL(sum([CanDoi]), 0) as CuoiKy
			,ISNULL((select sum(tongtienVND) from Don_Hang where DaXoa = 0  and ngaymuahang < @DenNgay and UserName = U.UserName and trangthaiorder in ('Ordered', 'Shipped')),0)  as TienOrdered
			,case when ISNULL((select sum(tongtienVND) from Don_Hang where DaXoa = 0  and ngaymuahang < @DenNgay and UserName = U.UserName and trangthaiorder in ('Ordered', 'Shipped')),0) <>0 then
					(ISNULL((select sum([CanDoi]) from [CONGNO] where HienTai = 1 and DaXoa = 0 and Status =1 and [NgayGhiNo] < @TuNgay and UserName = U.UserName),0) + ISNULL(sum([CanDoi]), 0)/ISNULL((select sum(tongtienVND) from Don_Hang where DaXoa = 0  and ngaymuahang < @DenNgay and UserName = U.UserName and trangthaiorder in ('Ordered', 'Shipped')),0))
			else
					0
			end PhanTram
		FROM 
		(SELECT distinct UserName FROM CONGNO WHERE HienTai = 1 and DaXoa = 0) U
		LEFT JOIN [CONGNO] CN ON U.UserName = CN.UserName and HienTai = 1 and DaXoa = 0 and [Status] = 1 and [NgayGhiNo] >= @TuNgay and [NgayGhiNo] < @DenNgay
		group by U.[UserName]
	END
	ELSE
	BEGIN
		select 
			U.[UserName]
			,ISNULL((select sum([CanDoi]) from [CONGNO] where HienTai = 1 and DaXoa = 0 and Status =1 and [NgayGhiNo] < @TuNgay and UserName = U.UserName), 0) as DauKy
			,ISNULL(sum([DR]), 0) as PhanThu
			,ISNULL(sum([CR]), 0) as PhanChi
			--,sum([CR]) - sum([DR])  as ChenhLech
			,ISNULL((select sum([CanDoi]) from [CONGNO] where HienTai = 1 and DaXoa = 0 and Status =1 and [NgayGhiNo] < @TuNgay and UserName = U.UserName),0) + ISNULL(sum([CanDoi]), 0) as CuoiKy
			,ISNULL((select sum(tongtienVND) from Don_Hang where DaXoa = 0  and ngaymuahang < @DenNgay and UserName = U.UserName and trangthaiorder in ('Ordered', 'Shipped')),0)  as TienOrdered
			,case when ISNULL((select sum(tongtienVND) from Don_Hang where DaXoa = 0  and ngaymuahang < @DenNgay and UserName = U.UserName and trangthaiorder in ('Ordered', 'Shipped')),0) <>0 then  
					(ISNULL((select sum([CanDoi]) from [CONGNO] where HienTai = 1 and DaXoa = 0 and Status =1 and [NgayGhiNo] < @TuNgay and UserName = U.UserName),0) + ISNULL(sum([CanDoi]), 0) /ISNULL((select sum(tongtienVND) from Don_Hang where DaXoa = 0  and ngaymuahang < @DenNgay and UserName = U.UserName and trangthaiorder in ('Ordered', 'Shipped')),0))
			else
					0
			end PhanTram 
		FROM 
		(SELECT distinct UserName FROM CONGNO WHERE HienTai = 1 and DaXoa = 0) U
		LEFT JOIN [CONGNO] CN ON U.UserName = CN.UserName and HienTai = 1 and DaXoa = 0 and [Status] = 1 and [NgayGhiNo] >= @TuNgay and [NgayGhiNo] < @DenNgay
		WHERE U.UserName = @username
		group by U.[UserName]
	END
END





GO
