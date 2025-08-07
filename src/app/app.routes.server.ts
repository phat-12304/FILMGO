import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Route tĩnh
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'home', renderMode: RenderMode.Prerender },
  { path: 'profile', renderMode: RenderMode.Prerender },
  { path: 'search', renderMode: RenderMode.Prerender },
  { path: 'login', renderMode: RenderMode.Prerender },
  { path: 'register', renderMode: RenderMode.Prerender },
  { path: 'history', renderMode: RenderMode.Prerender },
  { path: 'bookingform', renderMode: RenderMode.Prerender },
  { path: 'forgotpw', renderMode: RenderMode.Prerender },
  { path: 'verityotp', renderMode: RenderMode.Prerender },
  { path: 'resetpass', renderMode: RenderMode.Prerender },
  { path: 'MovieList', renderMode: RenderMode.Prerender },
  { path: 'promotion', renderMode: RenderMode.Prerender },
  { path: 'chatbot', renderMode: RenderMode.Prerender },
  { path: 'showschedule', renderMode: RenderMode.Prerender },
  { path: 'about', renderMode: RenderMode.Prerender },
  { path: 'admin', renderMode: RenderMode.Prerender },
  { path: 'admin/dashboard', renderMode: RenderMode.Prerender },
  { path: 'admin/movies-list', renderMode: RenderMode.Prerender },
  { path: 'admin/movies-add', renderMode: RenderMode.Prerender },
  { path: 'admin/food-list', renderMode: RenderMode.Prerender },
  { path: 'admin/food-add', renderMode: RenderMode.Prerender },
  { path: 'admin/categoryfood-list', renderMode: RenderMode.Prerender },
  { path: 'admin/directors', renderMode: RenderMode.Prerender },
  { path: 'admin/actors', renderMode: RenderMode.Prerender },
  { path: 'admin/movietypes', renderMode: RenderMode.Prerender },
  { path: 'admin/rooms-list', renderMode: RenderMode.Prerender },
  { path: 'admin/showtimes-list', renderMode: RenderMode.Prerender },
  { path: 'admin/profile-admin', renderMode: RenderMode.Prerender },
  { path: 'admin/typesticket-list', renderMode: RenderMode.Prerender },
  { path: 'admin/orderadmin', renderMode: RenderMode.Prerender },
  { path: 'admin/customer', renderMode: RenderMode.Prerender },
  { path: 'admin/promotions-list', renderMode: RenderMode.Prerender },
  { path: 'admin/promotions-add', renderMode: RenderMode.Prerender },
  { path: 'admin/typestaff-list', renderMode: RenderMode.Prerender },
  { path: 'admin/staffs', renderMode: RenderMode.Prerender },
  { path: 'admin/settings', renderMode: RenderMode.Prerender },
  { path: 'admin/milestones', renderMode: RenderMode.Prerender },
  { path: 'staff', renderMode: RenderMode.Prerender },
  { path: 'staff/ticketcheck', renderMode: RenderMode.Prerender },
  { path: 'staff/profile', renderMode: RenderMode.Prerender },
  // Route động và fallback (bắt buộc phải khai báo)
  {
    path: 'booktickets/:id',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => []
  },
  {
    path: 'ComingSoonDetails/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => []
  },
  {
    path: 'admin/movies-edit/:id',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => []
  },
  {
    path: 'admin/food-edit/:id',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => []
  },
  {
    path: 'admin/rooms-edit/:id',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => []
  },
  {
    path: 'admin/promotions-edit/:id',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => []
  },
  { path: '**', renderMode: RenderMode.Prerender }
];
