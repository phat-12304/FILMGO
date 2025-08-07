/**
 * https://api.ntkmarket.shop
 * http://127.0.0.1:8000
 */
export const environment = {
  production: true,
  apiUrl: 'https://api.ntkmarket.shop', // Thay đổi URL này thành URL API production thực tế của bạn
  echo: {
    broadcaster: 'pusher',
    key: 'whurq5vuh8embqvauf0w',
    wsHost: 'your-production-reverb-host.com', // Ví dụ: domain của Reverb server
    wsPort: 443, // Hoặc port khác nếu bạn cấu hình
    forceTLS: true,
    encrypted: true,
    disableStats: true,
    cluster: '',
    // authEndpoint: 'https://your-production-api.com/api/broadcasting/auth',
    // auth: { /* ... */ }
  }
};
