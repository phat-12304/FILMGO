// app.routes.ts - Version đơn giản để debug
import { Routes } from '@angular/router';
import { AdminLayoutComponent } from './admin-layout.component';

import { UserLayoutComponent } from './user-layout.component';
import { HomeComponent } from './components/home/home.component';
import { ProfileUserComponent } from './components/ProfileUser/ProfileUser.component';
import { SearchComponent } from './components/search/search.component';
import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
import { MoviesListComponent } from './components/admin/Movies/Movies-list/Movies-list.component';
import { MoviesAddComponent } from './components/admin/Movies/Movies-add/Movies-add.component';
import { BookticketsComponent } from './components/booktickets/booktickets.component';
import { MoviesEditComponent } from './components/admin/Movies/Movies-edit/Movies-edit.component';
import { HistoryUserComponent } from './components/HistoryUser/HistoryUser.component';
import { BookingFormComponent } from './components/bookingform/bookingform.component';
import { ForgotpwComponent } from './components/forgotpw/forgotpw.component';
import { VerityotpComponent } from './components/verityotp/verityotp.component';
import { ResetpassComponent } from './components/resetpass/resetpass.component';
import { DashboardComponent } from './components/admin/Dashboard/Dashboard.component';
import { FoodListComponent } from './components/admin/Food/Food-list/Food-list.component';
import { FoodAddComponent } from './components/admin/Food/Food-add/Food-add.component';
import { FoodEditComponent } from './components/admin/Food/Food-edit/Food-edit.component';
import { CategoryFoodListComponent } from './components/admin/CategoryFood-list/CategoryFood-list.component';
import { DirectorsComponent } from './components/admin/Directors/Directors.component';
import { ActorsComponent } from './components/admin/Actors/Actors.component';
import { MovieTypesComponent } from './components/admin/MovieTypes/MovieTypes.component';
import { RoomsListComponent } from './components/admin/Rooms/Rooms-list/Rooms-list.component';
import { RoomsEditComponent } from './components/admin/Rooms/Rooms-edit/Rooms-edit.component';
import { ShowtimesListComponent } from './components/admin/Showtimes-list/Showtimes-list.component';
import { RoleGuard, UnsavedChangesGuard } from './app.guard';
import { ProfileAdminComponent } from './components/admin/ProfileAdmin/ProfileAdmin.component';
import { TypesTicketComponent } from './components/admin/TypesTicket/TypesTicket.component';
import { OrderAdminComponent } from './components/admin/orderadmin/orderadmin.component';
import { CustomerComponent } from './components/admin/customer/customer.component';
import { PromotionsListComponent } from './components/admin/Promotions/Promotions-list/Promotions-list.component';
import { PromotionsAddComponent } from './components/admin/Promotions/Promotions-add/Promotions-add.component';
import { PromotionsEditComponent } from './components/admin/Promotions/Promotions-edit/Promotions-edit.component';
import { MovieListComponent } from './components/MovieList/MovieList.component';
import { ComingSoonDetailsComponent } from './components/ComingSoonDetails/ComingSoonDetails.component';
import { ChatbotComponent } from './components/chatbot/chatbot.component';
import { PromotionComponent } from './components/promotion/promotion.component';
import { StaffTicketCheckComponent } from './components/staff/staff-ticketcheck/staff-ticketcheck.component';
import { TypesStaffListComponent } from './components/admin/TypesStaff-list/TypesStaff-list.component';
import { ShowscheduleComponent } from './components/showschedule/showschedule.component';
import { StaffsComponent } from './components/admin/Staffs/Staffs.component';
import { ProfileStaffComponent } from './components/staff/ProfileStaff/ProfileStaff.component';
import { SettingsComponent } from './components/admin/settings/settings.component';
import { AboutComponent } from './components/About/About.component';
import { MilestonesComponent } from './components/admin/Milestones/Milestones.component';
import { GiftsComponent } from './components/admin/Gifts/Gifts.component';
import { GiftsUserComponent } from './components/GiftsUser/GiftsUser.component';



export const routes: Routes = [
  // User routes
  {
    path: '',
    component: UserLayoutComponent,
    children: [
      { path: '', redirectTo: '/home', pathMatch: 'full' },
      { path: 'home', component: HomeComponent },
      { path: 'profile', component: ProfileUserComponent, canActivate: [RoleGuard], data: { roles: ['user'] } },
      { path: 'search', component: SearchComponent },
      { path: 'login', component: LoginComponent },
      { path: 'register', component: RegisterComponent },
      { path: 'booktickets/:slug', component: BookticketsComponent, canActivate: [RoleGuard], data: { roles: ['user'] } },
      { path: 'history', component: HistoryUserComponent, canActivate: [RoleGuard], data: { roles: ['user'] } },
      { path: 'bookingform', component: BookingFormComponent, canActivate: [RoleGuard], canDeactivate: [UnsavedChangesGuard], data: { roles: ['user'] } },
      { path: 'forgotpw', component: ForgotpwComponent },
      { path: 'verityotp', component: VerityotpComponent },
      { path: 'resetpass', component: ResetpassComponent },
      { path: 'MovieList', component: MovieListComponent },
      { path: 'promotion', component: PromotionComponent },
      { path: 'ComingSoonDetails/:slug', component: ComingSoonDetailsComponent },
      { path: 'chatbot', component: ChatbotComponent },
      { path: 'showschedule', component: ShowscheduleComponent },
      { path: 'about', component: AboutComponent },
      { path: 'giftsUser', component: GiftsUserComponent }

    ]
  },

  // Admin routes
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [RoleGuard],
    data: { roles: ['admin'] },
    children: [
      { path: '', redirectTo: '/admin/dashboard', pathMatch: 'full', data: { roles: ['admin'] } },
      { path: 'dashboard', component: DashboardComponent, data: { roles: ['admin'] } },
      { path: 'movies-list', component: MoviesListComponent, data: { roles: ['admin'] } },
      { path: 'movies-add', component: MoviesAddComponent, data: { roles: ['admin'] } },
      { path: 'movies-edit/:id', component: MoviesEditComponent, data: { roles: ['admin'] } },
      { path: 'food-list', component: FoodListComponent, data: { roles: ['admin'] } },
      { path: 'food-add', component: FoodAddComponent, data: { roles: ['admin'] } },
      { path: 'food-edit/:id', component: FoodEditComponent, data: { roles: ['admin'] } },
      { path: 'categoryfood-list', component: CategoryFoodListComponent, data: { roles: ['admin'] } },
      { path: 'directors', component: DirectorsComponent, data: { roles: ['admin'] } },
      { path: 'actors', component: ActorsComponent, data: { roles: ['admin'] } },
      { path: 'movietypes', component: MovieTypesComponent, data: { roles: ['admin'] } },
      { path: 'rooms-list', component: RoomsListComponent, data: { roles: ['admin'] } },
      { path: 'rooms-edit/:id', component: RoomsEditComponent, data: { roles: ['admin'] } },
      { path: 'showtimes-list', component: ShowtimesListComponent, data: { roles: ['admin'] } },
      { path: 'profile-admin', component: ProfileAdminComponent, data: { roles: ['admin'] } },
      { path: 'typesticket-list', component: TypesTicketComponent, data: { roles: ['admin'] } },
      { path: 'orderadmin', component: OrderAdminComponent, data: { roles: ['admin'] } },
      { path: 'customer', component: CustomerComponent, data: { roles: ['admin'] } },
      { path: 'promotions-list', component: PromotionsListComponent, data: { roles: ['admin'] } },
      { path: 'promotions-add', component: PromotionsAddComponent, data: { roles: ['admin'] } },
      { path: 'promotions-edit/:id', component: PromotionsEditComponent, data: { roles: ['admin'] } },
      { path: 'typestaff-list', component: TypesStaffListComponent, data: { roles: ['admin'] } },
      { path: 'staffs', component: StaffsComponent, data: { roles: ['admin'] } },
      { path: 'settings', component: SettingsComponent, data: { roles: ['admin'] } },
      { path: 'milestones', component: MilestonesComponent, data: { roles: ['admin'] } },
      { path: 'gifts', component: GiftsComponent, data: { roles: ['admin'] } }
    ]
  },

  // Staff routes - Sử dụng AdminLayoutComponent với sidebar khác
  {
    path: 'staff',
    component: AdminLayoutComponent,
    canActivate: [RoleGuard],
    data: { roles: ['staff'] },
    children: [
      { path: '', redirectTo: '/staff/ticketcheck', pathMatch: 'full' },
      { path: 'ticketcheck', component: StaffTicketCheckComponent, data: { roles: ['staff'] } },
      { path: 'profile', component: ProfileAdminComponent, data: { roles: ['staff'] } }
    ]
  },

  // Fallback
  { path: '**', redirectTo: '/home' }
];


