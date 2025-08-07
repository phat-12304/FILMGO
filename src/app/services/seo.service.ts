import { Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface SeoData {
  title: string;
  description: string;
  keywords?: string;
  og_image?: string;
  url?: string;
  structuredData?: any;
}

export interface MovieSeoResponse {
  name: string;
  description: string;
  image: string;
  url: string;
  keywords: string;
  structuredData: any;
}


export interface SeoPage {
  id?: number;
  slug: string;
  title: string;
  description: string;
  keywords: string;
  og_image: string;
}

@Injectable({
  providedIn: 'root'
})
export class SeoService {
  private apiUrl = environment.apiUrl;

  constructor(
    private meta: Meta,
    private title: Title,
    private http: HttpClient
  ) {}

  getSeoBySlug(slug: string): Observable<{ error: boolean; data: SeoPage }> {
    return this.http.get<{ error: boolean; data: SeoPage }>(`${this.apiUrl}/api/seo/${slug}`);
  }

  getMovieSeo(movieSlug: string): Observable<MovieSeoResponse> {
    return this.http.get<MovieSeoResponse>(`${this.apiUrl}/api/seo/movie/${movieSlug}`);
  }


  updateSeoTags(seoData: SeoData): void {
    // Set title
    this.title.setTitle(seoData.title);

    // Set basic meta tags
    this.meta.updateTag({ name: 'description', content: seoData.description });
    
    if (seoData.keywords) {
      this.meta.updateTag({ name: 'keywords', content: seoData.keywords });
    }

    // Set Open Graph meta tags
    this.meta.updateTag({ property: 'og:title', content: seoData.title });
    this.meta.updateTag({ property: 'og:description', content: seoData.description });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    
    if (seoData.url) {
      this.meta.updateTag({ property: 'og:url', content: seoData.url });
    }
    
    if (seoData.og_image) {
      this.meta.updateTag({ property: 'og:image', content: seoData.og_image });
    }

    // Set Twitter Card meta tags
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:title', content: seoData.title });
    this.meta.updateTag({ name: 'twitter:description', content: seoData.description });
    
    if (seoData.og_image) {
      this.meta.updateTag({ name: 'twitter:image', content: seoData.og_image });
    }

    // Add structured data if available
    if (seoData.structuredData) {
      this.addStructuredData(seoData.structuredData);
    }
  }

  private addStructuredData(data: any): void {
    // Remove existing structured data
    const existingScript = document.querySelector('script[type="application/ld+json"]');
    if (existingScript) {
      existingScript.remove();
    }

    // Add new structured data
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  }

  setDefaultSeo(): void {
    const defaultSeo: SeoData = {
      title: 'FilmGo - Trang chủ xem phim trực tuyến',
      description: 'FilmGo - nền tảng xem phim chất lượng cao, đặt vé online tiện lợi, cập nhật phim mới liên tục.',
      keywords: 'FilmGo, xem phim, đặt vé, lịch chiếu, phim hot, phim mới',
      url: typeof window !== 'undefined' ? window.location.href : ''
    };
    this.updateSeoTags(defaultSeo);
  }

  setPageSeo(slug: string, fallbackData?: Partial<SeoData>): void {
    // Set fallback immediately for SSR
    const fallbackSeoData = this.getFallbackSeoData(slug, fallbackData);
    this.updateSeoTags(fallbackSeoData);

    // Then try to get real data from API
    this.getSeoBySlug(slug).subscribe({
      next: (response) => {
        if (!response.error && response.data) {
          const seoData: SeoData = {
            title: response.data.title,
            description: response.data.description,
            keywords: response.data.keywords,
            og_image: response.data.og_image,
            url: typeof window !== 'undefined' ? window.location.href : ''
          };
          this.updateSeoTags(seoData);
        }
      },
      error: () => {
        // Already have fallback set, do nothing
      }
    });
  }

  private getFallbackSeoData(slug: string, fallbackData?: Partial<SeoData>): SeoData {
    const fallbackMap: { [key: string]: SeoData } = {
      'home': {
        title: 'FilmGo - Trang chủ xem phim trực tuyến',
        description: 'FilmGo - nền tảng xem phim chất lượng cao, đặt vé online tiện lợi, cập nhật phim mới liên tục.',
        keywords: 'FilmGo, xem phim, đặt vé, lịch chiếu, phim hot, phim mới',
        url: typeof window !== 'undefined' ? window.location.href : ''
      },
      'movie': {
        title: 'Trang phim - Danh sách phim chiếu rạp | FilmGo',
        description: 'Khám phá các bộ phim hot đang chiếu và sắp chiếu tại FilmGo.',
        keywords: 'phim chiếu rạp, danh sách phim, phim hot, phim mới',
        url: typeof window !== 'undefined' ? window.location.href : ''
      },
      'promo': {
        title: 'Khuyến mãi hot tại FilmGo - Ưu đãi vé xem phim',
        description: 'Xem ngay các chương trình khuyến mãi hấp dẫn dành cho bạn tại FilmGo.',
        keywords: 'khuyến mãi phim, ưu đãi vé, giảm giá vé xem phim',
        url: typeof window !== 'undefined' ? window.location.href : ''
      },
      'about': {
        title: 'Về FilmGo - Giới thiệu nền tảng đặt vé phim hiện đại',
        description: 'FilmGo là nền tảng đặt vé xem phim trực tuyến hiện đại, nhanh chóng, thân thiện.',
        keywords: 'giới thiệu FilmGo, nền tảng phim, đặt vé trực tuyến',
        url: typeof window !== 'undefined' ? window.location.href : ''
      },
      'schedule': {
        title: 'Lịch chiếu phim mới nhất - FilmGo',
        description: 'Cập nhật lịch chiếu phim nhanh chóng tại FilmGo.',
        keywords: 'lịch chiếu phim, phim đang chiếu, phim sắp chiếu',
        url: typeof window !== 'undefined' ? window.location.href : ''
      },
      'booking': {
        title: 'Đặt vé xem phim online - FilmGo',
        description: 'Đặt vé xem phim nhanh chóng, tiện lợi, chọn ghế yêu thích tại FilmGo.',
        keywords: 'đặt vé phim, mua vé phim online, chọn ghế xem phim',
        url: typeof window !== 'undefined' ? window.location.href : ''
      }
    };

    if (fallbackData) {
      return {
        title: fallbackData.title || fallbackMap[slug]?.title || 'FilmGo',
        description: fallbackData.description || fallbackMap[slug]?.description || 'FilmGo - nền tảng xem phim chất lượng cao',
        keywords: fallbackData.keywords || fallbackMap[slug]?.keywords,
        og_image: fallbackData.og_image,
        url: typeof window !== 'undefined' ? window.location.href : ''
      };
    }

    return fallbackMap[slug] || {
      title: 'FilmGo',
      description: 'FilmGo - nền tảng xem phim chất lượng cao',
      url: typeof window !== 'undefined' ? window.location.href : ''
    };
  }

  setMovieSeo(movieSlug: string): void {
    // Set fallback SEO first
    const fallbackSeo: SeoData = {
      title: `Đặt vé xem phim ${movieSlug} - FilmGo`,
      description: `Đặt vé xem phim ${movieSlug} online nhanh chóng, tiện lợi tại FilmGO. Chọn ghế yêu thích, thanh toán an toàn.`,
      keywords: `đặt vé phim, ${movieSlug}, mua vé phim online, FilmGo, booking, cinema`,
      url: typeof window !== 'undefined' ? window.location.href : ''
    };
    this.updateSeoTags(fallbackSeo);

    // Gọi API để lấy SEO thật từ movie
    this.getMovieSeo(movieSlug).subscribe({
      next: (seoData) => {
        console.log('🎬 Movie SEO API Response:', seoData);
        // Map BE response to SeoData format
        const movieSeoData: SeoData = {
          title: seoData.name || fallbackSeo.title,
          description: seoData.description || fallbackSeo.description,
          keywords: seoData.keywords || fallbackSeo.keywords,
          og_image: seoData.image,
          url: typeof window !== 'undefined' ? window.location.href : '',
          structuredData: seoData.structuredData
        };
        console.log('🎯 Mapped SEO Data:', movieSeoData);
        this.updateSeoTags(movieSeoData);
      },
      error: () => {
        // Keep fallback SEO
        console.log('Movie SEO API failed, using fallback');
      }
    });
  }

}