import { CommonModule } from '@angular/common';
import { Component, OnInit, ChangeDetectorRef, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { MoviesService } from '../../../../services/movies.service';
import { DirectorsService } from '../../../../services/directors.service';
import { NationsService } from '../../../../services/nations.service';
import { MovieTypesService } from '../../../../services/movie-types.service';
import { ActorsService } from '../../../../services/actors.service';
import { Movies } from '../../../../models/movies';
import { Director } from '../../../../models/directors';
import { Nation } from '../../../../models/nations';
import { MovieType } from '../../../../models/movie-types';
import { Actor } from '../../../../models/actors';
import { NgSelectModule } from '@ng-select/ng-select';

declare const Fancybox: any;

@Component({
  selector: 'app-Movies-edit',
  standalone: true,
  templateUrl: './Movies-edit.component.html',
  styleUrls: ['./Movies-edit.component.css'],
  imports: [RouterModule, ReactiveFormsModule, CommonModule, NgSelectModule]
})
export class MoviesEditComponent implements OnInit, AfterViewInit {
  @ViewChild('timeInput') timeInput!: ElementRef;

  moviesForm!: FormGroup;
  showDebug = false;
  selectedFiles: { [key: string]: File } = {};
  isSubmitting = false;
  isLoading = true;
  movieId: number = 0;
  currentMovie: Movies | null = null;

  // Toast notification states
  updateSuccess: string | null = null;
  error: string | null = null;

  directors: Director[] = [];
  isLoadingDirectors = false;
  directorsError = '';

  nations: Nation[] = [];
  isLoadingNations = false;
  nationsError = '';

  movieTypes: MovieType[] = [];
  isLoadingMovieTypes = false;
  movieTypesError = '';

  actors: Actor[] = [];
  isLoadingActors = false;
  actorsError = '';

  constructor(
    private cdr: ChangeDetectorRef,
    private router: Router,
    private route: ActivatedRoute,
    private moviesService: MoviesService,
    private directorsService: DirectorsService,
    private nationsService: NationsService,
    private movieTypesService: MovieTypesService,
    private actorsService: ActorsService
  ) {
    this.moviesForm = new FormGroup({
      'name': new FormControl('', [Validators.required]),
      'image': new FormControl(''),
      'poster': new FormControl(''),
      'description': new FormControl('', [Validators.required]),
      'trailer': new FormControl('', [Validators.required]),
      'duration': new FormControl('', [
        Validators.required,
        Validators.pattern(/^([0-1][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/)
      ]),
      'minimum_age': new FormControl('', [Validators.required]),
      'id_director': new FormControl(0, [Validators.required]),
      'id_nation': new FormControl(0, [Validators.required]),
      'actors': new FormControl([], [Validators.required]),
      'movie_types': new FormControl([], [Validators.required])
    });

    // Subscribe to duration changes
    this.moviesForm.get('duration')?.valueChanges.subscribe(value => {
      if (value) {
        const formattedTime = this.formatTimeInput(value);
        if (formattedTime !== value) {
          this.moviesForm.patchValue({ duration: formattedTime }, { emitEvent: false });
        }
      }
    });
  }

  ngOnInit() {
    // Lấy ID từ đường dẫn URL
    this.route.params.subscribe(params => {
      this.movieId = +params['id'];
      if (this.movieId) {
        // Load tất cả dữ liệu cần thiết trước, sau đó mới load movie data
        this.loadAllRequiredData();
      } else {
        console.error('⚠️ Không tìm thấy ID phim trong URL');
        this.router.navigate(['/admin/movies-list']);
      }
    });
  }

  ngAfterViewInit() {
    // Initialize Fancybox
    Fancybox.bind('[data-fancybox="movie-image"]', {
      // Custom options for image gallery
      animated: true,
      showClass: "fancybox-fadeIn",
      hideClass: "fancybox-fadeOut",
      dragToClose: false,
      closeButton: "top",
      Thumbs: false,
      Toolbar: {
        display: {
          left: [],
          middle: [],
          right: ["close"],
        },
      },
    });

    Fancybox.bind('[data-fancybox="movie-poster"]', {
      // Custom options for poster gallery
      animated: true,
      showClass: "fancybox-fadeIn",
      hideClass: "fancybox-fadeOut",
      dragToClose: false,
      closeButton: "top",
      Thumbs: false,
      Toolbar: {
        display: {
          left: [],
          middle: [],
          right: ["close"],
        },
      },
    });
  }

  loadAllRequiredData() {
    console.log('🔄 Bắt đầu load tất cả dữ liệu cần thiết...');

    // Sử dụng Promise.all để đảm bảo tất cả API đều load xong
    const loadPromises = [
      this.loadDirectorsPromise(),
      this.loadNationsPromise(),
      this.loadMovieTypesPromise(),
      this.loadActorsPromise()
    ];

    Promise.all(loadPromises)
      .then(() => {
        console.log('🎉 Tất cả dữ liệu đã được load thành công!');
        console.log('📊 Loaded data summary:');
        console.log('👥 Directors:', this.directors.length);
        console.log('🌍 Nations:', this.nations.length);
        console.log('🎭 Movie Types:', this.movieTypes.length);
        console.log('👤 Actors:', this.actors.length);

        // Bây giờ mới load movie data
        this.loadMovieData();
      })
      .catch(error => {
        console.error('❌ Có lỗi khi load dữ liệu:', error);
        this.error = 'Có lỗi xảy ra khi tải dữ liệu. Vui lòng thử lại.';
      });
  }

  loadDirectorsPromise(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.isLoadingDirectors = true;
      this.directorsError = '';
      console.log('🎬 Bắt đầu tải danh sách đạo diễn...');

      this.directorsService.getAllDirectors().subscribe({
        next: (directors: Director[]) => {
          this.directors = directors;
          this.isLoadingDirectors = false;
          console.log('✅ Đã tải thành công', directors.length, 'đạo diễn');
          resolve();
        },
        error: (error: any) => {
          this.directorsError = error.message || 'Có lỗi xảy ra khi tải danh sách đạo diễn';
          this.isLoadingDirectors = false;
          console.error('❌ Lỗi khi tải danh sách đạo diễn:', error);
          reject(error);
        }
      });
    });
  }

  loadNationsPromise(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.isLoadingNations = true;
      this.nationsError = '';
      console.log('🌍 Bắt đầu tải danh sách quốc gia...');

      this.nationsService.getAllNations().subscribe({
        next: (nations) => {
          this.nations = nations;
          this.isLoadingNations = false;
          console.log('✅ Đã tải thành công', nations.length, 'quốc gia');
          resolve();
        },
        error: (error) => {
          this.nationsError = error.message || 'Có lỗi xảy ra khi tải danh sách quốc gia';
          this.isLoadingNations = false;
          console.error('❌ Lỗi khi tải danh sách quốc gia:', error);
          reject(error);
        }
      });
    });
  }

  loadMovieTypesPromise(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.isLoadingMovieTypes = true;
      this.movieTypesError = '';
      console.log('🎭 Bắt đầu tải danh sách loại phim...');

      this.movieTypesService.getAllMovieTypes().subscribe({
        next: (movieTypes: MovieType[]) => {
          this.movieTypes = movieTypes;
          this.isLoadingMovieTypes = false;
          console.log('✅ Đã tải thành công', movieTypes.length, 'loại phim');
          resolve();
        },
        error: (error: any) => {
          this.movieTypesError = error.message || 'Có lỗi xảy ra khi tải danh sách loại phim';
          this.isLoadingMovieTypes = false;
          console.error('❌ Lỗi khi tải danh sách loại phim:', error);
          reject(error);
        }
      });
    });
  }

  loadActorsPromise(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.isLoadingActors = true;
      this.actorsError = '';
      console.log('👤 Bắt đầu tải danh sách diễn viên...');

      this.actorsService.getAllActors().subscribe({
        next: (actors: Actor[]) => {
          this.actors = actors;
          this.isLoadingActors = false;
          console.log('✅ Đã tải thành công', actors.length, 'diễn viên');
          resolve();
        },
        error: (error: any) => {
          this.actorsError = error.message || 'Có lỗi xảy ra khi tải danh sách diễn viên';
          this.isLoadingActors = false;
          console.error('❌ Lỗi khi tải danh sách diễn viên:', error);
          reject(error);
        }
      });
    });
  }

  loadMovieData() {
    this.isLoading = true;
    console.log('📥 Bắt đầu tải thông tin phim với ID:', this.movieId);

    this.moviesService.getMovieById(this.movieId).subscribe({
      next: (movie) => {
        this.currentMovie = movie;
        this.fillForm(movie);
        this.isLoading = false;
        console.log('✅ Đã tải thành công thông tin phim:', movie.name);
      },
      error: (error) => {
        console.error('❌ Lỗi khi tải thông tin phim:', error);
        alert('Có lỗi xảy ra khi tải thông tin phim!');
        this.router.navigate(['/admin/movies-list']);
      }
    });
  }

  fillForm(movie: Movies) {
    console.log('📝 Đang điền dữ liệu vào form...');
    console.log('🎬 Movie data FULL OBJECT:', movie);
    console.log('🔍 Movie.options specifically:', movie.options);
    console.log('🔍 Movie.options type:', typeof movie.options);
    console.log('🔍 Movie.options JSON.stringify:', JSON.stringify(movie.options));

    console.log('🎬 Movie data:', {
      name: movie.name,
      image: movie.image ? 'HAS IMAGE' : 'NO IMAGE',
      poster: movie.poster ? 'HAS POSTER' : 'NO POSTER',
      options: movie.options ? 'HAS OPTIONS' : 'NO OPTIONS'
    });

    console.log('📊 Available data for selection:');
    console.log('👥 Loaded actors:', this.actors.length);
    console.log('🎭 Loaded movie types:', this.movieTypes.length);

    // Xử lý options để lấy actors và movie_types
    let selectedActors: number[] = [];
    let selectedMovieTypes: number[] = [];

    console.log('🔍 Checking options field...');
    console.log('🔍 movie.options exists?', !!movie.options);
    console.log('🔍 movie.options truthy?', movie.options ? true : false);

    if (movie.options) {
      console.log('✅ Options field exists, trying to parse...');
      try {
        const options = typeof movie.options === 'string' ? JSON.parse(movie.options) : movie.options;
        console.log('🔍 Parsed options:', options);
        console.log('🔍 Parsed options type:', typeof options);
        console.log('🔍 Parsed options keys:', Object.keys(options));

        if (options.actors && Array.isArray(options.actors)) {
          selectedActors = options.actors.map((actor: any) => actor.id);
          console.log('👥 Selected actors IDs from options:', selectedActors);

          // Verify actors exist in loaded data
          selectedActors.forEach(actorId => {
            const found = this.actors.find(a => a.id === actorId);
            console.log(`👤 Actor ${actorId}:`, found ? `Found - ${found.name}` : 'NOT FOUND');
          });
        } else {
          console.log('❌ No actors array found in options');
        }

        if (options.types && Array.isArray(options.types)) {
          selectedMovieTypes = options.types.map((type: any) => type.id);
          console.log('🎭 Selected movie types IDs from options:', selectedMovieTypes);

          // Verify movie types exist in loaded data
          selectedMovieTypes.forEach(typeId => {
            const found = this.movieTypes.find(mt => mt.id === typeId);
            console.log(`🎬 Movie type ${typeId}:`, found ? `Found - ${found.name}` : 'NOT FOUND');
          });
        } else {
          console.log('❌ No types array found in options');
        }
      } catch (error) {
        console.error('❌ Error parsing options:', error);
        console.error('❌ Raw options data:', movie.options);
      }
    } else {
      console.log('📋 No options found, checking direct movie_types and actors arrays...');
      console.log('🔍 All movie fields:', Object.keys(movie));

      // Check for direct movie_types array
      if ((movie as any).movie_types && Array.isArray((movie as any).movie_types)) {
        console.log('✅ Found direct movie_types array:', (movie as any).movie_types);
        selectedMovieTypes = (movie as any).movie_types.map((type: any) => type.id || type);
        console.log('🎭 Selected movie types IDs from direct array:', selectedMovieTypes);
      } else {
        console.log('❌ No direct movie_types array found');
      }

      // Check for direct actors array
      if ((movie as any).actors && Array.isArray((movie as any).actors)) {
        console.log('✅ Found direct actors array:', (movie as any).actors);
        selectedActors = (movie as any).actors.map((actor: any) => actor.id || actor);
        console.log('👥 Selected actors IDs from direct array:', selectedActors);
      } else {
        console.log('❌ No direct actors array found');
      }
    }

    console.log('📝 Setting form values...');
    this.moviesForm.patchValue({
      name: movie.name || '',
      description: movie.description || '',
      trailer: movie.trailer || '',
      duration: movie.duration || '',
      minimum_age: movie.minimum_age || 0,
      id_director: movie.id_director || 0,
      id_nation: movie.id_nation || 0,
      actors: selectedActors,
      movie_types: selectedMovieTypes
    });

    // Thiết lập URL ảnh hiện có - QUAN TRỌNG: Không set khi edit để tránh conflict
    // Chỉ hiển thị URL cũ trong trường hợp xem, không set vào form control để user có thể chọn file mới
    console.log('🖼️ Image URL từ DB:', movie.image);
    console.log('🎬 Poster URL từ DB:', movie.poster);

    // Reset form controls để tránh confusion
    this.moviesForm.get('image')?.setValue('');
    this.moviesForm.get('poster')?.setValue('');

    console.log('✅ Form has been filled with movie data');
    console.log('🔍 Final form values:', {
      actors: this.moviesForm.get('actors')?.value,
      movie_types: this.moviesForm.get('movie_types')?.value
    });
  }

  onSubmit() {
    if (this.moviesForm.invalid) {
      this.markAllFieldsAsTouched();
      this.error = 'Vui lòng điền đầy đủ thông tin bắt buộc!';
      return;
    }

    console.log('🚀 Bắt đầu quá trình cập nhật phim...');
    console.log('📝 Dữ liệu form hiện tại:', this.moviesForm.value);
    console.log('🆔 ID phim cần cập nhật:', this.movieId);
    console.log('📁 File đã chọn:', this.selectedFiles);

    // Clear previous messages
    this.clearMessages();
    this.isSubmitting = true;
    const formData = new FormData();
    const nameValue = this.moviesForm.get('name')?.value;

    // Thêm _method field để Laravel hiểu đây là PUT request
    formData.append('_method', 'PUT');

    // API vẫn yêu cầu field title, tự động dùng giá trị từ name
    formData.append('title', nameValue);
    formData.append('name', nameValue);
    formData.append('description', this.moviesForm.get('description')?.value);
    formData.append('trailer', this.moviesForm.get('trailer')?.value);
    formData.append('duration', this.moviesForm.get('duration')?.value);
    formData.append('minimum_age', this.moviesForm.get('minimum_age')?.value);
    formData.append('id_director', this.moviesForm.get('id_director')?.value);
    formData.append('id_nation', this.moviesForm.get('id_nation')?.value);


    // Xử lý actors và movie types theo format options JSON
    const actorsValue = this.moviesForm.get('actors')?.value || [];
    console.log('Raw actors value from form:', actorsValue);

    const movieTypesValue = this.moviesForm.get('movie_types')?.value || [];
    console.log('Raw movie_types value from form:', movieTypesValue);

    // Tạo options object với format chính xác cho API
    const options = {
      types: movieTypesValue.map((typeId: number) => {
        const movieType = this.movieTypes.find(mt => mt.id === typeId);
        return {
          id: typeId,
          name: movieType ? movieType.name : `Type ${typeId}`
        };
      }),
      actors: actorsValue.map((actorId: number) => {
        const actor = this.actors.find(a => a.id === actorId);
        return {
          id: actorId,
          name: actor ? actor.name : `Actor ${actorId}`
        };
      })
    };

    console.log('🔍 Options object được tạo:', options);
    console.log('👥 Actors trong options:', options.actors);
    console.log('🎭 Movie types trong options:', options.types);

    // Gửi options dưới dạng JSON string
    formData.append('options', JSON.stringify(options));

    // Kiểm tra file trước khi thêm vào FormData
    if (this.selectedFiles['image']) {
      formData.append('image', this.selectedFiles['image']);
      console.log('📷 Đã thêm file ảnh chính mới vào FormData');
    }

    if (this.selectedFiles['poster']) {
      formData.append('poster', this.selectedFiles['poster']);
      console.log('🖼️ Đã thêm file poster mới vào FormData');
    }

    // Hiển thị nội dung FormData
    console.log('📤 Nội dung FormData sẽ gửi:');
    for (let pair of (formData as any).entries()) {
      console.log(`- ${pair[0]}:`, pair[1]);
    }

    console.log('📤 Đang gửi yêu cầu cập nhật đến API...');

    // Gọi API update
    this.moviesService.updateMovie(this.movieId, formData).subscribe({
      next: (response) => {
        console.log('✅ Cập nhật phim thành công:', response);
        console.log('✅ ID phim đã cập nhật:', response?.id);
        console.log('✅ Tên phim đã cập nhật:', response?.name);

        // Clear cache ngay sau khi update thành công
        this.moviesService.clearCache();
        console.log('🗑️ Đã clear cache sau khi update thành công');

        this.updateSuccess = `Cập nhật phim "${response?.name || 'Không rõ tên'}" thành công!`;
        this.isSubmitting = false;

        // Auto hide success message after 4 seconds
        setTimeout(() => {
          this.updateSuccess = null;
        }, 4000);

        // Quay về trang danh sách sau 2 giây
        setTimeout(() => {
          console.log('🔄 Đang chuyển về trang danh sách phim...');
          this.router.navigate(['/admin/movies-list']).then(() => {
            console.log('✅ Đã chuyển trang thành công');
          });
        }, 2000);
      },
      error: (error) => {
        console.error('❌ Lỗi khi cập nhật phim:', error);
        console.error('❌ Mã lỗi:', error.status);
        console.error('❌ Thông báo lỗi:', error.message);
        console.error('❌ Chi tiết lỗi:', error.error);
        this.isSubmitting = false;

        let errorMessage = 'Có lỗi xảy ra khi cập nhật phim!';

        if (error.status === 405) {
          errorMessage = 'Phương thức HTTP không được hỗ trợ. Vui lòng thử lại.';
        } else if (error.status === 422 && error.error?.errors) {
          const validationErrors = Object.values(error.error.errors).flat();
          errorMessage = 'Dữ liệu không hợp lệ: ' + validationErrors.join(', ');
        } else if (error.status === 404) {
          errorMessage = 'Không tìm thấy phim cần cập nhật.';
        } else if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.message) {
          errorMessage = error.message;
        }

        this.error = errorMessage;
      }
    });
  }

  // Clear all messages
  clearMessages(): void {
    this.error = null;
    this.updateSuccess = null;
  }

  private markAllFieldsAsTouched() {
    Object.keys(this.moviesForm.controls).forEach(key => {
      this.moviesForm.get(key)?.markAsTouched();
    });
  }

  getFormErrors(): any {
    const formErrors: any = {};
    Object.keys(this.moviesForm.controls).forEach(key => {
      const controlErrors = this.moviesForm.get(key)?.errors;
      if (controlErrors) {
        formErrors[key] = controlErrors;
      }
    });
    return formErrors;
  }

  onImageError(event: any, field: string) {
    console.log(`❌ Lỗi hiển thị ảnh cho trường ${field}:`, event);
    event.target.style.display = 'none';
  }

  hasError(fieldName: string): boolean {
    const field = this.moviesForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getErrorMessage(fieldName: string): string {
    const field = this.moviesForm.get(fieldName);
    if (field && field.errors && field.touched) {
      const errors = field.errors;
      if (errors['required']) {
        return `${this.getFieldDisplayName(fieldName)} là bắt buộc`;
      }
      if (errors['pattern']) {
        return `${this.getFieldDisplayName(fieldName)} không đúng định dạng`;
      }
    }
    return '';
  }

  private getFieldDisplayName(fieldName: string): string {
    const fieldNames: { [key: string]: string } = {
      'name': 'Tên phim (Tiếng Việt)',
      'image': 'URL Ảnh chính',
      'poster': 'URL Poster',
      'description': 'Mô tả',
      'trailer': 'Link Trailer',
      'duration': 'Thời lượng',
      'minimum_age': 'Độ tuổi tối thiểu',
      'id_director': 'Đạo diễn',
      'id_nation': 'Quốc gia',
      'actors': 'Diễn viên',
      'movie_types': 'Loại phim'
    };
    return fieldNames[fieldName] || fieldName;
  }

  isValidUrl(url: string): boolean {
    if (url.startsWith('data:')) {
      return true;
    }
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  // Methods for HTML retry buttons
  loadDirectors() {
    this.loadDirectorsPromise().catch(error => {
      console.error('Retry load directors failed:', error);
    });
  }

  loadNations() {
    this.loadNationsPromise().catch(error => {
      console.error('Retry load nations failed:', error);
    });
  }

  loadMovieTypes() {
    this.loadMovieTypesPromise().catch(error => {
      console.error('Retry load movie types failed:', error);
    });
  }

  loadActors() {
    this.loadActorsPromise().catch(error => {
      console.error('Retry load actors failed:', error);
    });
  }

  // Format time input to ensure HH:mm:ss format
  private formatTimeInput(value: string): string {
    if (!value) return '';

    // Remove any non-digit characters
    const digits = value.replace(/\D/g, '');

    // Pad with zeros if needed
    const paddedDigits = digits.padStart(6, '0');

    // Extract hours, minutes, seconds
    const hours = paddedDigits.substring(0, 2);
    const minutes = paddedDigits.substring(2, 4);
    const seconds = paddedDigits.substring(4, 6);

    // Validate and adjust hours
    let hoursNum = parseInt(hours);
    if (hoursNum > 23) hoursNum = 23;
    const formattedHours = hoursNum.toString().padStart(2, '0');

    // Format as HH:mm:ss
    return `${formattedHours}:${minutes}:${seconds}`;
  }

  onTimeInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value.replace(/\D/g, '');

    // Ensure we have exactly 6 digits
    if (value.length > 6) value = value.slice(0, 6);
    while (value.length < 6) value = '0' + value;

    // Format as HH:mm:ss
    const hours = value.slice(0, 2);
    const minutes = value.slice(2, 4);
    const seconds = value.slice(4, 6);

    // Validate hours (00-23)
    const hoursNum = parseInt(hours);
    if (hoursNum > 23) {
      value = '23' + value.slice(2);
    }

    const formattedTime = `${value.slice(0, 2)}:${minutes}:${seconds}`;
    this.moviesForm.patchValue({ duration: formattedTime });
  }

  onTimeBlur(): void {
    const timeControl = this.moviesForm.get('duration');
    if (timeControl?.value) {
      // Ensure the value matches HH:mm:ss format
      const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/;
      if (!timeRegex.test(timeControl.value)) {
        // If invalid, reset to a valid format
        timeControl.setValue('00:00:00');
      }
    }
  }

  openTimePicker(): void {
    // Simulate click on the time picker icon
    const input = this.timeInput.nativeElement as HTMLInputElement;
    const timePickerIcon = input.querySelector('input[type="time"]::-webkit-calendar-picker-indicator');

    // For browsers that support showPicker()
    if (typeof input.showPicker === 'function') {
      input.showPicker();
    } else {
      // Fallback for browsers that don't support showPicker()
      // This will trigger the native time picker
      const event = new MouseEvent('click', {
        view: window,
        bubbles: true,
        cancelable: true
      });
      input.dispatchEvent(event);
    }
  }

  onFileSelected(event: any, field: string) {
    const file = event.target.files[0];
    if (file) {
      // Kiểm tra kích thước file (5MB)
      const maxSize = 5 * 1024 * 1024;
      if (file.size > maxSize) {
        this.error = 'File quá lớn! Vui lòng chọn file nhỏ hơn 5MB.';
        event.target.value = '';
        return;
      }

      // Kiểm tra định dạng file
      const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        this.error = 'Định dạng file không hỗ trợ! Vui lòng chọn file JPEG, PNG, JPG, GIF hoặc WEBP.';
        event.target.value = '';
        return;
      }

      // Lưu file vào selectedFiles
      this.selectedFiles[field] = file;
      console.log(`📁 Đã chọn file ${field}:`, file.name, 'Size:', file.size, 'Type:', file.type);

      const reader = new FileReader();
      reader.onload = (e: any) => {
        const dataUrl = e.target.result;

        // Update the currentMovie object directly
        if (this.currentMovie && field === 'image') {
          this.currentMovie.image = dataUrl;
        } else if (this.currentMovie && field === 'poster') {
          this.currentMovie.poster = dataUrl;
        }

        // Update form control
        const formControl = this.moviesForm.get(field);
        if (formControl) {
          formControl.setValue(dataUrl);
        }

        console.log(`✅ Đã cập nhật preview cho ${field}`);
        this.cdr.detectChanges();
      };

      reader.readAsDataURL(file);
    }
  }
}
