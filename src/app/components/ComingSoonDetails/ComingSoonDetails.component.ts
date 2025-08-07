import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MoviesService } from '../../services/movies.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';

declare var Fancybox: any;

@Component({
  selector: 'app-comingsoon-details',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './ComingSoonDetails.component.html',
  styleUrls: ['./ComingSoonDetails.component.css']
})
export class ComingSoonDetailsComponent implements OnInit {
  movie: any = null;
  loading = true;
  error: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private moviesService: MoviesService,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug');
    if (slug) {
      this.moviesService.getMovieBySlug(slug).subscribe({
        next: (movie) => {
          console.log('Movie trả về:', movie);
          this.movie = movie;
          this.loading = false;
        },
        error: () => {
          this.error = 'Không tìm thấy phim.';
          this.loading = false;
        }
      });
    } else {
      this.error = 'Không tìm thấy phim.';
      this.loading = false;
    }
  }

  getSafeUrl(url: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  getEmbedUrl(url: string): string {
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

  hasTrailer(movie: any): boolean {
    if (!movie) return false;
    const trailer = movie.trailer;
    return !!(
      trailer &&
      trailer.trim() !== '' &&
      trailer !== 'null' &&
      trailer !== 'undefined'
    );
  }

  onTrailerClick(event: Event): void {
    event.preventDefault();
    if (!this.movie || !this.hasTrailer(this.movie)) {
      alert('Trailer không khả dụng cho phim này');
      return;
    }
    const trailerUrl = this.movie.trailer;
    const embedUrl = this.getEmbedUrl(trailerUrl);
    if (typeof Fancybox !== 'undefined') {
      try {
        Fancybox.show([
          {
            src: embedUrl,
            type: 'iframe',
            caption: `Trailer: ${this.movie.name}`,
          },
        ]);
      } catch (error) {
        window.open(trailerUrl, '_blank');
      }
    } else {
      window.open(trailerUrl, '_blank');
    }
  }
}
