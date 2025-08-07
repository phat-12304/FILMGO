// // hero-slider.js - Standalone JavaScript for Hero Slider
// // Đặt file này trong assets/js/hero-slider.js

// document.addEventListener('DOMContentLoaded', function() {
//     initializeHeroSlider();
// });

// function initializeHeroSlider() {
//     // Kiểm tra xem Swiper đã được load chưa
//     if (typeof Swiper === 'undefined') {
//         console.error('Swiper library not loaded');
//         return;
//     }

//     // Kiểm tra DOM element
//     const swiperContainer = document.querySelector('.hero-slider-wrapper .swiper');
//     if (!swiperContainer) {
//         console.error('Swiper container not found');
//         return;
//     }

//     try {
//         // Khởi tạo Swiper với cấu hình tối ưu
//         const heroSwiper = new Swiper('.hero-slider-wrapper .swiper', {
//             // Cấu hình cơ bản
//             slidesPerView: 1,
//             spaceBetween: 0,
//             centeredSlides: true,
//             loop: true,
//             speed: 1000,

//             // Autoplay
//             autoplay: {
//                 delay: 5000,
//                 disableOnInteraction: false,
//                 pauseOnMouseEnter: true,
//             },

//             // Hiệu ứng chuyển slide
//             effect: 'fade',
//             fadeEffect: {
//                 crossFade: true
//             },

//             // Navigation
//             navigation: {
//                 nextEl: '.swiper-button-next',
//                 prevEl: '.swiper-button-prev',
//             },

//             // Pagination
//             pagination: {
//                 el: '.swiper-pagination',
//                 clickable: true,
//                 dynamicBullets: true,
//             },

//             // Keyboard control
//             keyboard: {
//                 enabled: true,
//                 onlyInViewport: true,
//             },

//             // Mouse wheel control
//             mousewheel: {
//                 enabled: false,
//             },

//             // Lazy loading
//             lazy: {
//                 loadPrevNext: true,
//             },

//             // Callbacks
//             on: {
//                 init: function() {
//                     console.log('Hero Swiper initialized successfully');
//                     addCustomAnimations();
//                 },

//                 slideChange: function() {
//                     handleSlideChange(this);
//                 },

//                 slideChangeTransitionStart: function() {
//                     resetAnimations();
//                 },

//                 slideChangeTransitionEnd: function() {
//                     triggerSlideAnimations(this.activeIndex);
//                 }
//             }
//         });

//         // Thêm event listeners cho touch và mouse
//         addInteractionListeners(heroSwiper);

//         // Pause autoplay khi hover
//         addHoverControls(heroSwiper);

//         return heroSwiper;

//     } catch (error) {
//         console.error('Error initializing Hero Swiper:', error);
//     }
// }

// // Xử lý khi slide thay đổi
// function handleSlideChange(swiper) {
//     const activeSlide = swiper.slides[swiper.activeIndex];
//     const slideContent = activeSlide.querySelector('.hero-slide-content');

//     if (slideContent) {
//         // Reset và trigger animations
//         slideContent.style.opacity = '0';
//         slideContent.style.transform = 'translateY(-50%) translateX(-50px)';

//         setTimeout(() => {
//             slideContent.style.opacity = '1';
//             slideContent.style.transform = 'translateY(-50%) translateX(0)';
//         }, 100);
//     }
// }

// // Reset animations cho tất cả slides
// function resetAnimations() {
//     const allSlides = document.querySelectorAll('.swiper-slide');
//     allSlides.forEach(slide => {
//         const content = slide.querySelector('.hero-slide-content');
//         const title = slide.querySelector('.hero-slide-title');
//         const genre = slide.querySelector('.hero-slide-genre');
//         const description = slide.querySelector('.hero-slide-description');
//         const buttons = slide.querySelector('.hero-slide-buttons');

//         if (content) {
//             content.style.opacity = '0';
//             content.style.transform = 'translateY(-50%) translateX(-50px)';
//         }

//         [title, genre, description, buttons].forEach(element => {
//             if (element) {
//                 element.style.opacity = '0';
//                 element.style.transform = 'translateY(30px)';
//             }
//         });
//     });
// }

// // Trigger animations cho slide active
// function triggerSlideAnimations(activeIndex) {
//     const activeSlide = document.querySelectorAll('.swiper-slide')[activeIndex];
//     if (!activeSlide) return;

//     const content = activeSlide.querySelector('.hero-slide-content');
//     const title = activeSlide.querySelector('.hero-slide-title');
//     const genre = activeSlide.querySelector('.hero-slide-genre');
//     const description = activeSlide.querySelector('.hero-slide-description');
//     const buttons = activeSlide.querySelector('.hero-slide-buttons');

//     // Animate content container
//     if (content) {
//         setTimeout(() => {
//             content.style.opacity = '1';
//             content.style.transform = 'translateY(-50%) translateX(0)';
//         }, 200);
//     }

//     // Animate individual elements with delays
//     const elements = [
//         { el: title, delay: 400 },
//         { el: genre, delay: 600 },
//         { el: description, delay: 800 },
//         { el: buttons, delay: 1000 }
//     ];

//     elements.forEach(({ el, delay }) => {
//         if (el) {
//             setTimeout(() => {
//                 el.style.opacity = '1';
//                 el.style.transform = 'translateY(0)';
//             }, delay);
//         }
//     });
// }

// // Thêm custom animations
// function addCustomAnimations() {
//     // Thêm parallax effect cho background images
//     const slides = document.querySelectorAll('.swiper-slide img');
//     slides.forEach(img => {
//         img.style.transition = 'transform 8s ease-out';
//     });

//     // Trigger initial animations
//     setTimeout(() => {
//         triggerSlideAnimations(0);
//     }, 500);
// }

// // Thêm interaction listeners
// function addInteractionListeners(swiper) {
//     // Touch/swipe sensitivity
//     let touchStartX = 0;
//     let touchEndX = 0;

//     const swiperContainer = document.querySelector('.hero-slider-wrapper');

//     swiperContainer.addEventListener('touchstart', (e) => {
//         touchStartX = e.changedTouches[0].screenX;
//     });

//     swiperContainer.addEventListener('touchend', (e) => {
//         touchEndX = e.changedTouches[0].screenX;
//         handleSwipe(swiper, touchStartX, touchEndX);
//     });

//     // Keyboard shortcuts
//     document.addEventListener('keydown', (e) => {
//         if (e.key === 'ArrowLeft') {
//             swiper.slidePrev();
//         } else if (e.key === 'ArrowRight') {
//             swiper.slideNext();
//         } else if (e.key === ' ') {
//             e.preventDefault();
//             toggleAutoplay(swiper);
//         }
//     });
// }

// // Xử lý swipe gestures
// function handleSwipe(swiper, startX, endX) {
//     const threshold = 50;
//     const diff = startX - endX;

//     if (Math.abs(diff) > threshold) {
//         if (diff > 0) {
//             swiper.slideNext();
//         } else {
//             swiper.slidePrev();
//         }
//     }
// }

// // Hover controls
// function addHoverControls(swiper) {
//     const swiperContainer = document.querySelector('.hero-slider-wrapper');

//     swiperContainer.addEventListener('mouseenter', () => {
//         swiper.autoplay.stop();
//     });

//     swiperContainer.addEventListener('mouseleave', () => {
//         swiper.autoplay.start();
//     });
// }

// // Toggle autoplay
// function toggleAutoplay(swiper) {
//     if (swiper.autoplay.running) {
//         swiper.autoplay.stop();
//     } else {
//         swiper.autoplay.start();
//     }
// }

// // Utility functions
// function debounce(func, wait) {
//     let timeout;
//     return function executedFunction(...args) {
//         const later = () => {
//             clearTimeout(timeout);
//             func(...args);
//         };
//         clearTimeout(timeout);
//         timeout = setTimeout(later, wait);
//     };
// }

// // Resize handler
// window.addEventListener('resize', debounce(() => {
//     const swiper = document.querySelector('.hero-slider-wrapper .swiper')?.swiper;
//     if (swiper) {
//         swiper.update();
//     }
// }, 250));

// // Export for use in Angular component if needed
// if (typeof module !== 'undefined' && module.exports) {
//     module.exports = {
//         initializeHeroSlider,
//         handleSlideChange,
//         triggerSlideAnimations
//     };
// }
