import { Component, Input, AfterViewInit, OnDestroy, NgZone, ChangeDetectorRef, SimpleChanges, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SliderItem } from '../../../models/slider';
import { RouterModule } from '@angular/router';

declare var Fancybox: any;
declare var $: any;

@Component({
  selector: 'app-slider',
  templateUrl: './slider.component.html',
  styleUrls: ['./slider.component.css'],
  standalone: true,
  imports: [CommonModule, RouterModule]
})
export class SliderComponent implements AfterViewInit, OnDestroy, OnChanges {
  @Input() slides: SliderItem[] = [];

  private isInitialized = false;
  private isDestroyed = false;
  private sliderInitializationTimeout: any;

  constructor(private ngZone: NgZone, private cdr: ChangeDetectorRef) { }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['slides'] && this.slides && this.slides.length > 0 && !this.isInitialized && !this.isDestroyed) {
      setTimeout(() => {
        this.initializeSlider();
        this.isInitialized = true;
      }, 0);
    }
  }

  ngAfterViewInit(): void {
    // Không khởi tạo slider ở đây nữa, chỉ khởi tạo khi có dữ liệu qua ngOnChanges
  }

  ngOnDestroy(): void {
    this.isDestroyed = true;
    if (this.sliderInitializationTimeout) {
      clearTimeout(this.sliderInitializationTimeout);
    }
    if (typeof $ !== 'undefined') {
      try {
        const $slider = $('.hero-slick-slider');
        if ($slider.length && $slider.hasClass('slick-initialized')) {
          $slider.slick('unslick');
        }
      } catch (e) {}
    }
    if (typeof Fancybox !== 'undefined') {
      try { Fancybox.destroy(); } catch (e) {}
    }
  }

  private initializeSlider(): void {
    if (typeof $ === 'undefined') {
      console.error('❌ jQuery not loaded');
      return;
    }
    try {
      const $slider = $('.hero-slick-slider');
      if ($slider.length === 0) {
        console.error('❌ Slider element not found');
        return;
      }
      if ($slider.hasClass('slick-initialized')) {
        $slider.slick('unslick');
      }
      $slider.slick({
        dots: false,
        arrows: false,
        infinite: true,
        speed: 1200,
        fade: true,
        cssEase: 'cubic-bezier(0.4, 0, 0.2, 1)',
        autoplay: true,
        autoplaySpeed: 5000,
        pauseOnHover: true,
        pauseOnFocus: true,
        accessibility: true,
        adaptiveHeight: false,
        lazyLoad: 'ondemand',
        waitForAnimate: true,
        swipe: true,
        touchMove: true,
        draggable: true,
        focusOnSelect: false,
        respondTo: 'window',
        responsive: [
          { breakpoint: 1024, settings: { speed: 1100, autoplaySpeed: 4500, swipe: true, touchMove: true } },
          { breakpoint: 768, settings: { speed: 1000, autoplaySpeed: 4000, swipe: true, touchMove: true } },
          { breakpoint: 480, settings: { speed: 800, autoplaySpeed: 3500, swipe: true, touchMove: true } },
        ],
      });
      // Navigation
      let navigationTimeout: any;
      const handleNavigation = (direction: 'next' | 'prev') => {
        if (navigationTimeout) clearTimeout(navigationTimeout);
        navigationTimeout = setTimeout(() => {
          if (direction === 'next') {
            $slider.slick('slickNext');
          } else {
            $slider.slick('slickPrev');
          }
          $slider.slick('slickPause');
          setTimeout(() => {
            $slider.slick('slickPlay');
          }, 3000);
        }, 100);
      };
      $('#heroNextBtn').off('click').on('click', () => handleNavigation('next'));
      $('#heroPrevBtn').off('click').on('click', () => handleNavigation('prev'));
      // Custom dots
      this.createEnhancedDots($slider);
      $slider.on('beforeChange', (event: any, slick: any, currentSlide: number, nextSlide: number) => {
        this.updateDots(nextSlide);
      });
      $slider.on('mouseenter', () => {
        $slider.slick('slickPause');
        $('.hero-dot.active').addClass('paused');
      });
      $slider.on('mouseleave', () => {
        $slider.slick('slickPlay');
        $('.hero-dot.active').removeClass('paused');
      });
      setTimeout(() => {
        this.updateDots(0);
        $slider.slick('slickPlay');
      }, 300);
      // FancyBox (nếu cần)
      if (typeof Fancybox !== 'undefined') {
        try { Fancybox.destroy(); } catch (e) {}
        try {
          Fancybox.bind('[data-fancybox]', {
            Video: { autoplay: true, ratio: 16 / 9 },
            width: '90%',
            height: '80%',
            maxWidth: 1200,
            maxHeight: 675,
            showClass: 'fancybox-fadeIn',
            hideClass: 'fancybox-fadeOut',
            Thumbs: false,
            Toolbar: { display: ['zoom', 'slideshow', 'fullscreen', 'close'] },
            dragToClose: false,
            keyboard: { Escape: 'close', Delete: 'close', Backspace: 'close' },
          });
        } catch (e) {
          console.error('❌ Error initializing FancyBox:', e);
        }
      }
    } catch (error) {
      console.error('❌ Error initializing slider:', error);
    }
  }

  private createEnhancedDots($slider: any): void {
    const $dotsContainer = $('#heroDots');
    const slideCount = this.slides.length;
    $dotsContainer.empty();
    for (let i = 0; i < slideCount; i++) {
      const $dot = $('<div class="hero-dot"></div>');
      $dot.attr('data-slide', i);
      $dot.attr('aria-label', `Slide ${i + 1}: ${this.slides[i].title}`);
      $dot.on('click', () => {
        $slider.slick('slickGoTo', i);
        $slider.slick('slickPause');
        setTimeout(() => {
          $slider.slick('slickPlay');
        }, 4000);
      });
      $dotsContainer.append($dot);
    }
  }

  private updateDots(activeIndex: number): void {
    const $dots = $('#heroDots .hero-dot');
    $dots.removeClass('active paused');
    $dots.eq(activeIndex).addClass('active');
  }
}
