import { Component, OnInit, AfterViewInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MoviesService } from '../../services/movies.service';
import { Movies } from '../../models/movies';

// Declare Fancybox
declare var Fancybox: any;

@Component({
  selector: 'app-search',
  templateUrl: './search.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule]
})
export class SearchComponent implements OnInit, AfterViewInit {
  searchQuery: string = '';
  searchResults: Movies[] = [];
  searching: boolean = false;
  error: string = '';
  hasSearched: boolean = false;
  searchKeyword: string = '';

  constructor(private route: ActivatedRoute, private moviesService: MoviesService, private router: Router) {}

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      this.searchQuery = params['query'] || '';
      this.searchKeyword = this.searchQuery;
      if (this.searchQuery) {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        this.onSearch();
      }
    });
  }

  ngAfterViewInit(): void {
    // Initialize FancyBox after view init
    setTimeout(() => this.initializeFancyBox(), 100);
  }

  onSearch() {
    if (!this.searchQuery) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    this.searching = true;
    this.error = '';
    this.hasSearched = false;

    this.moviesService.searchMovies(this.searchQuery).subscribe({
      next: (data: Movies[]) => {
        this.searchResults = Array.isArray(data) ? data : (data as any)?.results || [];
        this.hasSearched = true;
        this.searching = false;
        // Re-initialize FancyBox after new results are loaded
        setTimeout(() => this.initializeFancyBox(), 200);
      },
      error: (err) => {
        this.error = 'Có lỗi xảy ra!';
        this.searching = false;
        this.hasSearched = true;
      }
    });
  }

  // Initialize FancyBox for trailer functionality
  private initializeFancyBox(): void {
    if (typeof Fancybox !== 'undefined') {
      try {
        Fancybox.destroy();
      } catch {}
      Fancybox.bind('[data-fancybox]', {
        width: 640,
        height: 360,
        maxWidth: 720,
        maxHeight: 400,
        Thumbs: false,
        Toolbar: {
          display: ['close'],
        },
        dragToClose: false,
        showClass: 'fancybox-fadeIn',
        hideClass: 'fancybox-fadeOut',
      });
    }
  }

  onSearchKeyPress(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.onSearch();
    }
  }

  // Movie helper methods - updated to match home component
  getMovieId(movie: Movies): number {
    return movie.id || movie._id || 0;
  }

  getMovieSlug(movie: Movies): string {
    return movie.slug || '';
  }

  getMovieTitle(movie: Movies): string {
    return movie.name || 'Chưa có tên';
  }

  getMovieImage(movie: Movies): string {
    return movie.image || movie.poster || 'assets/img/default-movie.jpg';
  }

  getMovieTrailer(movie: Movies): string {
    return movie.trailer || '';
  }

  hasTrailer(movie: Movies): boolean {
    const trailer = movie.trailer;
    return !!(
      trailer &&
      trailer.trim() !== '' &&
      trailer !== 'null' &&
      trailer !== 'undefined'
    );
  }

  // Convert YouTube URL to embed format with autoplay
  getEmbedUrl(url: string): string {
    if (!url || url.trim() === '') return '';

    if (url.includes('youtube.com/watch?v=')) {
      const videoId = url.split('v=')[1]?.split('&')[0];
      return videoId
        ? `https://www.youtube.com/embed/${videoId}?autoplay=1&modestbranding=1`
        : '';
    } else if (url.includes('youtu.be/')) {
      const videoId = url.split('youtu.be/')[1]?.split('?')[0];
      return videoId
        ? `https://www.youtube.com/embed/${videoId}?autoplay=1&modestbranding=1`
        : '';
    } else if (url.includes('youtube.com/embed/')) {
      const separator = url.includes('?') ? '&' : '?';
      return url + separator + 'autoplay=1&modestbranding=1';
    }

    return url;
  }

  // Handle trailer click events
  onTrailerClick(movie: Movies, event: Event): void {
    if (!this.hasTrailer(movie)) {
      event.preventDefault();
      alert('Trailer không khả dụng cho phim này');
    }
  }

  // Phương thức điều hướng đến trang booktickets
  navigateToBookTickets(slug: string): void {
    this.router.navigate(['/booktickets', slug]);
  }
}
