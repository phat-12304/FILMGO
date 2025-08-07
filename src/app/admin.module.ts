import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgApexchartsModule } from 'ng-apexcharts';
import { DashboardComponent } from './components/admin/Dashboard/Dashboard.component';

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    NgApexchartsModule,
    DashboardComponent
  ]
})
export class AdminModule { }
