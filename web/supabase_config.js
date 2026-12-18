// Điền Project URL và Publishable/Anon Key từ Supabase Dashboard -> Project Settings -> API
// Lưu ý: chỉ dùng key công khai (đã bảo vệ bởi RLS), TUYỆT ĐỐI KHÔNG điền service_role / secret key ở đây.
// Đổi enableGithubAuth thành true sau khi bạn đã bật GitHub OAuth Provider trên Supabase Dashboard.
window.SUPABASE_CONFIG = {
  url: "https://ooskgorrxymxtsnwbqfr.supabase.co",
  anonKey: "sb_publishable_OGL_UyqChL0aNlzFQRx2Ng_6PcOeKcL",
  enableGithubAuth: false,
};
