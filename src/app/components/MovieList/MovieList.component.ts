import { Component, OnInit, AfterViewInit, OnDestroy, NgZone, ChangeDetectorRef, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { MoviesService } from '../../services/movies.service';
import { SliderItem } from '../../models/slider';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { SliderComponent } from '../shared/slider/slider.component';
import { LoadingScreenComponent } from '../shared/spinner/loading-screen.component';
import { SeoService } from '../../services/seo.service';

declare var Fancybox: any;
declare var $: any;

@Component({
  selector: 'app-movie-list',
  templateUrl: './MovieList.component.html',
  styleUrls: ['./MovieList.component.css'],
  standalone: true,
  imports: [CommonModule, RouterModule, SliderComponent, LoadingScreenComponent]
})
export class MovieListComponent implements OnInit, AfterViewInit, OnDestroy {
  heroSlides: SliderItem[] = [];
  activeTab = 0;
  private isDestroyed = false;

  nowShowingMovies: any[] = [];
  loadingNow = true;
  errorNow: string | null = null;
  nations: any[] = [];

  comingSoonMovies: any[] = [];
  loadingSoon = true;
  errorSoon: string | null = null;

  specialShowtimesMovies: any[] = [];
  loadingSpecial = true;
  errorSpecial: string | null = null;

  private AOS: any;

  constructor(
    private ngZone: NgZone,
    private cdr: ChangeDetectorRef,
    private moviesService: MoviesService,
    private route: ActivatedRoute,
    private router: Router,
    private seoService: SeoService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  ngOnInit(): void {
    // Set SEO for movie page
    this.seoService.setPageSeo('movie');

    // Chỉ load data khi ở browser environment
    if (!isPlatformBrowser(this.platformId)) {
      this.loadingNow = false;
      this.loadingSpecial = false;
      return;
    }

    // Kiểm tra query parameters để tự động chuyển tab
    this.route.queryParams.subscribe(params => {
      const tabParam = params['tab'];
      if (tabParam !== undefined) {
        const tabIndex = parseInt(tabParam);
        if (tabIndex >= 0 && tabIndex <= 2) {
          this.activeTab = tabIndex;
          // Nếu là tab phim sắp chiếu (index 1), load dữ liệu
          if (tabIndex === 1 && this.comingSoonMovies.length === 0) {
            this.loadComingSoonMovies();
          }
        }
      }
    });

    // Cuộn lên đầu trang khi điều hướng từ nút "XEM THÊM"
    this.route.fragment.subscribe(fragment => {
      if (fragment) {
        // Cuộn lên đầu trang ngay lập tức
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        // Reset AOS để các element đầu tiên không hiện ngay
        setTimeout(() => {
          if (this.AOS) {
            this.AOS.refresh();
          }
        }, 100);
      }
    });

    this.moviesService.fetchSliderData().subscribe({
      next: (res) => {
        if (res && res.data) {
          this.heroSlides = res.data.map(item => ({
            ...item,
            image: item.poster,
            alt: item.title,
            title: item.title,
            genre: item.types ? item.types.join(' • ') : '',
            description: item.name,
          }));
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        console.error('Lỗi lấy slider:', err);
      }
    });
    this.moviesService.getNowShowingMovies().subscribe({
      next: (data) => {
        this.nowShowingMovies = data || [];
        this.loadingNow = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorNow = 'Không thể tải phim đang chiếu';
        this.loadingNow = false;
        this.cdr.detectChanges();
      }
    });
    this.moviesService.getNations().subscribe({
      next: (res) => {
        this.nations = res.data || [];
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Lỗi lấy danh sách quốc gia:', err);
      }
    });
    // Gọi API suất chiếu đặc biệt
    this.moviesService.getSpecialShowtimesMovies().subscribe({
      next: (data) => {
        this.specialShowtimesMovies = data || [];
        this.loadingSpecial = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorSpecial = 'Không thể tải suất chiếu đặc biệt';
        this.loadingSpecial = false;
        this.cdr.detectChanges();
      }
    });
  }

  async ngAfterViewInit(): Promise<void> {
    // Chỉ khởi tạo AOS khi ở môi trường browser
    if (isPlatformBrowser(this.platformId)) {
      try {
        // Dynamic import AOS chỉ khi ở browser
        const AOSModule = await import('aos');
        this.AOS = AOSModule.default;

        // Khởi tạo AOS với cấu hình giống home component
        this.AOS.init({
          duration: 900,
          once: true,
          easing: 'ease-in-out',
          offset: 60,
        });
        (window as any).AOS = this.AOS; // Gán ra window để debug nếu cần
      } catch (error) {
        console.warn('AOS failed to load:', error);
      }
    }
    const el = document.getElementById('now-showing');
    if (el) {
      setTimeout(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 300);
    }
  }

  ngOnDestroy(): void {
    this.isDestroyed = true;
  }

  setActiveTab(idx: number) {
    this.activeTab = idx;
    if (idx === 1 && this.comingSoonMovies.length === 0) {
      this.loadComingSoonMovies();
    }
    // Refresh AOS khi chuyển tab
    setTimeout(() => {
      if (this.AOS) {
        this.AOS.refresh();
      }
    }, 200);
  }

  loadComingSoonMovies(): void {
    this.loadingSoon = true;
    this.moviesService.getComingSoonMovies().subscribe({
      next: (data) => {
        this.comingSoonMovies = data || [];
        this.loadingSoon = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorSoon = 'Không thể tải phim sắp chiếu';
        this.loadingSoon = false;
        this.cdr.detectChanges();
      }
    });
  }

  formatDuration(duration: string): string {
    if (!duration) return '';
    // Định dạng HH:mm:ss => x giờ y phút
    const match = duration.match(/^(\d{2}):(\d{2}):(\d{2})$/);
    if (match) {
      const hours = parseInt(match[1], 10);
      const minutes = parseInt(match[2], 10);
      return `${hours > 0 ? hours + ' giờ ' : ''}${minutes} phút`;
    }
    return duration;
  }

  getNationName(id: number): string {
    return this.nations.find(n => n.id === id)?.name || 'Không rõ';
  }

  // Phương thức điều hướng đến trang booktickets
  navigateToBookTickets(slug: string): void {
    this.router.navigate(['/booktickets', slug]);
  }

  // Phương thức điều hướng đến trang ComingSoonDetails
  navigateToComingSoonDetails(movie: any): void {
    const slug = this.getMovieSlug(movie);
    this.router.navigate(['/ComingSoonDetails', slug]);
  }

  // Lấy ID phim
  getMovieId(movie: any): number {
    return movie.id || movie._id || 0;
  }

  // Lấy slug phim
  getMovieSlug(movie: any): string {
    return movie.slug || '';
  }
}
