import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ShowtimesService } from '../../services/showtimes.service';
import { ActorsService } from '../../services/actors.service';
import { MovieTypesService } from '../../services/movie-types.service';
import { DirectorsService } from '../../services/directors.service';
import { NationsService } from '../../services/nations.service';
import { SeoService } from '../../services/seo.service';
import { MoviesService } from '../../services/movies.service';
@Component({
  selector: 'app-showschedule',
  templateUrl: './showschedule.component.html',
  styleUrls: ['./showschedule.component.css'],
  standalone: true,
  imports: [CommonModule],
})
export class ShowscheduleComponent implements OnInit {
  days: string[] = [];
  movies: { id: number; name: string }[] = [];
  selectedDay = '';
  isMovieDropdownOpen = false;
  selectedMovieName: string = '';
  selectedMovie: any = null;
  showtimes: any[] = [];
  moviesWithShowtimes: any[] = []; // Mảng mới để nhóm phim với suất chiếu
  loading = false;
  isDayDropdownOpen = false;
  selectedDayName: string = '';
  genres: string[] = [];
  selectedGenre: string = '';
  isGenreDropdownOpen = false;

  directors: string[] = [];
  selectedDirector: string = '';
  isDirectorDropdownOpen = false;

  actors: string[] = [];
  selectedActor: string = '';
  isActorDropdownOpen = false;

  countries: string[] = [];
  selectedCountry: string = '';
  isCountryDropdownOpen = false;
  error: string = ''; // Thêm biến để theo dõi lỗi
  loadingMovies = false; // Thêm loading state cho movies

  constructor(
    private showtimesService: ShowtimesService,
    private http: HttpClient,
    private router: Router,
    private actorsService: ActorsService,
    private movieTypesService: MovieTypesService,
    private directorsService: DirectorsService,
    private nationsService: NationsService,
    private seoService: SeoService,
    private moviesService: MoviesService
  ) {
    console.log('ShowscheduleComponent constructor called');
  }

  ngOnInit() {
    this.generateDays();
    this.selectedDay = this.days[0];
    this.selectedDayName = this.days[0];
    this.fetchMovies();
    this.fetchShowtimesToday();
    // Đã xóa các dòng fetchActors, fetchGenres, fetchDirectors, fetchCountries
  }

  generateDays() {
    this.days = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      this.days.push(d.toISOString().slice(0, 10));
    }
    console.log('Generated days:', this.days);
  }

  fetchMovies() {
    this.loadingMovies = true;
    this.moviesService.getNowShowingMovies().subscribe({
      next: (movies) => {
        this.movies = movies.map((m: any) => ({
          id: m.id,
          name: m.title ? m.title : m.name ? m.name : 'Không rõ tên',
        }));
        console.log('Movies:', this.movies);
        this.loadingMovies = false;
      },
      error: (error) => {
        console.error('Error fetching movies:', error);
        this.movies = [];
        this.loadingMovies = false;
      }
    });
  }

  onDayChange(event: any) {
    const day = event.target.value;
    if (day && this.days.includes(day)) {
      this.selectedDay = day;
      this.showtimes = [];
      this.moviesWithShowtimes = [];
      this.fetchShowtimes();
    }
  }

  onMovieChange(event: any) {
    const movieId = +event.target.value;
    if (movieId && this.movies.some(m => m.id === movieId)) {
      this.selectedMovie = movieId;
      this.fetchShowtimes();
    }
  }

  selectMovie(movie: any) {
    if (movie && movie.id) {
      this.selectedMovie = movie.id;
      this.selectedMovieName = movie.name;
      this.isMovieDropdownOpen = false;
      this.onMovieChange({ target: { value: movie.id } });
    }
  }

  // Hàm mới để nhóm suất chiếu theo phim
  groupShowtimesByMovie(showtimes: any[]): any[] {
    if (!Array.isArray(showtimes) || showtimes.length === 0) {
      console.log('No showtimes to group');
      return [];
    }

    console.log('Grouping showtimes:', showtimes);
    const grouped: { [key: string]: any } = {};

    showtimes.forEach((showtime, index) => {
      if (!showtime) {
        console.warn(`Invalid showtime at index ${index}:`, showtime);
        return;
      }

      console.log(`Processing showtime ${index}:`, showtime);

      // Xử lý các trường hợp khác nhau của dữ liệu API
      let movieId, movieName, movieImage;

      if (showtime.movie_id) {
        movieId = showtime.movie_id;
      } else if (showtime.movie && typeof showtime.movie === 'object' && showtime.movie.id) {
        movieId = showtime.movie.id;
      } else if (showtime.id_movie) {
        movieId = showtime.id_movie;
      } else {
        // Nếu không có ID, sử dụng tên phim làm key
        movieId = showtime.movie || 'unknown';
      }

      if (showtime.movie && typeof showtime.movie === 'object') {
        movieName = showtime.movie.name || showtime.movie.title || 'Không rõ tên';
        movieImage = showtime.movie.image || showtime.movie.poster;
        // Thêm slug từ movie object
        showtime.movie_slug = showtime.movie.slug;
        } else if (typeof showtime.movie === 'string') {
        movieName = showtime.movie;
        movieImage = showtime.image;
      } else {
        movieName = 'Không rõ tên';
        movieImage = showtime.image;
      }

      console.log(`Movie info - ID: ${movieId}, Name: ${movieName}, Image: ${movieImage}`);

      if (!grouped[movieId]) {
        grouped[movieId] = {
          movieId: movieId,
          movieName: movieName,
          movieImage: movieImage,
          showtimes: []
        };
      }

      grouped[movieId].showtimes.push(showtime);
    });

    const result = Object.values(grouped);
    console.log('Final grouped result:', result);
    return result;
  }

  // Hàm mới để lấy thông tin phim đầy đủ
  async enrichMovieInfo() {
    if (!Array.isArray(this.moviesWithShowtimes) || this.moviesWithShowtimes.length === 0) {
      console.log('No movies to enrich');
      return;
    }

    console.log('Enriching movie info for', this.moviesWithShowtimes.length, 'movies');

    for (let movieGroup of this.moviesWithShowtimes) {
      if (!movieGroup || !movieGroup.movieId) {
        console.warn('Invalid movie group:', movieGroup);
        continue;
      }

      if (!movieGroup.movieImage || movieGroup.movieImage === 'unknown') {
        // Nếu không có thông tin phim đầy đủ, lấy từ API movies
        try {
          const movieInfo = await this.http.get<any>(`${environment.apiUrl}/api/movies/${movieGroup.movieId}`).toPromise();
          if (movieInfo && movieInfo.data) {
            movieGroup.movieName = movieInfo.data.name || movieInfo.data.title || movieGroup.movieName;
            movieGroup.movieImage = movieInfo.data.image || movieInfo.data.poster || movieGroup.movieImage;
            // Thêm slug vào movie group
            movieGroup.movieSlug = movieInfo.data.slug;
            // Cập nhật slug cho tất cả showtimes trong group này
            if (movieGroup.showtimes) {
              movieGroup.showtimes.forEach((showtime: any) => {
                showtime.movie_slug = movieInfo.data.slug;
              });
            }
            console.log('Enriched movie info:', movieGroup.movieName, 'with slug:', movieInfo.data.slug);
          }
        } catch (error) {
          console.error('Error fetching movie info for ID', movieGroup.movieId, ':', error);
        }
      }
    }
  }

  fetchShowtimes() {
    this.loading = true;
    this.error = '';
    const body: any = { date: this.selectedDay };
    if (this.selectedMovie) body.id_movie = this.selectedMovie;
    if (this.selectedGenre) body.genre = this.selectedGenre;
    if (this.selectedDirector) body.director = this.selectedDirector;
    if (this.selectedActor) body.actor = this.selectedActor;
    if (this.selectedCountry) body.nation = this.selectedCountry;

    console.log('Fetching showtimes with body:', body);

    this.http.post<any>(`${environment.apiUrl}/api/showtimes/search`, body).subscribe({
      next: async (res) => {
        console.log('Showtimes response:', res);
        this.showtimes = res.data || [];
        this.moviesWithShowtimes = this.groupShowtimesByMovie(this.showtimes);

        // Lấy thông tin phim đầy đủ nếu cần
        await this.enrichMovieInfo();

        this.loading = false;
      },
      error: (error) => {
        console.error('Error fetching showtimes:', error);
        this.error = 'Không thể tải dữ liệu. Vui lòng thử lại sau.';
        this.showtimes = [];
        this.moviesWithShowtimes = [];
        this.loading = false;
      }
    });
  }

  goToBookTickets(st: any) {
    if (st && st.id) {
      // Sử dụng slug thay vì ID cho movie
      const movieSlug = st.movie_slug || st.movie?.slug || st.slug;
      const movieId = st.movie_id || st.id_movie;

      this.router.navigate(['/booktickets', movieSlug], {
        queryParams: {
          showtime_id: st.id,
          movie_id: movieId,
          movie_slug: movieSlug, // Thêm slug vào query params
          room: st.room,
          start_time: st.start_time,
          date: this.selectedDay
        }
      });
    }
  }

  goToMovieList() {
    this.router.navigate(['/movie-list'], {
      queryParams: {
        date: this.selectedDay
      }
    });
  }

  selectDay(day: string) {
    if (day && this.days.includes(day)) {
      this.selectedDay = day;
      this.selectedDayName = day;
      this.isDayDropdownOpen = false;
      this.onDayChange({ target: { value: day } });
    }
  }

  fetchShowtimesToday() {
    this.loading = true;
    this.error = '';
    console.log('Fetching showtimes for today...');
    this.showtimesService.getShowtimesToday().subscribe({
      next: async (res) => {
        console.log('API showtimes today response:', res);
        this.showtimes = res.data || [];
        console.log('Showtimes data:', this.showtimes);
        this.moviesWithShowtimes = this.groupShowtimesByMovie(this.showtimes);
        console.log('Grouped movies:', this.moviesWithShowtimes);

        // Lấy thông tin phim đầy đủ nếu cần
        await this.enrichMovieInfo();

        this.loading = false;
      },
      error: (error) => {
        console.error('Error fetching showtimes today:', error);
        this.error = 'Không thể tải dữ liệu. Vui lòng thử lại sau.';
        this.showtimes = [];
        this.moviesWithShowtimes = [];
        this.loading = false;
      },
    });
  }

  // Hàm xử lý lỗi khi load ảnh
  onImageError(event: any) {
    const target = event.target as HTMLImageElement;
    if (target) {
      console.log('Image load error, setting fallback image');
      target.src = 'assets/img/watching.png';
    }
  }

  // Hàm reset tất cả filter
  resetFilters() {
    console.log('Resetting all filters');
    this.selectedMovie = null;
    this.selectedMovieName = '';
    this.selectedGenre = '';
    this.selectedDirector = '';
    this.selectedActor = '';
    this.selectedCountry = '';
    this.isMovieDropdownOpen = false;
    this.isGenreDropdownOpen = false;
    this.isDirectorDropdownOpen = false;
    this.isActorDropdownOpen = false;
    this.isCountryDropdownOpen = false;
    this.fetchShowtimes();
  }

  // Hàm kiểm tra xem có filter nào đang được áp dụng không
  hasActiveFilters(): boolean {
    const hasFilters = !!(this.selectedMovie || this.selectedGenre || this.selectedDirector || this.selectedActor || this.selectedCountry);
    console.log('Active filters check:', {
      selectedMovie: this.selectedMovie,
      selectedGenre: this.selectedGenre,
      selectedDirector: this.selectedDirector,
      selectedActor: this.selectedActor,
      selectedCountry: this.selectedCountry,
      hasFilters
    });
    return hasFilters;
  }

  // Hàm đóng tất cả dropdown
  closeAllDropdowns() {
    this.isDayDropdownOpen = false;
    this.isMovieDropdownOpen = false;
    this.isGenreDropdownOpen = false;
    this.isDirectorDropdownOpen = false;
    this.isActorDropdownOpen = false;
    this.isCountryDropdownOpen = false;
  }
}
