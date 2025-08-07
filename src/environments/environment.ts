/**
 * https://api.ntkmarket.shop
 * http://127.0.0.1:8000
 */
export const environment = {
  production: false,
  apiUrl: 'http://127.0.0.1:8000',
  // Cấu hình Laravel Echo cho Reverb
  echo: {
    broadcaster: 'pusher', // Vẫn là 'pusher' vì Reverb tương thích với Pusher protocol
    key: 'whurq5vuh8embqvauf0w', // <--- THAY THẾ BẰNG APP_KEY TỪ .env CỦA LARAVEL (thường là "base64:...")
    wsHost: '127.0.0.1', // <--- THAY THẾ BẰNG HOST CỦA REVERB SERVER CỦA BẠN
    // Ví dụ: '127.0.0.1' nếu Reverb chạy trên local
    // Hoặc IP/domain của server Reverb
    wsPort: 8080, // <--- THAY THẾ BẰNG PORT CỦA REVERB SERVER CỦA BẠN (mặc định 8080)
    forceTLS: false, // <--- ĐẶT TRUE NẾU REVERB SERVER ĐANG DÙNG HTTPS/WSS (cho Production)
    // false nếu dùng HTTP/WS (cho Development)
    encrypted: false, // <--- ĐẶT TRUE NẾU DÙNG MÃ HÓA SSL/TLS TRÊN REVERB SERVER (cho Production)
    // false nếu không
    disableStats: true, // Tùy chọn: Tắt thống kê kết nối
    cluster: '', // Reverb không cần cluster, có thể để trống hoặc bỏ qua
    // authEndpoint: 'http://127.0.0.1:8000/api/broadcasting/auth', // <--- QUAN TRỌNG CHO KÊNH RIÊNG TƯ/HIỆN DIỆN
    // Đảm bảo trỏ đến endpoint xác thực của Laravel
    // auth: { // Cấu hình header xác thực nếu bạn dùng token JWT để xác thực kênh riêng tư
    //   headers: {
    //     Authorization: `Bearer ${localStorage.getItem('access_token')}`, // Giả sử bạn lưu token trong localStorage
    //   },
    // },
  },
};
