import { khoaTruyCap, khoaGiaHan } from './khoa-jwt';

describe('khoa-jwt — không chạy với khoá ai cũng biết (25/11/2026)', () => {
  const cu = { ...process.env };
  afterEach(() => { process.env = { ...cu }; });

  it.each([undefined, '', 'your_jwt_secret_key_here', 'your-refresh-secret-key', 'ngan-qua'])('từ chối JWT_SECRET = %p', (v) => {
    if (v === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = v;
    expect(() => khoaTruyCap()).toThrow(/JWT_SECRET/);
  });

  it('từ chối khi thiếu JWT_REFRESH_SECRET', () => {
    delete process.env.JWT_REFRESH_SECRET;
    expect(() => khoaGiaHan()).toThrow(/JWT_REFRESH_SECRET/);
  });

  it('nhận khoá ngẫu nhiên đủ dài, và thông báo lỗi không chứa khoá', () => {
    process.env.JWT_SECRET = 'a1b2'.repeat(16);
    expect(khoaTruyCap()).toBe('a1b2'.repeat(16));
    process.env.JWT_SECRET = 'your_jwt_secret_key_here';
    try { khoaTruyCap(); } catch (e: any) { expect(e.message).not.toContain('your_jwt_secret_key_here'); }
  });
});
