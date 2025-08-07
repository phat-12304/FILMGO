// ===== HERO SLIDER METHODS - ENHANCED VERSION =====
private initializeHeroSlider(): void {
  if (typeof $ === 'undefined') {
    console.error('jQuery not loaded');
    return;
  }

  try {
    const $heroSlider = $('.hero-slick-slider');
    if ($heroSlider.length === 0) {
      console.error('Hero slider not found');
      return;
    }

    // Cleanup existing slider
    if ($heroSlider.hasClass('slick-initialized')) {
      $heroSlider.slick('unslick');
    }

    // Remove any existing animation classes
    $('.hero-slide-content').removeClass(
      'slide-enter slide-enter-active slide-exit slide-exit-active'
    );

    // Initialize Slick slider with optimized settings
    $heroSlider.slick({
      dots: false,
      arrows: false,
      infinite: true,
      speed: 1200, // Tăng thời gian transition để phù hợp với animation
      fade: true,
      cssEase: 'cubic-bezier(0.23, 1, 0.32, 1)', // Smooth easing curve
      autoplay: true,
      autoplaySpeed: 7000, // 7 giây để có đủ thời gian cho animation
      pauseOnHover: false, // Tạm thời tắt để debug autoplay
      pauseOnFocus: false,
      accessibility: true,
      adaptiveHeight: false,
      lazyLoad: 'ondemand',
      waitForAnimate: true,
      swipe: true,
      touchMove: true,
      draggable: true,
      respondTo: 'window',
      responsive: [
        {
          breakpoint: 768,
          settings: {
            speed: 1000,
            autoplaySpeed: 6000,
            swipe: true,
            touchMove: true,
          },
        },
        {
          breakpoint: 480,
          settings: {
            speed: 800,
            autoplaySpeed: 5000,
            swipe: true,
            touchMove: true,
          },
        },
      ],
    });

    // Custom navigation buttons with enhanced interaction
    $('#heroNextBtn')
      .off('click')
      .on('click', () => {
        $heroSlider.slick('slickNext');
        this.handleUserInteraction($heroSlider);
      });

    $('#heroPrevBtn')
      .off('click')
      .on('click', () => {
        $heroSlider.slick('slickPrev');
        this.handleUserInteraction($heroSlider);
      });

    // Create custom dots
    this.createHeroDots($heroSlider);

    // Enhanced slide change events with smooth content animation
    $heroSlider.on(
      'beforeChange',
      (event: any, slick: any, currentSlide: number, nextSlide: number) => {
        console.log(`Changing from slide ${currentSlide} to ${nextSlide}`);

        // Update dots immediately
        this.updateHeroDots(nextSlide);

        // Animate out current content
        const $currentContent = $(slick.$slides[currentSlide]).find(
          '.hero-slide-content'
        );

        $currentContent
          .removeClass('slide-enter slide-enter-active')
          .addClass('slide-exit');

        // Trigger exit animation
        setTimeout(() => {
          $currentContent.addClass('slide-exit-active');
        }, 50);
      }
    );

    $heroSlider.on(
      'afterChange',
      (event: any, slick: any, currentSlide: number) => {
        console.log(`Changed to slide ${currentSlide}`);

        // Reset all slide content
        $('.hero-slide-content').removeClass(
          'slide-enter slide-enter-active slide-exit slide-exit-active'
        );

        // Animate in new content
        const $newContent = $(slick.$slides[currentSlide]).find(
          '.hero-slide-content'
        );

        // Start enter animation
        $newContent.addClass('slide-enter');

        setTimeout(() => {
          $newContent.addClass('slide-enter-active');
        }, 100);
      }
    );

    // Enhanced hover controls với better UX
    let autoplayPaused = false;

    $heroSlider.on('mouseenter', () => {
      console.log('Mouse entered - pausing autoplay');
      $heroSlider.slick('slickPause');
      autoplayPaused = true;
      $('.hero-dot.active').css('animation-play-state', 'paused');
    });

    $heroSlider.on('mouseleave', () => {
      console.log('Mouse left - resuming autoplay');
      if (autoplayPaused) {
        $heroSlider.slick('slickPlay');
        autoplayPaused = false;
        $('.hero-dot.active').css('animation-play-state', 'running');
      }
    });

    // Initialize first slide animation
    setTimeout(() => {
      const $firstContent = $('.hero-slide-content').first();
      $firstContent.addClass('slide-enter');
      setTimeout(() => {
        $firstContent.addClass('slide-enter-active');
      }, 100);
      this.updateHeroDots(0);
    }, 300);

    // Force autoplay start with multiple attempts
    this.ensureAutoplayStarts($heroSlider);

    console.log('Hero slider initialized successfully with enhanced animations and autoplay');
  } catch (error) {
    console.error('Error initializing hero slider:', error);
  }
}

private ensureAutoplayStarts($slider: any): void {
  // Multiple attempts to start autoplay
  const startAutoplay = () => {
    try {
      $slider.slick('slickPlay');
      console.log('Autoplay started');
    } catch (e) {
      console.warn('Autoplay start attempt failed:', e);
    }
  };

  // Immediate start
  setTimeout(startAutoplay, 200);

  // Backup attempts
  setTimeout(startAutoplay, 1000);
  setTimeout(startAutoplay, 2000);

  // Verify autoplay is working
  setTimeout(() => {
    const settings = $slider.slick('getSlick');
    if (settings && settings.options && settings.options.autoplay) {
      console.log('Autoplay verified as active');
      // Force a manual check
      if (!settings.autoPlayTimer) {
        console.log('Autoplay timer not found, forcing restart');
        startAutoplay();
      }
    }
  }, 3000);
}

private handleUserInteraction($slider: any): void {
  // Pause autoplay briefly when user interacts
  $slider.slick('slickPause');

  // Resume after a delay
  setTimeout(() => {
    $slider.slick('slickPlay');
  }, 10000); // 10 seconds pause after user interaction
}

private createHeroDots($slider: any): void {
  const $dotsContainer = $('#heroDots');
  const slideCount = this.heroSlides.length;

  // Clear existing dots
  $dotsContainer.empty();

  // Create dots with enhanced interaction
  for (let i = 0; i < slideCount; i++) {
    const $dot = $('<div class="hero-dot"></div>');
    $dot.attr('data-slide', i);
    $dot.on('click', () => {
      $slider.slick('slickGoTo', i);
      this.handleUserInteraction($slider);
    });
    $dotsContainer.append($dot);
  }
}

private updateHeroDots(activeIndex: number): void {
  const $dots = $('#heroDots .hero-dot');
  $dots.removeClass('active').css('animation-play-state', 'paused');
  $dots
    .eq(activeIndex)
    .addClass('active')
    .css('animation-play-state', 'running');
}

private handleSlideNavigation(): void {
  // Enhanced navigation handling
  const $heroSlider = $('.hero-slick-slider');

  // Handle keyboard navigation
  $(document).on('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      $heroSlider.slick('slickPrev');
      this.handleUserInteraction($heroSlider);
    } else if (e.key === 'ArrowRight') {
      $heroSlider.slick('slickNext');
      this.handleUserInteraction($heroSlider);
    }
  });

  // Handle touch/swipe with better feedback
  let touchStartX = 0;
  let touchEndX = 0;

  $heroSlider.on('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
  });

  $heroSlider.on('touchend', (e) => {
    touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX - touchEndX;

    if (Math.abs(diff) > 50) { // Minimum swipe distance
      if (diff > 0) {
        // Swipe left - next slide
        $heroSlider.slick('slickNext');
      } else {
        // Swipe right - previous slide
        $heroSlider.slick('slickPrev');
      }
      this.handleUserInteraction($heroSlider);
    }
  });
}

// Enhanced cleanup with better error handling
private cleanupComponents(): void {
  // Cleanup Slick sliders including hero slider
  if (typeof $ !== 'undefined') {
    try {
      const sliders = [
        '.hero-slick-slider',
        '.now-showing-slider',
        '.coming-soon-slider',
        '.coming-soon-sliders',
      ];

      sliders.forEach((selector) => {
        const $slider = $(selector);
        if ($slider.length > 0 && $slider.hasClass('slick-initialized')) {
          try {
            $slider.slick('unslick');
            console.log(`${selector} cleaned up successfully`);
          } catch (e) {
            console.warn(`Error cleaning up ${selector}:`, e);
          }
        }
      });

      // Clean up event listeners
      $(document).off('keydown');

    } catch (e) {
      console.log('Slick cleanup error:', e);
    }
  }

  // Cleanup FancyBox
  if (typeof Fancybox !== 'undefined') {
    try {
      Fancybox.destroy();
    } catch (e) {
      console.log('FancyBox cleanup error:', e);
    }
  }

  // Clean animation classes
  if (typeof $ !== 'undefined') {
    $('.hero-slide-content').removeClass(
      'slide-enter slide-enter-active slide-exit slide-exit-active'
    );
  }
}
