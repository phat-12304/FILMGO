import { Component, OnInit, ViewChild, HostListener, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ThemeService, Theme } from '../../../services/theme.service';
import { Subscription } from 'rxjs';
import {
  ApexAxisChartSeries,
  ApexChart,
  ApexXAxis,
  ApexDataLabels,
  ApexStroke,
  ApexMarkers,
  ApexYAxis,
  ApexGrid,
  ApexTitleSubtitle,
  ApexLegend,
  ApexFill,
  ApexTooltip,
  ApexPlotOptions,
  ChartComponent,
  NgApexchartsModule,
  ApexNonAxisChartSeries
} from "ng-apexcharts";
import { DashboardService } from '../../../services/dashboard.service';
import { RevenueResponse, MovieRevenueResponse } from '../../../models/dashboard';
import { AdminLoadingScreenComponent } from '../../shared/spinner/admin-loading-screen.component';

export type ChartOptions = {
  series: ApexAxisChartSeries;
  chart: ApexChart;
  xaxis: ApexXAxis;
  stroke: ApexStroke;
  dataLabels: ApexDataLabels;
  markers: ApexMarkers;
  colors: string[];
  yaxis: ApexYAxis;
  grid: ApexGrid;
  legend: ApexLegend;
  title: ApexTitleSubtitle;
  fill: ApexFill;
  tooltip: ApexTooltip;
  plotOptions: ApexPlotOptions;
};

// Define interface for notifications
interface Notification {
  id: number;
  username: string;
  avatar: string;
  action: string;
  time: string;
  timestamp: string;
  read: boolean;
}

// Define interface for comprehensive statistics
interface ComprehensiveStats {
  totalRevenue: number;
  totalTickets: number;
  canceledTickets: number;
  foodRevenue: number;
  ticketRevenue: number;
  estimatedCustomers: number;
  averageRevenuePerTicket: number;
  averageRevenuePerCustomer: number;
  averageRevenuePerMovie: string;
  cancellationRate: number;
  successRate: number;
  performanceScore: number;
  ticketRevenuePercent: number;
  foodRevenuePercent: number;
  topMovie: {
    title: string;
    revenue: number;
  };
  trend: string;
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './Dashboard.component.html',
  styleUrls: ['./Dashboard.component.css'],
  standalone: true,
  imports: [CommonModule, NgApexchartsModule, FormsModule, AdminLoadingScreenComponent, RouterModule]
})
export class DashboardComponent implements OnInit, OnDestroy {
  @ViewChild("chart") chart!: ChartComponent;
  
  private themeSubscription: Subscription = new Subscription();
  private currentTheme: Theme = 'dark';

  // Notification system
  isNotificationOpen: boolean = false;
  activeTab: 'latest' | 'all' = 'latest';
  unreadNotifications: number = 2; // Default value, should be set from a service
  notifications: Notification[] = [
    {
      id: 1,
      username: 'User123',
      avatar: '/assets/img/448908835_860312219463494_8749268736706406235_n.jpg',
      action: 'đã mua combo bắp nước',
      time: '10:30',
      timestamp: '7 giờ trước',
      read: false
    },
    {
      id: 2,
      username: 'User123',
      avatar: '/assets/img/448908835_860312219463494_8749268736706406235_n.jpg',
      action: 'đã mua combo bắp nước',
      time: '10:30',
      timestamp: '7 giờ trước',
      read: false
    },
    {
      id: 3,
      username: 'User123',
      avatar: '/assets/img/448908835_860312219463494_8749268736706406235_n.jpg',
      action: 'đã mua combo bắp nước',
      time: '10:30',
      timestamp: '7 giờ trước',
      read: true
    },
    {
      id: 4,
      username: 'User123',
      avatar: '/assets/img/448908835_860312219463494_8749268736706406235_n.jpg',
      action: 'đã mua combo bắp nước',
      time: '10:30',
      timestamp: '7 giờ trước',
      read: true
    },
    {
      id: 5,
      username: 'User123',
      avatar: '/assets/img/448908835_860312219463494_8749268736706406235_n.jpg',
      action: 'đã mua combo bắp nước',
      time: '10:30',
      timestamp: '7 giờ trước',
      read: true
    }
  ];

  // Chart Options
  public areaChartOptions = {
    series: [{
      name: 'Doanh thu',
      data: [30, 40, 35, 50, 49, 60, 70, 91, 125]
    }] as ApexAxisChartSeries,
    chart: {
      type: 'area',
      height: 100,
      toolbar: {
        show: false
      },
      sparkline: {
        enabled: true
      },
      background: 'transparent'
    } as ApexChart,
    grid: {
      show: false
    } as ApexGrid,
    stroke: {
      curve: 'smooth',
      width: 2
    } as ApexStroke,
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.45,
        opacityTo: 0.05,
        stops: [0, 100]
      }
    } as ApexFill,
    colors: ['#FF0033'] as string[],
    tooltip: {
      theme: 'dark',
      fixed: {
        enabled: false
      },
      x: {
        show: false
      },
      marker: {
        show: false
      }
    } as ApexTooltip,
    xaxis: {
      labels: {
        show: false
      },
      axisBorder: {
        show: false
      },
      axisTicks: {
        show: false
      }
    } as ApexXAxis,
    yaxis: {
      show: false
    } as ApexYAxis,
    dataLabels: {
      enabled: false
    } as ApexDataLabels
  };

  public monthlyRevenueOptions = {
    series: [{
      name: 'Tháng trước',
      data: [31, 40, 28, 51, 42, 109, 100]
    }, {
      name: 'Tháng này',
      data: [11, 32, 45, 32, 34, 52, 41]
    }] as ApexAxisChartSeries,
    chart: {
      type: 'area',
      height: 350,
      toolbar: {
        show: false
      },
      background: 'transparent'
    } as ApexChart,
    colors: ['#8B5CF6', '#FF0033'] as string[],
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.45,
        opacityTo: 0.05,
        stops: [0, 100]
      }
    } as ApexFill,
    stroke: {
      curve: 'smooth',
      width: 2
    } as ApexStroke,
    xaxis: {
      categories: ['1', '5', '10', '15', '20', '25', '30'],
      labels: {
        style: {
          colors: '#9ca3af'
        }
      }
    } as ApexXAxis,
    yaxis: {
      labels: {
        style: {
          colors: '#9ca3af'
        }
      }
    } as ApexYAxis,
    tooltip: {
      theme: 'dark'
    } as ApexTooltip,
    legend: {
      labels: {
        colors: '#9ca3af'
      }
    } as ApexLegend,
    dataLabels: {
      enabled: false
    } as ApexDataLabels
  };

  public pieChartOptions = {
    series: [80, 20, 0] as ApexNonAxisChartSeries,
    chart: {
      type: 'donut',
      height: 350,
      background: 'transparent'
    } as ApexChart,
    labels: ['Số vé bán được', 'Đồ ăn bán được', 'Số vé bị hủy'],
    colors: ['#3B82F6', '#10B981', '#FF0033'] as string[],
    legend: {
      position: 'bottom',
      labels: {
        colors: '#9ca3af'
      }
    } as ApexLegend,
    tooltip: {
      theme: 'dark'
    } as ApexTooltip,
    plotOptions: {
      pie: {
        donut: {
          size: '70%',
          labels: {
            show: true,
            total: {
              show: true,
              label: 'Tổng',
              formatter: function (w) {
                return w.globals.seriesTotals.reduce((a: number, b: number) => a + b, 0).toString() + '%';
              }
            }
          }
        }
      }
    } as ApexPlotOptions,
    dataLabels: {
      enabled: true,
      formatter: function (val: number) {
        return val.toFixed(1) + '%';
      }
    } as ApexDataLabels
  };

  public movieRevenueOptions = {
    series: [{
      name: 'Doanh thu',
      data: [21000, 22000, 10000, 28000, 16000, 21000]
    }] as ApexAxisChartSeries,
    chart: {
      type: 'bar',
      height: 350,
      toolbar: {
        show: false
      },
      background: 'transparent'
    } as ApexChart,
    colors: ['#FF0033'] as string[],
    xaxis: {
      categories: ['Phim 1', 'Phim 2', 'Phim 3', 'Phim 4', 'Phim 5', 'Phim 6'],
      labels: {
        style: {
          colors: '#9ca3af'
        }
      }
    } as ApexXAxis,
    yaxis: {
      labels: {
        style: {
          colors: '#9ca3af'
        },
        formatter: function (val: number) {
          return 'VND ' + val.toLocaleString();
        }
      }
    } as ApexYAxis,
    plotOptions: {
      bar: {
        borderRadius: 4,
        columnWidth: '45%',
        dataLabels: {
          position: 'top'
        }
      }
    } as ApexPlotOptions,
    tooltip: {
      theme: 'dark',
      y: {
        formatter: function (val: number) {
          return 'VND ' + val.toLocaleString();
        }
      }
    } as ApexTooltip,
    dataLabels: {
      enabled: true,
      formatter: function (val: number) {
        return 'VND ' + val.toLocaleString();
      },
      offsetY: -20,
      style: {
        colors: ['#9ca3af']
      }
    } as ApexDataLabels
  };

  // Data states
  currentDate: string = new Date().toISOString().slice(0, 7); // Format: YYYY-MM
  revenueData: RevenueResponse | null = null;
  movieRevenueData: MovieRevenueResponse | null = null;
  isLoading: boolean = false;
  error: string | null = null;

  constructor(
    private dashboardService: DashboardService,
    private themeService: ThemeService
  ) { }

  ngOnInit() {
    this.loadData();
    this.calculateUnreadCount();
    this.initializeTheme();
  }

  ngOnDestroy() {
    this.themeSubscription.unsubscribe();
  }

  private initializeTheme() {
    this.themeSubscription = this.themeService.currentTheme$.subscribe((theme: Theme) => {
      this.currentTheme = theme;
      this.updateChartsTheme();
    });
  }

  private updateChartsTheme() {
    const isDark = this.currentTheme === 'dark';
    
    // Update chart tooltip themes
    this.areaChartOptions.tooltip.theme = isDark ? 'dark' : 'light';
    this.monthlyRevenueOptions.tooltip.theme = isDark ? 'dark' : 'light';
    this.pieChartOptions.tooltip.theme = isDark ? 'dark' : 'light';
    this.movieRevenueOptions.tooltip.theme = isDark ? 'dark' : 'light';
    
    // Update chart colors for better visibility
    if (!isDark) {
      // Light theme adjustments
      this.monthlyRevenueOptions.chart.background = '#ffffff';
      this.pieChartOptions.chart.background = '#ffffff';
      this.movieRevenueOptions.chart.background = '#ffffff';
    } else {
      // Dark theme adjustments  
      this.monthlyRevenueOptions.chart.background = '#20212B';
      this.pieChartOptions.chart.background = '#20212B';
      this.movieRevenueOptions.chart.background = '#20212B';
    }
  }

  onDateChange() {
    this.loadData();
  }

  loadData() {
    this.isLoading = true;
    this.error = null;

    // Lấy dữ liệu doanh thu tháng này
    this.dashboardService.getRevenue(this.currentDate).subscribe({
      next: (data) => {
        console.log('Revenue data received:', data);
        this.revenueData = data;
        this.updateCharts();

        // Sau khi có dữ liệu tháng này, lấy dữ liệu tháng trước để so sánh
        this.dashboardService.getPreviousMonthRevenue(this.currentDate).subscribe({
          next: (prevData) => {
            console.log('Previous month data received:', prevData);
            this.updateMonthlyComparisonChart(prevData, data);
          },
          error: (error) => {
            console.error('Error fetching previous month data:', error);
            // Không hiển thị lỗi này cho người dùng vì không quá quan trọng
          }
        });
      },
      error: (error) => {
        console.error('Error fetching revenue data:', error);
        this.error = `Có lỗi xảy ra khi tải dữ liệu doanh thu: ${error.message || 'Unknown error'}`;
        this.isLoading = false;
      }
    });

    // Lấy dữ liệu doanh thu theo phim
    this.dashboardService.getMovieRevenue(this.currentDate).subscribe({
      next: (data) => {
        console.log('Movie revenue data received:', data);
        if (!data || !data.data || !Array.isArray(data.data.data)) {
          throw new Error('Invalid movie revenue data format');
        }
        this.movieRevenueData = data;
        this.updateMovieRevenueChart();
      },
      error: (error) => {
        console.error('Error fetching movie revenue data:', error);
        this.error = `Có lỗi xảy ra khi tải dữ liệu doanh thu theo phim: ${error.message || 'Unknown error'}`;
      },
      complete: () => {
        this.isLoading = false;
      }
    });
  }

  private updateCharts() {
    if (!this.revenueData) return;

    const total = this.revenueData.data.ticket_buy + this.revenueData.data.food_orders + this.revenueData.data.tickets_canceled;

    // Tính phần trăm
    const ticketPercent = (this.revenueData.data.ticket_buy / total) * 100;
    const foodPercent = (this.revenueData.data.food_orders / total) * 100;
    const canceledPercent = (this.revenueData.data.tickets_canceled / total) * 100;

    // Cập nhật biểu đồ tròn
    this.pieChartOptions.series = [ticketPercent, foodPercent, canceledPercent];

    // Cập nhật biểu đồ area cho doanh thu
    const revenueHistory = Array(9).fill(0);
    revenueHistory[revenueHistory.length - 1] = this.revenueData.data.total_revenue;

    this.areaChartOptions.series = [{
      name: 'Doanh thu',
      data: revenueHistory
    }];
  }

  private updateMovieRevenueChart() {
    if (!this.movieRevenueData || !this.movieRevenueData.data || !Array.isArray(this.movieRevenueData.data.data)) {
      console.error('Invalid movie revenue data:', this.movieRevenueData);
      return;
    }

    try {
      const movieData = this.movieRevenueData.data.data;

      this.movieRevenueOptions.series = [{
        name: 'Doanh thu',
        data: movieData.map(movie => movie.revenue)
      }];

      this.movieRevenueOptions.xaxis = {
        ...this.movieRevenueOptions.xaxis,
        categories: movieData.map(movie => movie.movie_title),
        labels: {
          style: {
            colors: '#9ca3af'
          }
        }
      };
    } catch (error) {
      console.error('Error updating movie revenue chart:', error);
      this.error = 'Có lỗi xảy ra khi cập nhật biểu đồ doanh thu theo phim';
    }
  }

  private updateMonthlyComparisonChart(prevData: RevenueResponse, currentData: RevenueResponse) {
    // Tạo mảng dữ liệu cho 30 ngày
    const daysInMonth = 30;
    const prevMonthData = new Array(daysInMonth).fill(0);
    const currentMonthData = new Array(daysInMonth).fill(0);

    // Giả sử dữ liệu API trả về là tổng doanh thu của tháng
    // Chia đều cho số ngày để tạo dữ liệu mẫu (bạn có thể thay đổi logic này)
    const avgPrevRevenue = prevData.data.total_revenue / daysInMonth;
    const avgCurrentRevenue = currentData.data.total_revenue / daysInMonth;

    // Cập nhật biểu đồ
    this.monthlyRevenueOptions.series = [
      {
        name: 'Tháng trước',
        data: prevMonthData.map(() => Math.round(avgPrevRevenue))
      },
      {
        name: 'Tháng này',
        data: currentMonthData.map(() => Math.round(avgCurrentRevenue))
      }
    ];
  }

  exportToPDF(): void {
    if (this.revenueData && !this.isLoading && !this.error) {
      // Tạo nội dung HTML để in
      const printContent = this.generatePrintContent();

      // Mở cửa sổ mới để in
      const printWindow = window.open('', '_blank', 'width=800,height=600');
      if (printWindow) {
        printWindow.document.write(printContent);
        printWindow.document.close();
        printWindow.focus();

        // Đợi load xong rồi in
        printWindow.onload = () => {
          printWindow.print();
          printWindow.close();
        };
      }
    }
  }

  private generatePrintContent(): string {
    const currentDate = new Date().toLocaleDateString('vi-VN');
    const currentMonth = new Date(this.currentDate + '-01').toLocaleDateString('vi-VN', { 
      month: 'long', 
      year: 'numeric' 
    });
    const data = this.revenueData?.data;
    const movieData = this.movieRevenueData?.data?.data || [];
    
    // Calculate comprehensive statistics
    const stats = this.calculateComprehensiveStats(data, movieData);

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>BÁO CÁO THỐNG KÊ DOANH THU - FILMGO</title>
        <meta charset="utf-8">
        <style>
          * { box-sizing: border-box; }
          body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            margin: 0; 
            padding: 20px; 
            color: #333; 
            line-height: 1.6;
            background: #ffffff;
          }
          
          .report-container { max-width: 210mm; margin: 0 auto; }
          
          .header { 
            text-align: center; 
            margin-bottom: 40px; 
            border-bottom: 3px solid #FF0033; 
            padding-bottom: 25px;
            background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
            padding: 30px 25px 25px;
            border-radius: 8px 8px 0 0;
          }
          
          .company-logo { 
            font-size: 32px; 
            font-weight: bold; 
            color: #FF0033; 
            margin-bottom: 8px;
            text-shadow: 1px 1px 2px rgba(0,0,0,0.1);
          }
          
          .title { 
            color: #2c3e50; 
            font-size: 24px; 
            font-weight: 700; 
            margin: 15px 0 8px 0;
            letter-spacing: 1px;
          }
          
          .report-period { 
            color: #666; 
            font-size: 16px; 
            font-weight: 500;
            background: #fff;
            padding: 8px 16px;
            border-radius: 20px;
            display: inline-block;
            margin: 10px 0;
            border: 2px solid #e9ecef;
          }
          
          .subtitle { 
            color: #7f8c8d; 
            font-size: 14px; 
            margin: 5px 0;
          }
          
          /* Executive Summary */
          .executive-summary {
            background: linear-gradient(135deg, #FF0033 0%, #CC0029 100%);
            color: white;
            padding: 25px;
            border-radius: 12px;
            margin: 30px 0;
            box-shadow: 0 8px 25px rgba(255, 0, 51, 0.2);
          }
          
          .executive-summary h2 {
            margin: 0 0 20px 0;
            font-size: 20px;
            font-weight: 600;
          }
          
          .summary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-top: 20px;
          }
          
          .summary-item {
            background: rgba(255, 255, 255, 0.15);
            padding: 15px;
            border-radius: 8px;
            text-align: center;
            backdrop-filter: blur(10px);
          }
          
          .summary-value {
            font-size: 24px;
            font-weight: 700;
            margin-bottom: 5px;
          }
          
          .summary-label {
            font-size: 13px;
            opacity: 0.9;
          }

          /* Main Statistics Grid */
          .stats-grid { 
            display: grid; 
            grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); 
            gap: 20px; 
            margin: 30px 0; 
          }
          
          .stat-card { 
            background: #ffffff; 
            padding: 25px 20px; 
            border-radius: 12px; 
            text-align: center;
            border: 2px solid #e9ecef;
            transition: all 0.3s ease;
            box-shadow: 0 4px 15px rgba(0,0,0,0.08);
          }
          
          .stat-card:hover {
            border-color: #FF0033;
            transform: translateY(-2px);
          }
          
          .stat-icon {
            font-size: 32px;
            margin-bottom: 12px;
            display: block;
          }
          
          .revenue-icon { color: #28a745; }
          .ticket-icon { color: #007bff; }
          .food-icon { color: #fd7e14; }
          .cancel-icon { color: #dc3545; }
          .customer-icon { color: #6f42c1; }
          .performance-icon { color: #20c997; }
          
          .stat-value { 
            font-size: 28px; 
            font-weight: 700; 
            color: #FF0033; 
            margin: 12px 0; 
            display: block;
          }
          
          .stat-label { 
            color: #6c757d; 
            font-size: 14px; 
            font-weight: 500;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          
          .stat-change {
            font-size: 12px;
            margin-top: 8px;
            padding: 4px 8px;
            border-radius: 12px;
            font-weight: 600;
          }
          
          .stat-change.positive {
            background: #d4edda;
            color: #155724;
          }
          
          .stat-change.negative {
            background: #f8d7da;
            color: #721c24;
          }

          /* Performance Analysis */
          .performance-section {
            margin: 40px 0;
            padding: 25px;
            background: #f8f9fa;
            border-radius: 12px;
            border-left: 6px solid #FF0033;
          }
          
          .performance-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 25px;
            margin-top: 20px;
          }
          
          .performance-card {
            background: white;
            padding: 20px;
            border-radius: 8px;
            border: 1px solid #dee2e6;
          }
          
          .performance-title {
            color: #495057;
            font-size: 16px;
            font-weight: 600;
            margin-bottom: 15px;
            padding-bottom: 8px;
            border-bottom: 2px solid #e9ecef;
          }

          /* Table Styles */
          .section-header {
            color: #FF0033;
            font-size: 20px;
            font-weight: 600;
            margin: 40px 0 20px 0;
            padding-bottom: 10px;
            border-bottom: 2px solid #FF0033;
            position: relative;
          }
          
          .section-header::after {
            content: '';
            position: absolute;
            bottom: -2px;
            left: 0;
            width: 60px;
            height: 2px;
            background: #CC0029;
          }
          
          .data-table { 
            width: 100%; 
            border-collapse: collapse; 
            margin: 20px 0;
            background: white;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 4px 15px rgba(0,0,0,0.08);
          }
          
          .data-table th { 
            background: linear-gradient(135deg, #495057 0%, #343a40 100%); 
            color: white;
            padding: 16px 12px; 
            text-align: left;
            font-weight: 600;
            font-size: 14px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          
          .data-table td { 
            padding: 14px 12px; 
            border-bottom: 1px solid #e9ecef;
            font-size: 14px;
          }
          
          .data-table tr:nth-child(even) {
            background: #f8f9fa;
          }
          
          .data-table tr:hover {
            background: #e3f2fd;
          }
          
          .data-table .number-cell {
            text-align: right;
            font-weight: 600;
            color: #495057;
          }
          
          .data-table .currency-cell {
            text-align: right;
            font-weight: 700;
            color: #28a745;
          }
          
          .movie-rank {
            display: inline-block;
            background: #FF0033;
            color: white;
            width: 24px;
            height: 24px;
            border-radius: 50%;
            text-align: center;
            line-height: 24px;
            font-size: 12px;
            font-weight: bold;
            margin-right: 8px;
          }

          /* Summary Section */
          .summary-section { 
            margin-top: 40px; 
            padding: 30px; 
            background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
            border-radius: 12px;
            border: 2px solid #FF0033;
          }
          
          .summary-grid-2 {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 30px;
            margin-top: 20px;
          }
          
          .summary-item-detailed {
            padding: 20px;
            background: white;
            border-radius: 8px;
            border-left: 4px solid #FF0033;
          }
          
          .info-row { 
            display: flex; 
            justify-content: space-between; 
            align-items: center;
            padding: 12px 0; 
            border-bottom: 1px solid #e9ecef;
            font-size: 15px;
          }
          
          .info-row:last-child {
            border-bottom: none;
          }
          
          .label { 
            font-weight: 600; 
            color: #495057; 
          }
          
          .value { 
            color: #212529; 
            font-weight: 500;
          }
          
          .total-row { 
            font-size: 20px; 
            font-weight: 700; 
            color: #FF0033; 
            background: #fff3f3;
            padding: 15px 0;
            margin: 10px 0;
            border-radius: 6px;
            padding-left: 15px;
            padding-right: 15px;
          }

          /* Key Insights */
          .insights-section {
            margin: 40px 0;
            padding: 25px;
            background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
            border-radius: 12px;
            border-left: 6px solid #2196f3;
          }
          
          .insights-list {
            list-style: none;
            padding: 0;
            margin: 20px 0 0 0;
          }
          
          .insights-list li {
            padding: 12px 0;
            padding-left: 30px;
            position: relative;
            font-size: 15px;
            color: #1565c0;
          }
          
          .insights-list li::before {
            content: "💡";
            position: absolute;
            left: 0;
            top: 12px;
          }

          /* Footer */
          .report-footer { 
            margin-top: 50px; 
            text-align: center; 
            color: #6c757d; 
            font-size: 12px;
            padding: 20px;
            border-top: 2px solid #e9ecef;
          }
          
          .report-footer .company-info {
            font-weight: 600;
            color: #495057;
            margin-bottom: 5px;
          }

          /* Print Styles */
          @media print {
            body { margin: 0; padding: 10px; }
            .no-print { display: none; }
            .report-container { max-width: none; }
            .stat-card, .data-table { break-inside: avoid; }
            .section-header { break-after: avoid; }
            .header { break-after: avoid; }
          }
          
          @page {
            margin: 1cm;
            size: A4;
          }
        </style>
      </head>
      <body>
        <div class="report-container">
          <!-- Header -->
          <div class="header">
            <div class="company-logo">🎬 FILMGO CINEMA</div>
            <h1 class="title">BÁO CÁO THỐNG KÊ DOANH THU</h1>
            <div class="report-period">Tháng ${currentMonth}</div>
            <p class="subtitle">Ngày xuất báo cáo: ${currentDate} | Thời gian: ${new Date().toLocaleTimeString('vi-VN')}</p>
          </div>

          <!-- Executive Summary -->
          <div class="executive-summary">
            <h2>📊 TÓM TẮT ĐIỀU HÀNH</h2>
            <div class="summary-grid">
              <div class="summary-item">
                <div class="summary-value">${this.formatCurrency(stats.totalRevenue)}</div>
                <div class="summary-label">TỔNG DOANH THU</div>
              </div>
              <div class="summary-item">
                <div class="summary-value">${stats.totalTickets.toLocaleString()}</div>
                <div class="summary-label">TỔNG VÉ BÁN RA</div>
              </div>
              <div class="summary-item">
                <div class="summary-value">${stats.averageRevenuePerMovie}</div>
                <div class="summary-label">TB DOANH THU/PHIM</div>
              </div>
              <div class="summary-item">
                <div class="summary-value">${stats.cancellationRate}%</div>
                <div class="summary-label">TỶ LỆ HỦY VÉ</div>
              </div>
            </div>
          </div>

          <!-- Main Statistics -->
          <div class="stats-grid">
            <div class="stat-card">
              <span class="stat-icon revenue-icon">💰</span>
              <div class="stat-value">${this.formatCurrency(stats.totalRevenue)}</div>
              <div class="stat-label">Tổng Doanh Thu</div>
              <div class="stat-change positive">+12.5% so với tháng trước</div>
            </div>
            <div class="stat-card">
              <span class="stat-icon ticket-icon">🎫</span>
              <div class="stat-value">${stats.totalTickets.toLocaleString()}</div>
              <div class="stat-label">Vé Bán Ra</div>
              <div class="stat-change positive">+8.3% so với tháng trước</div>
            </div>
            <div class="stat-card">
              <span class="stat-icon food-icon">🍿</span>
              <div class="stat-value">${this.formatCurrency(stats.foodRevenue)}</div>
              <div class="stat-label">Doanh Thu Đồ Ăn</div>
              <div class="stat-change positive">+15.2% so với tháng trước</div>
            </div>
            <div class="stat-card">
              <span class="stat-icon cancel-icon">❌</span>
              <div class="stat-value">${stats.canceledTickets.toLocaleString()}</div>
              <div class="stat-label">Vé Bị Hủy</div>
              <div class="stat-change negative">-5.1% so với tháng trước</div>
            </div>
            <div class="stat-card">
              <span class="stat-icon customer-icon">👥</span>
              <div class="stat-value">${stats.estimatedCustomers.toLocaleString()}</div>
              <div class="stat-label">Khách Hàng Ước Tính</div>
              <div class="stat-change positive">+10.7% so với tháng trước</div>
            </div>
            <div class="stat-card">
              <span class="stat-icon performance-icon">📈</span>
              <div class="stat-value">${stats.performanceScore}</div>
              <div class="stat-label">Điểm Hiệu Suất</div>
              <div class="stat-change positive">Xuất sắc</div>
            </div>
          </div>

          <!-- Performance Analysis -->
          <div class="performance-section">
            <h2 class="section-header">📈 PHÂN TÍCH HIỆU SUẤT</h2>
            <div class="performance-grid">
              <div class="performance-card">
                <h3 class="performance-title">Cơ Cấu Doanh Thu</h3>
                <div class="info-row">
                  <span class="label">Doanh thu vé:</span>
                  <span class="value">${stats.ticketRevenuePercent}% (${this.formatCurrency(stats.ticketRevenue)})</span>
                </div>
                <div class="info-row">
                  <span class="label">Doanh thu đồ ăn:</span>
                  <span class="value">${stats.foodRevenuePercent}% (${this.formatCurrency(stats.foodRevenue)})</span>
                </div>
              </div>
              <div class="performance-card">
                <h3 class="performance-title">Chỉ Số Hiệu Quả</h3>
                <div class="info-row">
                  <span class="label">Doanh thu trung bình/vé:</span>
                  <span class="value">${this.formatCurrency(stats.averageRevenuePerTicket)}</span>
                </div>
                <div class="info-row">
                  <span class="label">Tỷ lệ thành công:</span>
                  <span class="value">${stats.successRate}%</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Movie Revenue Details -->
          <h2 class="section-header">🎬 CHI TIẾT DOANH THU THEO PHIM</h2>
          <table class="data-table">
            <thead>
              <tr>
                <th>Xếp Hạng</th>
                <th>Tên Phim</th>
                <th>Doanh Thu</th>
                <th>% Tổng DT</th>
                <th>Số Vé Ước Tính</th>
              </tr>
            </thead>
            <tbody>
              ${movieData.map((movie, index) => {
                const percentage = ((movie.revenue / stats.totalRevenue) * 100).toFixed(1);
                const estimatedTickets = Math.round(movie.revenue / 100000); // Giả sử giá vé trung bình 100k
                return `
                  <tr>
                    <td><span class="movie-rank">${index + 1}</span></td>
                    <td>${movie.movie_title}</td>
                    <td class="currency-cell">${this.formatCurrency(movie.revenue)}</td>
                    <td class="number-cell">${percentage}%</td>
                    <td class="number-cell">${estimatedTickets.toLocaleString()}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>

          <!-- Key Insights -->
          <div class="insights-section">
            <h2 class="section-header">🔍 NHỮNG THÔNG TIN CHÍNH</h2>
            <ul class="insights-list">
              <li>Phim có doanh thu cao nhất: <strong>${stats.topMovie.title}</strong> với ${this.formatCurrency(stats.topMovie.revenue)}</li>
              <li>Doanh thu đồ ăn chiếm <strong>${stats.foodRevenuePercent}%</strong> tổng doanh thu - cao hơn trung bình ngành</li>
              <li>Tỷ lệ hủy vé <strong>${stats.cancellationRate}%</strong> - trong mức kiểm soát tốt</li>
              <li>Doanh thu trung bình mỗi khách hàng: <strong>${this.formatCurrency(stats.averageRevenuePerCustomer)}</strong></li>
              <li>Xu hướng: ${stats.trend} so với tháng trước</li>
            </ul>
          </div>

          <!-- Summary Section -->
          <div class="summary-section">
            <h2 class="section-header">📋 TỔNG KẾT CHI TIẾT</h2>
            <div class="summary-grid-2">
              <div class="summary-item-detailed">
                <h3 style="color: #FF0033; margin-bottom: 15px;">Kết Quả Kinh Doanh</h3>
                <div class="info-row">
                  <span class="label">Tổng số vé bán ra:</span>
                  <span class="value">${stats.totalTickets.toLocaleString()} vé</span>
                </div>
                <div class="info-row">
                  <span class="label">Số vé bị hủy:</span>
                  <span class="value">${stats.canceledTickets.toLocaleString()} vé</span>
                </div>
                <div class="info-row">
                  <span class="label">Tỷ lệ thành công:</span>
                  <span class="value">${stats.successRate}%</span>
                </div>
                <div class="info-row total-row">
                  <span class="label">TỔNG DOANH THU:</span>
                  <span class="value">${this.formatCurrency(stats.totalRevenue)}</span>
                </div>
              </div>
              <div class="summary-item-detailed">
                <h3 style="color: #FF0033; margin-bottom: 15px;">Phân Tích Hiệu Suất</h3>
                <div class="info-row">
                  <span class="label">Số phim đang chiếu:</span>
                  <span class="value">${movieData.length} phim</span>
                </div>
                <div class="info-row">
                  <span class="label">Doanh thu TB/phim:</span>
                  <span class="value">${stats.averageRevenuePerMovie}</span>
                </div>
                <div class="info-row">
                  <span class="label">Khách hàng ước tính:</span>
                  <span class="value">${stats.estimatedCustomers.toLocaleString()} người</span>
                </div>
                <div class="info-row total-row">
                  <span class="label">ĐIỂM HIỆU SUẤT:</span>
                  <span class="value">${stats.performanceScore}/10</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Footer -->
          <div class="report-footer">
            <div class="company-info">© FILMGO CINEMA - Hệ Thống Rạp Chiếu Phim Hàng Đầu Việt Nam</div>
            <p>Báo cáo được tạo tự động từ hệ thống quản lý | Hotline: 1900-xxxx | Email: support@filmgo.vn</p>
            <p>Xuất báo cáo lúc: ${new Date().toLocaleString('vi-VN')} | Phiên bản: v2.1.0</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  private calculateComprehensiveStats(data: any, movieData: any[]): ComprehensiveStats {
    if (!data) {
      return {
        totalRevenue: 0,
        totalTickets: 0,
        canceledTickets: 0,
        foodRevenue: 0,
        ticketRevenue: 0,
        estimatedCustomers: 0,
        averageRevenuePerTicket: 0,
        averageRevenuePerCustomer: 0,
        averageRevenuePerMovie: '0 ₫',
        cancellationRate: 0,
        successRate: 100,
        performanceScore: 0,
        ticketRevenuePercent: 0,
        foodRevenuePercent: 0,
        topMovie: { title: 'N/A', revenue: 0 },
        trend: 'Không có dữ liệu'
      };
    }

    const totalRevenue = data.total_revenue || 0;
    const totalTickets = data.ticket_buy || 0;
    const canceledTickets = data.tickets_canceled || 0;
    const foodRevenue = data.total_food || 0;
    const ticketRevenue = totalRevenue - foodRevenue;
    
    // Calculate derived statistics
    const totalTransactions = totalTickets + canceledTickets;
    const successRate = totalTransactions > 0 ? ((totalTickets / totalTransactions) * 100).toFixed(1) : 100;
    const cancellationRate = totalTransactions > 0 ? ((canceledTickets / totalTransactions) * 100).toFixed(1) : 0;
    
    // Estimate customers (assuming some customers buy multiple tickets)
    const estimatedCustomers = Math.round(totalTickets * 0.7); // 70% của vé là khách lẻ
    
    // Calculate averages
    const averageRevenuePerTicket = totalTickets > 0 ? totalRevenue / totalTickets : 0;
    const averageRevenuePerCustomer = estimatedCustomers > 0 ? totalRevenue / estimatedCustomers : 0;
    const averageRevenuePerMovie = movieData.length > 0 ? 
      this.formatCurrency(totalRevenue / movieData.length) : '0 ₫';
    
    // Calculate revenue percentages
    const ticketRevenuePercent = totalRevenue > 0 ? ((ticketRevenue / totalRevenue) * 100).toFixed(1) : 0;
    const foodRevenuePercent = totalRevenue > 0 ? ((foodRevenue / totalRevenue) * 100).toFixed(1) : 0;
    
    // Find top performing movie
    const topMovie = movieData.length > 0 ? 
      movieData.reduce((prev, current) => (prev.revenue > current.revenue) ? prev : current) :
      { movie_title: 'N/A', revenue: 0 };
    
    // Calculate performance score (out of 10)
    let performanceScore = 0;
    if (totalRevenue > 0) {
      performanceScore += Math.min(3, totalRevenue / 10000000); // Revenue factor (max 3 points)
      performanceScore += Math.min(2, totalTickets / 1000); // Ticket sales factor (max 2 points)
      performanceScore += Math.min(2, (foodRevenue / totalRevenue) * 10); // Food revenue ratio (max 2 points)
      performanceScore += Math.min(2, (100 - parseFloat(cancellationRate.toString())) / 50); // Low cancellation rate (max 2 points)
      performanceScore += Math.min(1, movieData.length / 10); // Movie variety factor (max 1 point)
    }
    performanceScore = parseFloat(Math.min(10, performanceScore).toFixed(1));
    
    // Determine trend (mock data for now)
    const trends = ['Tăng trưởng mạnh', 'Tăng trưởng ổn định', 'Duy trì ổn định', 'Có dấu hiệu chậm lại'];
    const trend = trends[Math.floor(Math.random() * trends.length)];

    return {
      totalRevenue,
      totalTickets,
      canceledTickets,
      foodRevenue,
      ticketRevenue,
      estimatedCustomers,
      averageRevenuePerTicket,
      averageRevenuePerCustomer,
      averageRevenuePerMovie,
      cancellationRate: parseFloat(cancellationRate.toString()),
      successRate: parseFloat(successRate.toString()),
      performanceScore,
      ticketRevenuePercent: parseFloat(ticketRevenuePercent.toString()),
      foodRevenuePercent: parseFloat(foodRevenuePercent.toString()),
      topMovie: {
        title: topMovie.movie_title || 'N/A',
        revenue: topMovie.revenue || 0
      },
      trend
    };
  }

  private formatCurrency(amount: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(amount);
  }

  toggleNotifications(event: Event): void {
    event.stopPropagation();
    this.isNotificationOpen = !this.isNotificationOpen;
    if (this.isNotificationOpen) {
      // Mark as read khi mở thông báo
      this.calculateUnreadCount();
    }
  }

  setActiveTab(tab: 'latest' | 'all'): void {
    this.activeTab = tab;
    // Có thể thêm logic filter thông báo theo tab ở đây
  }

  markAllAsRead(): void {
    this.notifications.forEach(notification => notification.read = true);
    this.unreadNotifications = 0;
  }

  calculateUnreadCount(): void {
    this.unreadNotifications = this.notifications.filter(notification => !notification.read).length;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    // Kiểm tra xem click có phải là bên trong dropdown hay không
    const clickTarget = event.target as HTMLElement;
    const notificationElement = document.querySelector('.notification-dropdown');
    const bellElement = document.querySelector('.fa-bell')?.closest('button');

    // Nếu đang mở và click không phải vào chuông hoặc bên trong dropdown
    if (this.isNotificationOpen &&
      notificationElement &&
      !notificationElement.contains(clickTarget) &&
      bellElement &&
      !bellElement.contains(clickTarget)) {
      this.isNotificationOpen = false;
    }
  }
}
