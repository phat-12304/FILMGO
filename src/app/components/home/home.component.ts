import {
  Component,
  OnInit,
  AfterViewInit,
  OnDestroy,
  ChangeDetectorRef,
  NgZone,
  AfterViewChecked,
  Inject,
  PLATFORM_ID,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router, NavigationEnd, RouterModule } from '@angular/router';
import { MoviesService } from '../../services/movies.service';
import { Movies } from '../../models/movies';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { Promotion } from '../../models/promotion';
import { PromotionService } from '../../services/promotion.service';
import { SliderComponent } from '../shared/slider/slider.component';
import { SliderItem } from '../../models/slider';
import { CommonModule } from '@angular/common';
import { LoadingScreenComponent } from '../shared/spinner/loading-screen.component';
import { SeoService } from '../../services/seo.service';

declare var Fancybox: any;
declare var $: any;

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
  standalone: true,
  imports: [RouterModule, SliderComponent, CommonModule, LoadingScreenComponent]
})
export class HomeComponent implements OnInit, AfterViewInit, OnDestroy, AfterViewChecked {
  // ===== THUỘC TÍNH CỦA COMPONENT =====
  nowShowingMovies: Movies[] = [];
  comingSoonMovies: Movies[] = [];
  loadingNow = true;
  loadingSoon = true;
  errorNow: string | null = null;
  errorSoon: string | null = null;
  private routerSubscription: Subscription = new Subscription(); // Theo dõi router
  private isInitialized = false; // Kiểm tra đã khởi tạo chưa
  private isDestroyed = false; // Kiểm tra component đã bị hủy chưa
  private heroSliderInterval: any; // Interval cho hero slider
  private sliderInitializationTimeout: any; // Timeout cho việc khởi tạo slider
  private isSliderInitializing = false; // Trạng thái đang khởi tạo slider
  promotions: Promotion[] = [];
  loadingPromotions = true;
  sliderItems: SliderItem[] = [];
  private needReInitSlider = false;
  private AOS: any;

  constructor(
    private moviesService: MoviesService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private promotionService: PromotionService,
    private seoService: SeoService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  // ===== AOS INITIALIZATION =====
  private async initializeAOS(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    try {
      // Dynamic import AOS chỉ khi ở browser
      const AOSModule = await import('aos');
      this.AOS = AOSModule.default;

      this.AOS.init({
        duration: 900,
        once: true,
        easing: 'ease-in-out',
        offset: 60,
      });
      (window as any).AOS = this.AOS; 
    } catch (error) {
      console.warn('AOS failed to load:', error);
    }
  }

  // ===== LIFECYCLE HOOKS =====
  ngOnInit(): void {
    // Set SEO for home page
    this.seoService.setPageSeo('home');

    this.setupRouterSubscription();

    // Chỉ load data khi ở browser environment
    if (isPlatformBrowser(this.platformId)) {
      this.loadData();
    } else {
      // Trong SSR, set loading = false để tránh infinite loading
      this.loadingPromotions = false;
      this.loadingNow = false;
      this.loadingSoon = false;
    }
  }

  private loadData(): void {
    this.promotionService.getAllPromotions().subscribe({
      next: (data) => {
        this.promotions = data || [];
        this.loadingPromotions = false;
        this.cdr.detectChanges();
        this.needReInitSlider = true;
        setTimeout(() => {
          if (this.AOS) {
            this.AOS.refresh();
          }
        }, 200);
      },
      error: () => {
        this.promotions = [];
        this.loadingPromotions = false;
        this.cdr.detectChanges();
        this.needReInitSlider = true;
        setTimeout(() => {
          if (this.AOS) {
            this.AOS.refresh();
          }
        }, 200);
      },
    });
    this.moviesService.fetchSliderData().subscribe({
      next: (res) => {
        if (res && res.data) {
          this.sliderItems = res.data.map(item => ({
            ...item,
            image: item.poster,
            alt: item.title,
            title: item.title,
            genre: item.types ? item.types.join(' • ') : '',
            description: item.name,
          }));
          this.cdr.detectChanges();
          this.needReInitSlider = true;
        }
      },
      error: (err) => {
        console.error('Lỗi lấy slider:', err);
      }
    });
    this.loadNowShowingMovies();
    this.loadComingSoonMovies();
  }

  ngAfterViewInit(): void {
    // Chỉ khởi tạo components khi ở môi trường browser
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.sliderInitializationTimeout = setTimeout(() => {
      if (!this.isDestroyed && !this.isInitialized) {
        this.initializeAllComponents();
      }
      this.initializeAOS();
    }, 100);

    // Thêm event listener cho window load để đảm bảo slider được khởi tạo đúng cách khi reload
    if (isPlatformBrowser(this.platformId)) {
      window.addEventListener('load', () => {
        if (!this.isDestroyed && this.isInitialized) {
          setTimeout(() => {
            if (!this.isDestroyed) {
              this.reInitSliders();
            }
          }, 500);
        }
      });
    }
  }

  ngAfterViewChecked(): void {
    if (this.needReInitSlider) {
      this.needReInitSlider = false;
      this.reInitSliders();
    }
    if (this.AOS) {
      this.AOS.refresh();
    }
  }

  ngOnDestroy(): void {
    this.isDestroyed = true;
    this.cleanupComponents();
    if (this.sliderInitializationTimeout) {
      clearTimeout(this.sliderInitializationTimeout);
    }
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
  }

  // ===== QUẢN LÝ ROUTER =====
  private setupRouterSubscription(): void {
    this.routerSubscription = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        if (event.url === '/') {
          this.handleRouteReturn();
        }
      });
  }

  private handleRouteReturn(): void {
    // Đặt lại trạng thái loading khi quay về trang chủ
    this.loadingNow = true;
    this.loadingSoon = true;
    // Reset lại trạng thái khởi tạo slider
    this.isInitialized = false;
    // Tự động scroll lên đầu trang
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    // Đợi một khoảng thời gian ngắn để DOM được cập nhật
    setTimeout(() => {
      if (!this.isDestroyed) {
        this.cleanupComponents(); // Dọn dẹp slider cũ nếu có
        this.initializeAllComponents();
        this.loadingNow = false;
        this.loadingSoon = false;
      }
    }, 50);
  }

  // ===== KHỞI TẠO VÀ CLEANUP COMPONENTS =====
  private initializeAllComponents(): void {
    if (this.isSliderInitializing) return;

    this.isSliderInitializing = true;
    this.ngZone.runOutsideAngular(() => {
      // Khởi tạo các slider trong ngZone để tránh ảnh hưởng đến performance
      if (this.checkDOMReady()) {
        this.initializeSlickSliders();
        this.initializePromotionSlider();
        this.initializeFancyBox();
        this.isInitialized = true;
      }
    });
    this.isSliderInitializing = false;
  }

  private checkDOMReady(): boolean {
    // Chỉ kiểm tra DOM khi ở môi trường browser
    if (!isPlatformBrowser(this.platformId)) {
      return false;
    }

    // Kiểm tra DOM đã sẵn sàng chưa
    const heroSlider = document.querySelector('.hero-slick-slider');
    const nowShowingSlider = document.querySelector('.now-showing-slider');
    const comingSoonSlider = document.querySelector('.coming-soon-slider');

    return !!(heroSlider && nowShowingSlider && comingSoonSlider);
  }

  private cleanupComponents(): void {
    // Dọn dẹp tất cả các component trước khi tái khởi tạo

    // Xóa interval của hero slider
    if (this.heroSliderInterval) {
      clearInterval(this.heroSliderInterval);
      this.heroSliderInterval = null;
    }

    // Dọn dẹp Slick sliders
    this.cleanupSlickSliders();

    // Dọn dẹp FancyBox
    if (typeof Fancybox !== 'undefined') {
      try {
        Fancybox.destroy();
      } catch (e) {
        console.log('FancyBox cleanup error:', e);
      }
    }
  }

  // ===== MOVIE SLIDERS - CÁC SLIDER HIỂN THỊ PHIM =====
  private initializeSlickSliders(): void {
    // Chỉ khởi tạo sliders khi ở môi trường browser
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    if (typeof $ === 'undefined') {
      console.error('❌ jQuery not loaded');
      return;
    }

    // Cleanup trước khi khởi tạo
    this.cleanupSlickSliders();

    setTimeout(() => {
      if (!this.isDestroyed && this.nowShowingMovies.length > 0) {
        this.initializeSlider(
          '.now-showing-slider',
          'nowPrevBtn',
          'nowNextBtn',
          this.nowShowingMovies.length
        );
      }
    }, 200);

    setTimeout(() => {
      if (!this.isDestroyed && this.comingSoonMovies.length > 0) {
        this.initializeSlider(
          '.coming-soon-slider',
          'comingPrevBtn',
          'comingNextBtn',
          this.comingSoonMovies.length
        );
      }
    }, 300);

    setTimeout(() => {
      if (!this.isDestroyed) {
        this.initializePromotionSlider();
      }
    }, 400);
  }

  private cleanupSlickSliders(): void {
    if (typeof $ === 'undefined') return;

    try {
      const sliders = ['.now-showing-slider', '.coming-soon-slider', '.coming-soon-sliders'];
      sliders.forEach((selector) => {
        const $slider = $(selector);
        if ($slider.length && $slider.hasClass('slick-initialized')) {
          $slider.slick('unslick');
        }
      });
    } catch (e) {
      console.log('Slick cleanup error:', e);
    }
  }

  private initializeSlider(
    selector: string,
    prevBtnId: string,
    nextBtnId: string,
    itemCount: number
  ): void {
    try {
      const $slider = $(selector);
      if ($slider.length === 0) {
        console.error(`Slider ${selector} not found`);
        return;
      }
      if ($slider.hasClass('slick-initialized')) {
        return;
      }
      let slidesToShow = 4;
      if (itemCount < 4) slidesToShow = itemCount;
      const enableDrag = itemCount > slidesToShow;
      $slider.slick({
        slidesToShow,
        slidesToScroll: 1,
        arrows: false,
        dots: false,
        infinite: itemCount > slidesToShow,
        speed: 400,
        swipeToSlide: true,
        touchThreshold: 12,
        draggable: true,
        swipe: true,
        cssEase: "cubic-bezier(0.4,0,0.2,1)",
        waitForAnimate: false,
        responsive: [
          { breakpoint: 1024, settings: { slidesToShow: Math.min(3, itemCount), draggable: true, swipe: true, swipeToSlide: true, touchThreshold: 12 } },
          { breakpoint: 640, settings: { slidesToShow: Math.min(2, itemCount), draggable: true, swipe: true, swipeToSlide: true, touchThreshold: 12 } },
          { breakpoint: 480, settings: { slidesToShow: Math.min(2, itemCount), draggable: true, swipe: true, swipeToSlide: true, touchThreshold: 12 } },
        ],
      });
      $(`#${nextBtnId}`)
        .off('click')
        .on('click', () => $slider.slick('slickNext'));
      $(`#${prevBtnId}`)
        .off('click')
        .on('click', () => $slider.slick('slickPrev'));
      console.log(`✅ ${selector} initialized successfully`);
    } catch (e) {
      console.error(`❌ Error initializing ${selector}:`, e);
    }
  }

  private initializePromotionSlider(): void {
    // Chỉ khởi tạo promotion slider khi ở môi trường browser
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    if (typeof $ === 'undefined') {
      console.error('❌ jQuery not loaded');
      return;
    }

    // Khởi tạo slider khuyến mãi
    try {
      const $slider = $('.coming-soon-sliders');
      if ($slider.length === 0 || $slider.hasClass('slick-initialized')) {
        return;
      }

      // Cấu hình slider khuyến mãi
      $slider.slick({
        slidesToShow: 3, // Hiển thị 3 item khuyến mãi trên desktop
        slidesToScroll: 1,
        infinite: false, // Không lặp vô hạn
        arrows: false,
        dots: false,
        speed: 400,
        responsive: [
          { breakpoint: 1024, settings: { slidesToShow: 3 } },
          { breakpoint: 640, settings: { slidesToShow: 2 } },
          { breakpoint: 0, settings: { slidesToShow: 2 } },
        ],
      });

      // Gắn sự kiện cho nút Next/Prev của slider khuyến mãi
      $('#NextBtns')
        .off('click')
        .on('click', () => $slider.slick('slickNext'));
      $('#PrevBtns')
        .off('click')
        .on('click', () => $slider.slick('slickPrev'));

      console.log('✅ Promotion slider initialized successfully');
    } catch (e) {
      console.error('❌ Error initializing promotion slider:', e);
    }
  }

  // ===== QUẢN LÝ DỮ LIỆU PHIM MỚI =====
  loadNowShowingMovies(): void {
    this.loadingNow = true;
    this.errorNow = null;
    this.moviesService.getNowShowingMovies().subscribe({
      next: (data) => {
        this.nowShowingMovies = data;
        this.loadingNow = false;
        this.cdr.detectChanges();
        this.needReInitSlider = true;
        setTimeout(() => {
          if (this.AOS) {
            this.AOS.refresh();
          }
        }, 200);
      },
      error: () => {
        this.errorNow = 'Không thể tải phim đang chiếu';
        this.loadingNow = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadComingSoonMovies(): void {
    this.loadingSoon = true;
    this.errorSoon = null;
    this.moviesService.getComingSoonMovies().subscribe({
      next: (data) => {
        this.comingSoonMovies = data;
        this.loadingSoon = false;
        this.cdr.detectChanges();
        this.needReInitSlider = true;
        setTimeout(() => {
          if (this.AOS) {
            this.AOS.refresh();
          }
        }, 200);
      },
      error: () => {
        this.errorSoon = 'Không thể tải phim sắp chiếu';
        this.loadingSoon = false;
        this.cdr.detectChanges();
      },
    });
  }

  // ===== FANCYBOX - POPUP HIỂN THỊ TRAILER =====
  private initializeFancyBox(): void {
    // Chỉ khởi tạo FancyBox khi ở môi trường browser
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    // Khởi tạo FancyBox để hiển thị trailer phim
    if (typeof Fancybox === 'undefined') {
      console.warn('FancyBox not loaded');
      return;
    }

    try {
      Fancybox.destroy();
    } catch (e) {
      // Ignore destroy errors
    }

    try {
      // Cấu hình FancyBox
      Fancybox.bind('[data-fancybox]', {
        Video: { autoplay: true, ratio: 16 / 9 }, // Tự động phát video
        width: '90%',
        height: '80%',
        maxWidth: 1200,
        maxHeight: 675,
        showClass: 'fancybox-fadeIn', // Hiệu ứng hiển thị
        hideClass: 'fancybox-fadeOut', // Hiệu ứng ẩn
        Thumbs: false, // Không hiển thị thumbnails
        Toolbar: { display: ['zoom', 'slideshow', 'fullscreen', 'close'] },
        dragToClose: false,
        keyboard: { Escape: 'close', Delete: 'close', Backspace: 'close' },
      });

      console.log('✅ FancyBox initialized successfully');
    } catch (e) {
      console.error('❌ Error initializing FancyBox:', e);
    }
  }

  // ===== XỬ LÝ DỮ LIỆU PHIM =====
  getMovieImage(movie: Movies): string {
    // Lấy hình ảnh phim
    return movie.image || movie.poster || 'assets/img/default-movie.jpg';
  }

  getMovieId(movie: Movies): number {
    // Lấy ID phim
    return movie.id || movie._id || 0;
  }

  getMovieSlug(movie: Movies): string {
    // Lấy slug phim
    return movie.slug || '';
  }

  getMovieTitle(movie: Movies): string {
    // Lấy tên phim
    return movie.name || 'Chưa có tên';
  }

  getMovieTrailer(movie: Movies): string {
    // Lấy link trailer phim
    return movie.trailer || '';
  }

  hasTrailer(movie: Movies): boolean {
    // Kiểm tra phim có trailer không
    const trailer = movie.trailer;
    return !!(
      trailer &&
      trailer.trim() !== '' &&
      trailer !== 'null' &&
      trailer !== 'undefined'
    );
  }

  // ===== XỬ LÝ TRAILER VIDEO =====
  getEmbedUrl(url: string): string {
    // Chuyển đổi URL video thành embed URL
    if (!url || url.trim() === '') return '';

    // Xử lý YouTube URLs
    if (url.includes('youtube.com/watch?v=')) {
      const videoId = url.split('v=')[1]?.split('&')[0];
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}?autoplay=1&modestbranding=1&rel=0&showinfo=0`;
      }
    } else if (url.includes('youtu.be/')) {
      const videoId = url.split('youtu.be/')[1]?.split('?')[0];
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}?autoplay=1&modestbranding=1&rel=0&showinfo=0`;
      }
    } else if (url.includes('youtube.com/embed/')) {
      const hasParams = url.includes('?');
      const separator = hasParams ? '&' : '?';
      return url + separator + 'autoplay=1&modestbranding=1&rel=0&showinfo=0';
    }

    // Xử lý Vimeo URLs
    if (url.includes('vimeo.com')) {
      const videoId = url.split('vimeo.com/')[1]?.split('?')[0];
      if (videoId) {
        return `https://player.vimeo.com/video/${videoId}?autoplay=1`;
      }
    }

    return url;
  }

  onTrailerClick(movie: Movies, event: Event): void {
    // Xử lý click vào nút xem trailer
    event.preventDefault();

    if (!this.hasTrailer(movie)) {
      alert('Trailer không khả dụng cho phim này');
      return;
    }

    const trailerUrl = this.getMovieTrailer(movie);
    const embedUrl = this.getEmbedUrl(trailerUrl);

    console.log('🎬 Opening trailer:', {
      movie: this.getMovieTitle(movie),
      originalUrl: trailerUrl,
      embedUrl: embedUrl,
    });

    // Mở trailer bằng FancyBox
    if (typeof Fancybox !== 'undefined') {
      try {
        Fancybox.show([
          {
            src: embedUrl,
            type: 'iframe',
            caption: `Trailer: ${this.getMovieTitle(movie)}`,
          },
        ]);
      } catch (error) {
        console.error('Error opening FancyBox:', error);
        window.open(trailerUrl, '_blank');
      }
    } else {
      console.warn('FancyBox not available, opening in new tab');
      window.open(trailerUrl, '_blank');
    }
  }

  // ===== TRACKING FUNCTIONS =====
  trackByImage(index: number, slide: any): any {
    // Hàm tracking cho *ngFor để tối ưu performance
    return slide.id || slide.image;
  }

  // ===== NAVIGATION FUNCTIONS =====
  navigateToNowShowing(): void {
    // Điều hướng đến MovieList với tab phim đang chiếu (tab 0)
    this.router.navigate(['/MovieList'], {
      queryParams: { tab: '0' },
      fragment: 'now-showing'
    }).then(() => {
      // Cuộn lên đầu trang ngay lập tức
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    });
  }

  navigateToComingSoon(): void {
    // Điều hướng đến MovieList với tab phim sắp chiếu (tab 1)
    this.router.navigate(['/MovieList'], {
      queryParams: { tab: '1' },
      fragment: 'coming-soon'
    }).then(() => {
      // Cuộn lên đầu trang ngay lập tức
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    });
  }

  navigateToPromotion(): void {
    // Điều hướng đến trang khuyến mãi
    this.router.navigate(['/promotion']).then(() => {
      // Cuộn lên đầu trang ngay lập tức
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    });
  }

  // Thêm hàm reInitSliders
  private reInitSliders(): void {
    this.cleanupComponents();
    setTimeout(() => {
      if (!this.isDestroyed) {
        this.initializeAllComponents();
      }
    }, 200); // Tăng thời gian chờ để đảm bảo cleanup hoàn tất
  }

  goToComingSoonDetails(movie: Movies) {
    const slug = this.getMovieSlug(movie);
    this.router.navigate(['/ComingSoonDetails', slug]);
  }

  goToBookTickets(movie: Movies) {
    const slug = this.getMovieSlug(movie);
    this.router.navigate(['/booktickets', slug]);
  }
}
