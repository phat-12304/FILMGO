// // slider.js - Tích hợp tất cả sliders cho Angular

// // Đợi DOM và Angular render xong
// document.addEventListener('DOMContentLoaded', function() {
//   setTimeout(function() {
//     initializeSliders();
//   }, 500);
// });

// // Lắng nghe sự kiện khi Angular route thay đổi
// window.addEventListener('load', function() {
//   setTimeout(function() {
//     initializeSliders();
//   }, 500);
// });

// // Lắng nghe custom event từ Angular component
// window.addEventListener('moviesDataLoaded', function() {
//   setTimeout(function() {
//     reinitializeSliders();
//   }, 300);
// });


// function reinitializeSliders() {
//   console.log('Reinitializing sliders after data load...');

//   // Destroy existing sliders first
//   destroyExistingSliders();

//   // Reinitialize after short delay
//   setTimeout(function() {
//     initializeSlickSliders();
//   }, 100);
// }

// function initializeHeroSwiper() {
//   // Kiểm tra xem Swiper đã được load chưa
//   if (typeof Swiper === 'undefined') {
//     console.error('Swiper not loaded');
//     return;
//   }

//   // Kiểm tra element có tồn tại không
//   if (!document.querySelector('.hero-swiper')) {
//     console.log('Hero swiper element not found, retrying...');
//     setTimeout(initializeHeroSwiper, 1000);
//     return;
//   }

//   // Initialize hero slider
//   const heroSwiper = new Swiper(".hero-swiper", {
//     slidesPerView: 1.5,
//     spaceBetween: 30,
//     centeredSlides: true,
//     loop: true,
//     navigation: {
//       nextEl: ".swiper-button-next",
//       prevEl: ".swiper-button-prev"
//     },
//     effect: 'slide',
//     speed: 800,
//     autoplay: {
//       delay: 3000,
//       disableOnInteraction: false,
//     },
//     breakpoints: {
//       320: {
//         slidesPerView: 1.2,
//         spaceBetween: 20
//       },
//       768: {
//         slidesPerView: 1.5,
//         spaceBetween: 30
//       }
//     }
//   });

//   console.log('Hero Swiper initialized');
// }

// function initializeSlickSliders() {
//   // Kiểm tra jQuery có được load chưa
//   if (typeof $ === 'undefined') {
//     console.error('jQuery not loaded');
//     return;
//   }

//   $(document).ready(function() {
//     // 1. Slider PHIM ĐANG CHIẾU
//     if ($('.now-showing-slider').length > 0 && !$('.now-showing-slider').hasClass('slick-initialized')) {
//       $('.now-showing-slider').slick({
//         slidesToShow: 4,
//         slidesToScroll: 1,
//         arrows: false,
//         dots: false,
//         infinite: true,
//         responsive: [
//           {
//             breakpoint: 1024,
//             settings: { slidesToShow: 3 }
//           },
//           {
//             breakpoint: 768,
//             settings: { slidesToShow: 2 }
//           },
//           {
//             breakpoint: 480,
//             settings: { slidesToShow: 1 }
//           }
//         ]
//       });

//       // Custom navigation for now showing slider
//       $('#nowNextBtn').off('click').on('click', function() {
//         $('.now-showing-slider').slick('slickNext');
//       });

//       $('#nowPrevBtn').off('click').on('click', function() {
//         $('.now-showing-slider').slick('slickPrev');
//       });

//       console.log('Now showing slider initialized');
//     }

//     // 2. Slider PHIM SẮP CHIẾU
//     if ($('.coming-soon-slider').length > 0 && !$('.coming-soon-slider').hasClass('slick-initialized')) {
//       $('.coming-soon-slider').slick({
//         slidesToShow: 4,
//         slidesToScroll: 1,
//         arrows: false,
//         dots: false,
//         infinite: true,
//         responsive: [
//           {
//             breakpoint: 1024,
//             settings: { slidesToShow: 3 }
//           },
//           {
//             breakpoint: 768,
//             settings: { slidesToShow: 2 }
//           },
//           {
//             breakpoint: 480,
//             settings: { slidesToShow: 1 }
//           }
//         ]
//       });

//       // Custom navigation for coming soon slider
//       $('#comingNextBtn').off('click').on('click', function() {
//         $('.coming-soon-slider').slick('slickNext');
//       });

//       $('#comingPrevBtn').off('click').on('click', function() {
//         $('.coming-soon-slider').slick('slickPrev');
//       });

//       console.log('Coming soon slider initialized');
//     }

//     // 3. Slider KHUYẾN MÃI
//     if ($('.coming-soon-sliders').length > 0 && !$('.coming-soon-sliders').hasClass('slick-initialized')) {
//       $('.coming-soon-sliders').slick({
//         slidesToShow: 3,
//         slidesToScroll: 1,
//         infinite: false,
//         arrows: false,
//         dots: false,
//         responsive: [
//           {
//             breakpoint: 1024,
//             settings: { slidesToShow: 2 }
//           },
//           {
//             breakpoint: 768,
//             settings: { slidesToShow: 1 }
//           }
//         ]
//       });

//       // Custom navigation for promotion slider
//       $('#NextBtns').off('click').on('click', function() {
//         $('.coming-soon-sliders').slick('slickNext');
//       });

//       $('#PrevBtns').off('click').on('click', function() {
//         $('.coming-soon-sliders').slick('slickPrev');
//       });

//       console.log('Promotion slider initialized');
//     }
//   });
// }

// function destroyExistingSliders() {
//   if (typeof $ !== 'undefined') {
//     // Destroy existing slick sliders
//     if ($('.now-showing-slider').hasClass('slick-initialized')) {
//       $('.now-showing-slider').slick('unslick');
//     }
//     if ($('.coming-soon-slider').hasClass('slick-initialized')) {
//       $('.coming-soon-slider').slick('unslick');
//     }
//     if ($('.coming-soon-sliders').hasClass('slick-initialized')) {
//       $('.coming-soon-sliders').slick('unslick');
//     }

//     console.log('Existing sliders destroyed');
//   }
// }

// // Global function để có thể gọi từ Angular
// window.initializeSliders = initializeSliders;
// window.reinitializeSliders = reinitializeSliders;
