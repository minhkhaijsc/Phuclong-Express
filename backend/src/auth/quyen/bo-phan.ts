/**
 * BẢN ĐỒ PHÂN QUYỀN — nguồn duy nhất.
 *
 * VÌ SAO CẦN VIẾT LẠI: trước tệp này, hệ thống thực tế KHÔNG phân quyền.
 * Phía máy chủ chỉ có JwtAuthGuard (đăng nhập hay chưa), còn phía web thì
 * `app/admin/layout.tsx` xét đúng một điều kiện: "có ít nhất 1 vai trò" là mở
 * toàn bộ 70 trang quản trị. Hệ quả là muốn ai làm được việc gì thì phải cấp
 * `Admin` cho họ — ngày 10/10/2026 có 17 tài khoản mang vai trò Admin, trong đó
 * có cả CSKH, MKT, kế toán, mua hàng. CSDL chỉ có 4 vai trò: Admin, Kho, Sale,
 * Order.
 *
 * CÁCH HOẠT ĐỘNG:
 *   • Mỗi tài khoản thuộc một hoặc nhiều BỘ PHẬN (lưu trong AspNetUserRoles như
 *     cũ — không đổi lược đồ CSDL).
 *   • Mỗi MIỀN là một nhóm chức năng, khớp với một nhóm trên thanh điều hướng.
 *   • Mỗi bộ phận có, trên từng miền, quyền `xem` và/hoặc `sua`. Guard suy ra
 *     cần quyền nào từ phương thức HTTP: GET/HEAD → xem, còn lại → sua. Những
 *     route đi lệch quy ước đó (POST nhưng chỉ đọc, ví dụ POST /orders/list)
 *     được đánh dấu riêng bằng @Quyen().
 *   • Ngoài ra có vài QUYỀN LẺ không thuộc miền nào (xem giá NCC, tạo tài
 *     khoản, duyệt công nợ…).
 *
 * KHÁCH HÀNG (tài khoản không có vai trò nào — 938/981 tài khoản) đi theo một
 * danh sách miền riêng ở dưới. Việc giới hạn khách chỉ thấy dữ liệu của mình
 * vẫn do từng controller lọc theo UserName như trước; tệp này chỉ quyết định
 * khách có được chạm vào miền đó hay không.
 */

/** Bộ phận — tên phải trùng đúng cột Name trong AspNetRoles. */
export const BO_PHAN = {
  Admin: 'Admin',
  CSKH: 'CSKH',
  MuaHang: 'MuaHang',
  KeToan: 'KeToan',
  VanChuyen: 'VanChuyen',
  MKT: 'MKT',
  Kho: 'Kho',
  KhoSG: 'KhoSG',
} as const;
export type BoPhan = (typeof BO_PHAN)[keyof typeof BO_PHAN];

/**
 * Cấp — độc lập với bộ phận, dùng để mở Dashboard. Cũng lưu trong
 * AspNetUserRoles để không phải thêm cột; giao diện hiện thành ô tick riêng
 * ("Trưởng phòng" / "Giám đốc") chứ không xếp lẫn vào danh sách bộ phận.
 */
export const CAP = {
  TruongPhong: 'TruongPhong',
  GiamDoc: 'GiamDoc',
} as const;
export type Cap = (typeof CAP)[keyof typeof CAP];

/**
 * Vai trò cũ còn trong CSDL. Giữ lại để NGÀY TRIỂN KHAI KHÔNG AI BỊ KHOÁ:
 * tài khoản chưa được gán bộ phận mới vẫn chạy theo ánh xạ này, khách hàng
 * tự đổi dần sau.
 *
 * `Admin` cũ vẫn là Admin — nghĩa là 17 tài khoản kia tạm thời chưa bị siết.
 * Siết lúc nào là quyết định của bên khách, không phải việc của lần triển khai.
 */
export const VAI_TRO_CU: Record<string, BoPhan> = {
  Admin: BO_PHAN.Admin,
  Sale: BO_PHAN.CSKH,
  Order: BO_PHAN.MuaHang,
  Kho: BO_PHAN.Kho,
};

/** Miền chức năng — khớp các nhóm trên thanh điều hướng admin. */
export const MIEN = {
  dashboard: 'dashboard',
  muaHang: 'muaHang',
  vanChuyen: 'vanChuyen',
  congNo: 'congNo',
  baoCao: 'baoCao',
  taiKhoan: 'taiKhoan',
  danhMuc: 'danhMuc',
  diaChi: 'diaChi',
  nhatKy: 'nhatKy',
  noiDung: 'noiDung',
  /** Việc của riêng người đang đăng nhập: thông báo, đổi mật khẩu, tải ảnh lên. */
  rieng: 'rieng',
} as const;
export type Mien = (typeof MIEN)[keyof typeof MIEN];

export const NHAN_MIEN: Record<Mien, string> = {
  dashboard: 'Dashboard thống kê',
  muaHang: 'Mua hàng giúp',
  vanChuyen: 'Vận chuyển — tracking, lô hàng',
  congNo: 'Quản lý công nợ',
  baoCao: 'Báo cáo công nợ',
  taiKhoan: 'Tài khoản & vai trò',
  danhMuc: 'Danh mục & cấu hình',
  diaChi: 'Địa chỉ nhận hàng',
  nhatKy: 'Nhật ký hệ thống',
  noiDung: 'Bài viết & thắc mắc',
  rieng: 'Việc cá nhân',
};

/** Quyền lẻ, không gắn với một miền. */
export const QUYEN_LE = {
  /**
   * Xem (và nhập) khối NHÀ CUNG CẤP cùng con số LÃI/LỖ trên từng dòng đơn, và
   * mở danh mục nhà cung cấp.
   *
   * Yêu cầu bên khách 12/10/2026, nguyên văn: "phần nhập thông tin của NCC cũng
   * như Lãi/Lỗ, chỉ quyền mua hàng, kế toán, GD với được quyền xem. Các nhân sự
   * còn lại k được xem". Nên quyền này CHỈ có ở Admin, Mua hàng, Kế toán và cấp
   * Giám đốc.
   *
   * ĐÃ THU LẠI ngày 12/10/2026: trước đó Vận chuyển, MKT, Kho và Kho SG cũng
   * được cấp — đó là tôi suy ra từ yêu cầu cũ (yêu cầu cũ chỉ nói CSKH không
   * được xem, nên tôi cho tất cả bộ phận còn lại). Lần này bên khách kể TÊN
   * từng bộ phận được xem, nên bỏ bốn bộ phận kia. Thu lại không làm vỡ gì:
   * tới trước hôm nay `giaNcc` chưa được gắn vào route hay màn hình nào cả,
   * nó mới chỉ là một mã nằm trong bảng.
   */
  giaNcc: 'giaNcc',
  /**
   * Mở trang công nợ phải trả nhà cung cấp (/admin/debt-reports/supplier).
   *
   * Hẹp hơn `giaNcc` một bậc, theo đúng yêu cầu: khối NCC trên đơn thì "mua
   * hàng, kế toán, GD", còn trang công nợ phải trả thì "quyền kế toán, GD dc
   * xem" — không có mua hàng. Hai câu khác nhau nên hai quyền khác nhau, chứ
   * không gộp cho gọn rồi mở rộng hơn mức bên khách cho.
   */
  congNoNcc: 'congNoNcc',
  /**
   * Xem bảng tỷ giá trong khu quản trị (/admin/exchange-rates), CHỈ XEM.
   *
   * Yêu cầu bên khách 26/10/2026: "mục tỷ giá anh mở các tk của Kho xem giúp e".
   * Tách riêng khỏi miền `danhMuc` vì cho Kho cả miền đó là mở luôn kỳ, danh
   * sách website, tài khoản ngân hàng, công mua hàng — rộng hơn mức được hỏi.
   * Ai đã xem được `danhMuc` thì tự có quyền này (xem QuyenService.tinh).
   * Sửa tỷ giá vẫn đòi `danhMuc.sua`.
   */
  xemTyGia: 'xemTyGia',
  /**
   * Hợp đồng mẫu + tạo link hợp đồng cho khách ký online (/admin/hop-dong).
   * Yêu cầu bên khách 28/10/2026: "cả 3" — Admin, CSKH, Kế toán.
   */
  hopDong: 'hopDong',
  /** Duyệt dòng công nợ khách báo chuyển khoản. */
  duyetCongNo: 'duyetCongNo',
  /** Tạo tài khoản khách hàng. */
  taoKhach: 'taoKhach',
  /** Tạo tài khoản nhân viên. */
  taoNhanVien: 'taoNhanVien',
  /**
   * Đổi mã đăng nhập của KHÁCH (POST /users/:id/doi-ma) — kéo theo đơn, công
   * nợ, kiện hàng, hợp đồng sang mã mới.
   *
   * 25/11/2026, anh Quang: "cho cskh đổi luôn mà TP mới dc". Nên: Admin +
   * Trưởng phòng CSKH, nhân viên CSKH thường KHÔNG. Trước đó route đòi cả
   * `taiKhoan.sua` lẫn `quanLyRole` (= chỉ Admin) trong khi web hiện ô đổi mã
   * cho ai có một trong hai — CSKHTHUPHUONG bấm là 403.
   */
  doiMaKhach: 'doiMaKhach',
  /** Xem danh sách tài khoản khách hàng. */
  xemDanhSachKhach: 'xemDanhSachKhach',
  /**
   * Xem email và số điện thoại của khách — trên màn Danh sách User và trong
   * file Excel xuất ra từ màn đó.
   *
   * Yêu cầu bên khách 22/10/2026, nguyên văn: "giúp e mở quyền xem, xuất file
   * user cho đội kế toán a nhé, ẩn thông tin mail và sdt với kế toán ạ".
   *
   * TÁCH RIÊNG khỏi `xemDanhSachKhach` chứ không gộp: kế toán phải mở được
   * đúng màn đó và xuất được file, chỉ riêng hai cột liên hệ là không. Một mã
   * cho cả hai việc thì hoặc kế toán không vào được màn, hoặc vào được rồi đọc
   * luôn email — không có cách thứ ba.
   *
   * Che ở TẦNG API chứ không chỉ ẩn cột trên web: `GET /users` trả thẳng
   * `Email` và `PhoneNumber` của cả 985 tài khoản, ẩn cột mà không che ở máy
   * chủ thì mở tab Network là đọc được hết. Xem `users/che-lien-he.ts`.
   */
  xemLienHeKhach: 'xemLienHeKhach',
  /**
   * Xem email/số điện thoại của MỌI khách, kể cả khách do sales khác phụ trách.
   *
   * Yêu cầu bên khách 23/10/2026, nguyên văn: "gán danh sách khách theo mỗi nv
   * sales phụ trách chính. Sales chỉ có thể xem thông tin cá nhân của các khách
   * mình phụ trách, ko xem được thông tin khách của sales khác (trừ TP,PP)".
   *
   * Nên `xemLienHeKhach` từ nay chỉ còn nghĩa là "xem được của khách MÌNH phụ
   * trách" (cùng khách chưa gán cho ai — chốt với anh Quang 23/10: chưa gán
   * thì để mở, không khoá việc của 15 sales trong lúc chưa gán xong). Mã này
   * mới là "xem hết".
   *
   * Ai có: Admin, và Trưởng phòng / Giám đốc của bộ phận VỐN xem được liên hệ
   * khách — xem `QuyenService.tinh`. Không cấp theo cấp một cách trơn: tài
   * khoản KETOAN mang cấp Trưởng phòng, cấp trơn là kế toán đọc được hết số
   * điện thoại — ngược hẳn yêu cầu 22/10. "PP" (phó phòng) dùng chung ô tick
   * Trưởng phòng, chưa có cấp riêng.
   */
  xemLienHeMoiKhach: 'xemLienHeMoiKhach',
  /**
   * Gán / đổi CSKH phụ trách của khách, kể cả nhập hàng loạt bằng Excel.
   *
   * Cùng tập người với `xemLienHeMoiKhach`. Không thể cho sales thường tự gán:
   * gán được là tự kéo khách của người khác về mình, và thế là đọc được số
   * điện thoại — cái rào vừa dựng ra để chặn.
   */
  phanKhachCskh: 'phanKhachCskh',
  /** Thêm/sửa/xoá vai trò, gán bộ phận cho người khác. */
  quanLyRole: 'quanLyRole',
  /**
   * Tạo dòng công nợ báo đã chuyển khoản (/chuyen-khoan).
   *
   * Tách riêng khỏi `congNo.sua` vì đây là việc DUY NHẤT khách được ghi vào
   * miền công nợ. Cho khách cả `congNo.sua` thì cùng lúc mở luôn
   * `PUT/DELETE /debt-reports/management/:id` — tức là khách sửa hay xoá được
   * bất kỳ dòng công nợ nào của bất kỳ ai, chỉ cần biết số id.
   */
  baoChuyenKhoan: 'baoChuyenKhoan',
} as const;
export type QuyenLe = (typeof QUYEN_LE)[keyof typeof QUYEN_LE];

export interface QuyenMien {
  xem?: true;
  sua?: true;
}

export interface MoTaBoPhan {
  nhan: string;
  /** Gợi ý nhận dạng: tiền tố tên đăng nhập mà bộ phận này đang dùng. */
  tienTo?: readonly string[];
  mien: Partial<Record<Mien, QuyenMien>>;
  le?: readonly QuyenLe[];
}

const XEM: QuyenMien = { xem: true };
const SUA: QuyenMien = { xem: true, sua: true };

/** Mọi miền trừ `taiKhoan` và `nhatKy` — hai miền này chỉ Admin được vào. */
const moiMien = (q: QuyenMien): Partial<Record<Mien, QuyenMien>> => ({
  muaHang: q,
  vanChuyen: q,
  congNo: q,
  baoCao: q,
  danhMuc: q,
  diaChi: q,
  noiDung: q,
  rieng: SUA,
});

/**
 * BẢNG QUYỀN. Lấy nguyên văn từ yêu cầu của bên khách ngày 10/10/2026:
 *
 *   1. Kho       — xem trang Mua hàng giúp
 *   2. CSKH      — xem tất cả; trang Mua hàng giúp không được sửa; không xem giá NCC
 *   3. Mua hàng  — xem all, được sửa
 *   4. Kế toán   — xem all, được sửa
 *   5. Vận chuyển— xem all, không được sửa
 *   6. MKT       — xem all, không được sửa
 *   • Dashboard  — Trưởng phòng, Admin, Giám đốc
 *   • Tạo tài khoản — Admin tạo tất cả, CSKH tạo tài khoản khách. Các bộ phận
 *     còn lại không được xem danh sách tài khoản khách hàng.
 *
 * HAI CHỖ ĐÃ SUY RA, CẦN BÊN KHÁCH XÁC NHẬN (ghi rõ ở đây để sau còn truy):
 *
 *   a) Kho: đọc đúng từng chữ thì Kho CHỈ được xem trang Mua hàng giúp, nghĩa là
 *      mất luôn tracking và lô hàng — mà đó chính là việc của kho, và hiện 9 tài
 *      khoản KHO* đang làm. Nên ở đây Kho = sửa được miền Vận chuyển (giữ như
 *      đang chạy) + xem Mua hàng giúp. Nếu bên khách muốn đúng nghĩa hẹp thì bỏ
 *      dòng `vanChuyen: SUA` bên dưới.
 *   b) CSKH: yêu cầu chỉ nói "không được sửa trang Mua hàng giúp", không nói các
 *      trang khác — khác hẳn mục 5 và 6 vốn ghi thẳng "không được edit". Nên
 *      hiểu là CSKH sửa được những miền còn lại.
 */
export const BANG_QUYEN: Record<BoPhan, MoTaBoPhan> = {
  [BO_PHAN.Admin]: {
    nhan: 'Admin',
    tienTo: ['QL'],
    mien: {
      ...moiMien(SUA),
      dashboard: XEM,
      taiKhoan: SUA,
      nhatKy: XEM,
    },
    le: [
      QUYEN_LE.giaNcc,
      QUYEN_LE.congNoNcc,
      QUYEN_LE.duyetCongNo,
      QUYEN_LE.taoKhach,
      QUYEN_LE.taoNhanVien,
      QUYEN_LE.doiMaKhach,
      QUYEN_LE.xemDanhSachKhach,
      QUYEN_LE.xemLienHeKhach,
      QUYEN_LE.xemLienHeMoiKhach,
      QUYEN_LE.phanKhachCskh,
      QUYEN_LE.quanLyRole,
      QUYEN_LE.baoChuyenKhoan,
      QUYEN_LE.hopDong,
    ],
  },

  /**
   * CSKH giữ `danhMuc.sua` (tỷ giá, kỳ, số tài khoản ngân hàng) — có kiểm dữ
   * liệu trước khi quyết, không suy đoán: trong TY_GIA_HISTORY, 61 trên 65 lần
   * đổi tỷ giá bằng tay là do tài khoản CSKH làm (CSKHTHUPHUONG 54 lần,
   * CSKHHAIMINH 6, CSKHHUONGTRAN 1; còn lại MKT_LUYEN 4 lần). Siết miền này
   * lại cho "gọn" là chặn đúng việc họ đang làm hằng ngày.
   */
  [BO_PHAN.CSKH]: {
    nhan: 'CSKH',
    tienTo: ['CSKH'],
    mien: {
      ...moiMien(SUA),
      /**
       * CSKH SỬA ĐƯỢC khu Mua hàng giúp, dù yêu cầu viết "đối với trang mua
       * hàng giúp không có quyền edit".
       *
       * Ngày 10/10/2026 tôi làm đúng câu chữ đó và đẩy lên: CSKHMAILINH lên
       * đơn hộ khách thì bị 403, web đá về trang chủ, bên khách báo ngay trong
       * buổi. Tôi lui lại và đếm nhật ký 30 ngày của các tài khoản mang vai
       * trò `Sale`:
       *
       *     564  QLDatHang_Them:ThemDatHangSimpleCoTamTinh   (tạo đơn hộ khách)
       *     122  QLDatHang_LietKe:CapNhatDonHang...          (sửa đơn)
       *     120  EditOrder_NgayVeVN:CapNhatNgayVeVN          (ngày hàng về VN)
       *      22  QLDatHang_MassCancel:MassCancel             (huỷ hàng loạt)
       *      12  EditOrderDetail:CapNhatDonHang
       *
       * Hơn 800 thao tác ghi mỗi tháng, tức là việc chính của họ chứ không
       * phải ngoại lệ. "Không được edit" chắc là nói tới một màn hẹp hơn —
       * phải hỏi lại bên khách là màn nào. Trong lúc chưa rõ thì để mở, vì
       * chặn nhầm là cả bộ phận ngồi chơi.
       *
       * Phần chắc chắn trong yêu cầu — không xem giá NCC — vẫn giữ, bằng quyền
       * lẻ `giaNcc` ở dưới.
       */
      muaHang: SUA,
      // Mở miền tài khoản để còn tạo và sửa tài khoản KHÁCH. Chặn chạm vào
      // nhân viên là việc của tầng kiểm tra trong users.service, không phải ở đây.
      taiKhoan: SUA,
    },
    le: [
      QUYEN_LE.duyetCongNo,
      QUYEN_LE.taoKhach,
      QUYEN_LE.xemDanhSachKhach,
      // CSKH phải gọi và gửi mail cho khách — hai cột liên hệ là việc của họ.
      QUYEN_LE.xemLienHeKhach,
      QUYEN_LE.baoChuyenKhoan,
      QUYEN_LE.hopDong,
    ],
  },

  [BO_PHAN.MuaHang]: {
    nhan: 'Mua hàng',
    tienTo: ['MH', 'DH'],
    mien: moiMien(SUA),
    le: [QUYEN_LE.giaNcc, QUYEN_LE.duyetCongNo, QUYEN_LE.baoChuyenKhoan],
  },

  /**
   * Kế toán mở được Dashboard — yêu cầu bên khách 15/10/2026, sau khi có màn
   * "Báo cáo sản lượng khách hàng": họ hỏi trang đó cho kế toán xem luôn, mà
   * trang đó nằm trong miền `dashboard`.
   *
   * Mở cả miền chứ không làm riêng một quyền lẻ cho đúng một báo cáo: miền
   * `dashboard` toàn là số liệu CHỈ ĐỌC (doanh thu, khách mới, sản lượng, tuổi
   * nợ, vận hành) — đúng thứ kế toán vẫn phải đối chiếu. Thêm một mã quyền mới
   * cho một màn thì lần sau có màn nữa lại thêm mã nữa.
   *
   * XEM chứ không SUA: dashboard không có đường ghi nào, để SUA chỉ là mở rộng
   * vô cớ.
   */
  [BO_PHAN.KeToan]: {
    nhan: 'Kế toán',
    tienTo: ['KT', 'KETOAN'],
    mien: { ...moiMien(SUA), dashboard: XEM },
    le: [
      QUYEN_LE.giaNcc,
      QUYEN_LE.congNoNcc,
      QUYEN_LE.duyetCongNo,
      /**
       * Mở màn Danh sách User cho kế toán — yêu cầu bên khách 22/10/2026:
       * "mở quyền xem, xuất file user cho đội kế toán".
       *
       * KHÔNG kèm `xemLienHeKhach`, nên email và số điện thoại bị cắt khỏi cả
       * bảng lẫn file Excel. Đó là nửa sau của cùng câu yêu cầu: "ẩn thông tin
       * mail và sdt với kế toán".
       *
       * Cố ý KHÔNG mở cả miền `taiKhoan`: mở miền thì kế toán vào được luôn
       * trang Role, trang Khách ngừng giao dịch và mọi route GET của
       * UsersController (`/users/:id`, `/users/:id/roles`, `/users/:id/kiem-ke`).
       * Thay vào đó `GET /users` và `GET /users/cskh` đổi sang đòi đúng một mã
       * `xemDanhSachKhach` — không nới cho ai khác, vì Admin và CSKH vốn đã có
       * cả hai mã.
       *
       * Một hệ quả có thật, đã cân nhắc: `xemDanhSachKhach` cũng là mã mở
       * `xemHoDuoc` ở dashboard (xem dashboard.controller), nên kế toán xem
       * được tổng quan của từng khách. Không phải thông tin mới — kế toán vốn
       * đã có cả miền `congNo` và `baoCao` của mọi khách.
       */
      QUYEN_LE.xemDanhSachKhach,
      QUYEN_LE.baoChuyenKhoan,
      QUYEN_LE.hopDong,
    ],
  },

  [BO_PHAN.VanChuyen]: {
    nhan: 'Vận chuyển',
    tienTo: ['VC'],
    mien: { ...moiMien(XEM), rieng: SUA },
  },

  /**
   * MKT mở được Dashboard — yêu cầu bên khách 15/10/2026, cùng đợt với Kế toán.
   *
   * Khớp với ghi chú họ viết ngay trên bảng phân bộ phận cho tài khoản
   * MKT_LUYEN: "cho xem hết để e có thể nhận thông tin từ các bộ phận sửa web".
   * Bộ phận này vốn đã là CHỈ XEM ở mọi miền, nên thêm `dashboard` là đi đúng
   * mạch đó chứ không phải nới quyền.
   *
   * Vẫn KHÔNG có `giaNcc`: "xem hết" ở đây là xem số liệu vận hành, còn giá
   * nhập và Lãi/Lỗ thì yêu cầu 12/10 nói rõ chỉ mua hàng, kế toán, giám đốc.
   * Hai thứ đó tách nhau, sửa chỗ này không đụng chỗ kia.
   *
   * `noiDung: SUA` — thêm 19/10/2026. MKT_LUYEN bấm "Đăng bài" bị 403: miền
   * `noiDung` (bài viết & thắc mắc) để ở mức XEM theo lối "MKT chỉ xem mọi
   * miền". Nhưng soạn bài cho web CHÍNH LÀ việc của bộ phận này — họ là bộ
   * phận duy nhất vào trang Viết bài mới hằng ngày.
   *
   * Mức độ lệch của chỗ sót này: `noiDung.sua` vốn đã mở cho Admin, CSKH, Mua
   * hàng, Kế toán — và cho cả KHÁCH HÀNG (xem `MIEN_CUA_KHACH`, để họ gửi
   * thắc mắc). Tức là khách viết được mà MKT thì không. Đây là bỏ sót lúc
   * dựng bảng chứ không phải một quyết định.
   *
   * Mở cả miền chứ không riêng bài viết: `ArticlesController` và
   * `QnaController` cùng mang nhãn `noiDung`, hệ thống không chia nhỏ hơn
   * được. Hai bộ phận khác đã có cả miền này rồi nên MKT có cũng không mở ra
   * thứ gì mới. Riêng trang quản trị bài viết còn một lớp `assertStaff` nữa,
   * khách không lọt vào được.
   */
  [BO_PHAN.MKT]: {
    nhan: 'MKT',
    tienTo: ['MKT'],
    mien: { ...moiMien(XEM), rieng: SUA, dashboard: XEM, noiDung: SUA },
  },

  /**
   * KHO LÀM ĐƯỢC NHIỀU HƠN HẲN CÂU "Kho: Xem trang Mua hàng giúp".
   *
   * Đếm nhật ký 30 ngày của các tài khoản mang vai trò `Kho`:
   *
   *     397  EditOrder_NgayVeVN:CapNhatNgayVeVN   (ghi ngày hàng về VN)
   *     180  ManageCongNo:Insert_CongNo           (tạo dòng công nợ)
   *      39  EditOrder:MassComplete               (hoàn tất hàng loạt)
   *      21  ManageCongNo:CapNhatCongNo
   *       8  DatHangM:ThemDatHangSimple
   *
   * Hai việc nhiều nhất đều nằm ngoài chữ "xem": ghi ngày hàng về nằm ở miền
   * muaHang (orders.controller), tạo dòng công nợ nằm ở miền congNo. Đọc đúng
   * từng chữ thì 9 tài khoản KHO* ngồi chơi. Nên mở cả hai miền, và ghi rõ ở
   * đây là mở theo BẰNG CHỨNG SỬ DỤNG chứ không theo yêu cầu — bên khách cần
   * xác nhận lại.
   *
   * KhoSG để giống hệt Kho: vai trò này chưa có ai mang nên không có dữ liệu
   * riêng, mà kho Sài Gòn thì làm cùng loại việc.
   */
  [BO_PHAN.Kho]: {
    nhan: 'Kho',
    tienTo: ['KHO'],
    mien: { vanChuyen: SUA, muaHang: SUA, congNo: SUA, rieng: SUA },
    le: [QUYEN_LE.baoChuyenKhoan, QUYEN_LE.xemTyGia],
  },

  [BO_PHAN.KhoSG]: {
    nhan: 'Kho Sài Gòn',
    tienTo: ['KHOSG'],
    mien: { vanChuyen: SUA, muaHang: SUA, congNo: SUA, rieng: SUA },
    le: [QUYEN_LE.baoChuyenKhoan, QUYEN_LE.xemTyGia],
  },
};

/**
 * Trưởng phòng của những bộ phận này được TẠO TÀI KHOẢN NHÂN VIÊN — nhưng chỉ
 * nhân viên thường trong chính bộ phận của mình (không cấp, không bộ phận
 * khác, không Admin). Chặn ở `TaoTaiKhoanService.kiemTra`.
 *
 * Yêu cầu bên khách 04/11/2026: "mở quyền tạo tk nhân viên cho TP CSKH".
 * Lúc mở: CSKHHAIMINH, CSKHTHUPHUONG, TL_HANH.
 */
export const BO_PHAN_TP_TAO_NHAN_VIEN: readonly BoPhan[] = [BO_PHAN.CSKH];

/** Cấp nào mở được Dashboard. Admin mở sẵn qua BANG_QUYEN. */
export const CAP_XEM_DASHBOARD: readonly Cap[] = [CAP.TruongPhong, CAP.GiamDoc];

export const NHAN_CAP: Record<Cap, string> = {
  TruongPhong: 'Trưởng phòng',
  GiamDoc: 'Giám đốc',
};

/**
 * Quyền lẻ mà CẤP tự mở, không phụ thuộc bộ phận.
 *
 * Trước đây cấp chỉ mở được Dashboard, còn mọi quyền khác đều đi qua bộ phận.
 * Nhưng yêu cầu 12/10/2026 nêu "GD" ngang hàng với mua hàng và kế toán ở hai
 * chỗ (khối NCC, trang công nợ phải trả), mà Giám đốc là CẤP — một người có thể
 * là Giám đốc mà bộ phận lại là CSKH hay MKT. Cấp cho qua bộ phận thì phải gán
 * cho cả bộ phận, tức mở rộng hơn mức bên khách cho.
 *
 * Trưởng phòng KHÔNG có hai quyền này: yêu cầu chỉ nói "GD".
 */
export const LE_CUA_CAP: Partial<Record<Cap, readonly QuyenLe[]>> = {
  [CAP.GiamDoc]: [QUYEN_LE.giaNcc, QUYEN_LE.congNoNcc],
};

/**
 * Khách hàng (không vai trò nào) được chạm vào những miền này.
 *
 * Danh sách dựng từ chính các trang khách đang dùng, không phải đoán: khách tự
 * khai tracking (/sua-tracking), tự đặt đơn (/dat-hang), tự báo chuyển khoản
 * (/chuyen-khoan → tạo dòng công nợ chờ duyệt), xem công nợ của mình
 * (/bao-cao-cong-no), sửa địa chỉ nhận hàng, hỏi đáp, xem tỷ giá và số tài
 * khoản ngân hàng để chuyển tiền (miền danhMuc, chỉ xem).
 *
 * Khách KHÔNG có: taiKhoan, nhatKy, dashboard, danhMuc.sua, và quyền lẻ
 * duyetCongNo — tức là khách báo chuyển khoản được nhưng không tự duyệt.
 *
 * KHÔNG có `baoCao`: lớp DebtReportsController gắn nhãn `baoCao`, mà trong đó
 * có /total-revenue, /profit-loss-by-lot, /debt-by-user, /reconciliation —
 * doanh thu và lãi lỗ của cả công ty. Trang của khách chỉ gọi `GET
 * /debt-reports` và `GET /debt-reports/user/chuyen-khoan`, nên hai đường đó
 * được gắn lại thành `congNo`, còn cả miền `baoCao` là việc nội bộ.
 *
 * `congNo` chỉ XEM chứ không SUA: xem mục `baoChuyenKhoan` ở trên.
 */
export const MIEN_CUA_KHACH: Partial<Record<Mien, QuyenMien>> = {
  muaHang: SUA,
  vanChuyen: SUA,
  congNo: XEM,
  danhMuc: XEM,
  diaChi: SUA,
  noiDung: SUA,
  rieng: SUA,
};

/** Quyền lẻ của khách hàng. Xem ghi chú ở `MIEN_CUA_KHACH`. */
export const LE_CUA_KHACH: readonly QuyenLe[] = [QUYEN_LE.baoChuyenKhoan];

export type HanhDong = 'xem' | 'sua';

/** `muaHang.sua`, `taiKhoan.xem`… dạng chuỗi dùng cho @Quyen và cho phía web. */
export type MaQuyen = `${Mien}.${HanhDong}` | QuyenLe;

export const laBoPhan = (s: string): s is BoPhan =>
  Object.prototype.hasOwnProperty.call(BANG_QUYEN, s);

export const laCap = (s: string): s is Cap =>
  Object.prototype.hasOwnProperty.call(NHAN_CAP, s);

/** Tên vai trò hợp lệ để gán cho tài khoản = bộ phận hoặc cấp. */
export const MOI_VAI_TRO: readonly string[] = [
  ...Object.keys(BANG_QUYEN),
  ...Object.keys(NHAN_CAP),
];
