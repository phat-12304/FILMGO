import { CommonModule } from '@angular/common';
import { Component, OnInit, ChangeDetectorRef, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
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
  selector: 'app-Movies-add',
  standalone: true,
  templateUrl: './Movies-add.component.html',
  styleUrls: ['./Movies-add.component.css'],
  imports: [RouterModule, ReactiveFormsModule, CommonModule, NgSelectModule]
})
export class MoviesAddComponent implements OnInit, AfterViewInit {
  @ViewChild('timeInput') timeInput!: ElementRef;

  moviesForm!: FormGroup;
  showDebug = false;
  selectedFiles: { [key: string]: File } = {};
  isSubmitting = false;

  // Toast notification states
  addSuccess: string | null = null;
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
    private moviesService: MoviesService,
    private directorsService: DirectorsService,
    private nationsService: NationsService,
    private movieTypesService: MovieTypesService,
    private actorsService: ActorsService
  ) {
    this.moviesForm = new FormGroup({
      'name': new FormControl('', [Validators.required]),
      'image': new FormControl('', [Validators.required]),
      'poster': new FormControl('', [Validators.required]),
      'description': new FormControl('', [Validators.required]),
      'trailer': new FormControl('', [Validators.required]),
      'duration': new FormControl('', [
        Validators.required,
        Validators.pattern(/^([0-9]{2}):([0-9]{2}):([0-9]{2})$/)
      ]),
      'minimum_age': new FormControl('', [Validators.required]),
      'directors': new FormControl('', [Validators.required]),
      'id_nation': new FormControl(0, [Validators.required]),
      'actors': new FormControl([], [Validators.required]),
      'movie_types': new FormControl([], [Validators.required])
    });
  }

  ngOnInit() {
    this.loadDirectors();
    this.loadNations();
    this.loadMovieTypes();
    this.loadActors();
  }

  ngAfterViewInit() {
    // Initialize Fancybox for image preview
    if (typeof Fancybox !== 'undefined') {
      Fancybox.bind('[data-fancybox="movie-image-preview"]', {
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

      Fancybox.bind('[data-fancybox="movie-poster-preview"]', {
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

    // Thêm sự kiện click cho input time
    const timeInputElement = this.timeInput.nativeElement;
    timeInputElement.addEventListener('click', () => {
      timeInputElement.showPicker();
    });
  }

  loadDirectors() {
    this.isLoadingDirectors = true;
    this.directorsError = '';

    this.directorsService.getAllDirectors().subscribe({
      next: (directors: Director[]) => {
        this.directors = directors;
        this.isLoadingDirectors = false;
      },
      error: (error: any) => {
        this.directorsError = error.message || 'Có lỗi xảy ra khi tải danh sách đạo diễn';
        this.isLoadingDirectors = false;
      }
    });
  }

  loadNations() {
    this.isLoadingNations = true;
    this.nationsError = '';

    this.nationsService.getAllNations().subscribe({
      next: (nations) => {
        this.nations = nations;
        this.isLoadingNations = false;
      },
      error: (error) => {
        this.nationsError = error.message || 'Có lỗi xảy ra khi tải danh sách quốc gia';
        this.isLoadingNations = false;
      }
    });
  }

  loadMovieTypes() {
    this.isLoadingMovieTypes = true;
    this.movieTypesError = '';

    this.movieTypesService.getAllMovieTypes().subscribe({
      next: (movieTypes) => {
        this.movieTypes = movieTypes;
        this.isLoadingMovieTypes = false;
      },
      error: (error) => {
        this.movieTypesError = error.message || 'Có lỗi xảy ra khi tải danh sách thể loại phim';
        this.isLoadingMovieTypes = false;
      }
    });
  }

  loadActors() {
    this.isLoadingActors = true;
    this.actorsError = '';

    this.actorsService.getAllActors().subscribe({
      next: (actors: Actor[]) => {
        this.actors = actors;
        this.isLoadingActors = false;
      },
      error: (error: any) => {
        this.actorsError = error.message || 'Có lỗi xảy ra khi tải danh sách diễn viên';
        this.isLoadingActors = false;
      }
    });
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

      this.selectedFiles[field] = file;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.moviesForm.get(field)?.setValue(e.target.result);
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    }
  }

  onSubmit() {
    if (this.moviesForm.invalid) {
      this.markAllFieldsAsTouched();
      this.error = 'Vui lòng điền đầy đủ thông tin bắt buộc!';
      return;
    }

    // Kiểm tra định dạng thời gian
    const duration = this.moviesForm.get('duration')?.value;
    if (!this.isValidTimeFormat(duration)) {
      this.error = 'Thời lượng phim phải có định dạng giờ:phút:giây (VD: 01:30:00)';
      return;
    }

    // Kiểm tra file đã được chọn
    if (!this.selectedFiles['image']) {
      this.error = 'Vui lòng chọn ảnh chính!';
      return;
    }
    if (!this.selectedFiles['poster']) {
      this.error = 'Vui lòng chọn poster!';
      return;
    }

    // Clear previous messages
    this.clearMessages();
    this.isSubmitting = true;
    const formData = new FormData();
    const nameValue = this.moviesForm.get('name')?.value;

    // API vẫn yêu cầu field title, tự động dùng giá trị từ name
    formData.append('title', nameValue);
    formData.append('name', nameValue);
    formData.append('description', this.moviesForm.get('description')?.value);
    formData.append('trailer', this.moviesForm.get('trailer')?.value);
    formData.append('duration', this.moviesForm.get('duration')?.value);
    formData.append('minimum_age', this.moviesForm.get('minimum_age')?.value);
    formData.append('id_nation', this.moviesForm.get('id_nation')?.value);

    // Thêm director (Single select) - Gửi trực tiếp ID
    const directorsValue = this.moviesForm.get('directors')?.value;
    if (directorsValue) {
      formData.append('id_director', directorsValue);
    }

    // Thêm actors (MultiSelect) - JSON format
    const actorsValue = this.moviesForm.get('actors')?.value;
    console.log('Raw actors value from form:', actorsValue);

    // Thêm movie types (MultiSelect) - JSON format
    const movieTypesValue = this.moviesForm.get('movie_types')?.value;
    console.log('Raw movie_types value from form:', movieTypesValue);

    // Tạo options object theo format mới của backend
    const options: any = {};

    // Thêm actors vào options
    if (actorsValue && actorsValue.length > 0) {
      options.actors = actorsValue.map((actorId: string) => {
        const actor = this.actors.find(a => a.id === parseInt(actorId));
        return {
          id: parseInt(actorId),
          name: actor ? actor.name : `Actor ${actorId}`
        };
      });
      console.log('Actors for options:', options.actors);
    } else {
      options.actors = [];
      console.log('No actors selected');
    }

    // Thêm movie types vào options
    if (movieTypesValue && movieTypesValue.length > 0) {
      options.types = movieTypesValue.map((typeId: string) => {
        const movieType = this.movieTypes.find(mt => mt.id === parseInt(typeId));
        return {
          id: parseInt(typeId),
          name: movieType ? movieType.name : `Type ${typeId}`
        };
      });
      console.log('Movie types for options:', options.types);
    } else {
      options.types = [];
      console.log('No movie types selected');
    }

    // Gửi options dưới dạng JSON string
    const optionsJson = JSON.stringify(options);
    console.log('Final options JSON:', optionsJson);
    formData.append('options', optionsJson);

    if (this.selectedFiles['image']) {
      formData.append('image', this.selectedFiles['image']);
    }
    if (this.selectedFiles['poster']) {
      formData.append('poster', this.selectedFiles['poster']);
    }

    // Debug: Log FormData contents
    console.log('FormData contents:');
    formData.forEach((value, key) => {
      console.log(`${key}:`, value);
    });

    this.moviesService.addMovie(formData).subscribe({
      next: (response) => {
        console.log('Thêm phim thành công:', response);

        // Clear cache ngay sau khi thêm phim thành công
        this.moviesService.clearCache();
        console.log('🗑️ Đã clear cache sau khi thêm phim thành công');

        this.addSuccess = `Thêm phim "${nameValue}" thành công!`;
        this.isSubmitting = false;

        // Auto hide success message after 4 seconds
        setTimeout(() => {
          this.addSuccess = null;
        }, 4000);

        // Navigate to list after 2 seconds
        setTimeout(() => {
          this.router.navigate(['/admin/movies-list']);
        }, 2000);
      },
      error: (error) => {
        console.error('Lỗi khi thêm phim:', error);
        this.isSubmitting = false;

        let errorMessage = 'Có lỗi xảy ra khi thêm phim!';

        if (error.status === 422 && error.error?.errors) {
          const validationErrors = Object.values(error.error.errors).flat();
          errorMessage = 'Dữ liệu không hợp lệ: ' + validationErrors.join(', ');
        } else if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.message) {
          errorMessage = error.message;
        }

        this.error = errorMessage;
      }
    });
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
    console.log(`Image error for ${field}:`, event);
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
      'directors': 'Đạo diễn',
      'id_nation': 'Quốc gia',
      'actors': 'Diễn viên',
      'movie_types': 'Thể loại phim'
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

  // Clear all messages
  clearMessages(): void {
    this.error = null;
    this.addSuccess = null;
  }

  // Hàm xử lý khi thời gian thay đổi
  onDurationChange(event: any) {
    const timeValue = event.target.value;
    if (timeValue) {
      // Chuyển đổi từ HH:mm sang HH:mm:00
      const [hours, minutes] = timeValue.split(':');
      const formattedTime = `${hours}:${minutes}:00`;
      this.moviesForm.get('duration')?.setValue(formattedTime, { emitEvent: false });
    }
  }

  // Thêm hàm kiểm tra định dạng thời gian
  private isValidTimeFormat(time: string): boolean {
    const timeRegex = /^([0-9]{2}):([0-9]{2}):([0-9]{2})$/;
    return timeRegex.test(time);
  }
}
