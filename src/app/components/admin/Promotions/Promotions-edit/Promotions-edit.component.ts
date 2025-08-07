import { CommonModule } from '@angular/common';
import { Component, OnInit, ChangeDetectorRef, AfterViewInit, OnDestroy } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { PromotionsService } from '../../../../services/promotions.service';
import { Promotion } from '../../../../models/promotions';
import { MoviesService } from '../../../../services/movies.service';
import { Movies } from '../../../../models/movies';

declare var ClassicEditor: any;

@Component({
  selector: 'app-promotions-edit',
  standalone: true,
  templateUrl: './Promotions-edit.component.html',
  styleUrls: ['./Promotions-edit.component.css'],
  imports: [RouterModule, ReactiveFormsModule, CommonModule]
})
export class PromotionsEditComponent implements OnInit, AfterViewInit, OnDestroy {
  promotionForm!: FormGroup;
  selectedFile: File | null = null;
  isSubmitting = false;
  isLoading = true;
  promotionId: number = 0;
  currentPromotion: Promotion | null = null;
  movies: Movies[] = [];
  applyAllMovies: boolean = false;
  contentEditor: any;
  contentBlogEditor: any;

  // Toast notification states
  updateSuccess: string | null = null;
  error: string | null = null;

  constructor(
    private cdr: ChangeDetectorRef,
    private router: Router,
    private route: ActivatedRoute,
    private promotionsService: PromotionsService,
    private moviesService: MoviesService
  ) {
    this.promotionForm = new FormGroup({
      'name': new FormControl('', [Validators.required]),
      'value': new FormControl('', [Validators.required, Validators.min(0)]),
      'unit': new FormControl('%', [Validators.required]),
      'content': new FormControl('', [Validators.required]),
      'content_blog': new FormControl('', [Validators.required]),
      'code': new FormControl('', [Validators.required]),
      'image': new FormControl(''),
      'id_movie': new FormControl('', [Validators.required]),
      'expiry_date': new FormControl('', [Validators.required]),
      'min_order': new FormControl(0, [Validators.required, Validators.min(0)])
    });
  }

  ngOnInit() {
    // Lấy ID từ đường dẫn URL
    this.route.params.subscribe(params => {
      this.promotionId = +params['id'];
      if (this.promotionId) {
        this.loadPromotionData();
      } else {
        console.error('⚠️ Không tìm thấy ID khuyến mãi trong URL');
        this.router.navigate(['/admin/promotions-list']);
      }
    });

    this.moviesService.getAllMovies().subscribe({
      next: (movies) => {
        this.movies = movies;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.error = 'Không thể tải danh sách phim!';
      }
    });
  }

  ngAfterViewInit() {
    // Chỉ khởi tạo CKEditor khi không đang loading và có dữ liệu
    if (!this.isLoading && this.currentPromotion) {
      setTimeout(() => {
        this.initContentBlogEditor();
      }, 300);
    }
  }

  ngOnDestroy() {
    if (this.contentBlogEditor) {
      this.contentBlogEditor.destroy()
        .catch((error: any) => console.error('Error destroying CKEditor blog:', error));
    }
  }

  loadPromotionData() {
    this.isLoading = true;
    console.log('📥 Bắt đầu tải thông tin khuyến mãi với ID:', this.promotionId);

    this.promotionsService.getPromotionById(this.promotionId).subscribe({
      next: (response: any) => {
        console.log('Response từ API:', response);

        // Xử lý response từ API
        let promotion: Promotion;
        if (response && response.data) {
          promotion = response.data;
        } else {
          promotion = response;
        }

        this.currentPromotion = promotion;
        this.fillForm(promotion);
        this.isLoading = false;
        console.log('✅ Đã tải thành công thông tin khuyến mãi:', promotion.name);
        
        // Initialize CKEditor after data is loaded
        setTimeout(() => {
          this.initContentBlogEditor();
        }, 500);
      },
      error: (error) => {
        console.error('❌ Lỗi khi tải thông tin khuyến mãi:', error);
        this.error = 'Có lỗi xảy ra khi tải thông tin khuyến mãi!';
        this.isLoading = false;

        // Navigate back to list after 2 seconds
        setTimeout(() => {
          this.router.navigate(['/admin/promotions-list']);
        }, 2000);
      }
    });
  }

  fillForm(promotion: Promotion) {
    console.log('📝 Đang điền dữ liệu vào form...');

    // Set applyAllMovies based on id_movie value
    this.applyAllMovies = !promotion.id_movie;
    
    this.promotionForm.patchValue({
      name: promotion.name || '',
      value: promotion.value || 0,
      unit: promotion.unit || '%',
      content: promotion.content || '',
      content_blog: promotion.content_blog || '',
      code: promotion.code || '',
      id_movie: promotion.id_movie || '',
      expiry_date: promotion.expiry_date ? promotion.expiry_date.substring(0, 10) : '',
      min_order: promotion.min_order || 0
    });

    // Disable the readonly fields
    this.promotionForm.get('value')?.disable();
    this.promotionForm.get('unit')?.disable();
    this.promotionForm.get('code')?.disable();
    this.promotionForm.get('id_movie')?.disable();

    // Update validation based on applyAllMovies
    if (this.applyAllMovies) {
      this.promotionForm.get('id_movie')?.clearValidators();
    } else {
      this.promotionForm.get('id_movie')?.setValidators([Validators.required]);
    }
    this.promotionForm.get('id_movie')?.updateValueAndValidity();

    // Reset form control image để tránh confusion
    this.promotionForm.get('image')?.setValue('');

    console.log('✅ Form has been filled with promotion data');
  }

  // Không cần CKEditor cho mô tả nữa - đã chuyển thành textarea thông thường

  private initContentBlogEditor() {
    // Kiểm tra element tồn tại trước khi khởi tạo
    const editorElement = document.querySelector('#content-blog-editor');
    if (!editorElement) {
      console.warn('CKEditor element not found, retrying...');
      setTimeout(() => this.initContentBlogEditor(), 100);
      return;
    }

    // Destroy existing editor if exists
    if (this.contentBlogEditor) {
      this.contentBlogEditor.destroy()
        .catch((error: any) => console.error('Error destroying existing CKEditor blog:', error));
    }

    ClassicEditor
      .create(editorElement, {
        placeholder: 'Nhập nội dung blog khuyến mãi...',
        toolbar: {
          items: [
            'heading', '|',
            'bold', 'italic', 'underline', '|',
            'link', '|',
            'bulletedList', 'numberedList', '|',
            'blockQuote', 'insertTable', '|',
            'undo', 'redo'
          ]
        },
        language: 'vi'
      })
      .then((editor: any) => {
        this.contentBlogEditor = editor;
        
        // Set initial content if exists
        if (this.currentPromotion?.content_blog) {
          editor.setData(this.currentPromotion.content_blog);
        }
        
        // Sync with form control
        editor.model.document.on('change:data', () => {
          const data = editor.getData();
          this.promotionForm.get('content_blog')?.setValue(data);
          this.promotionForm.get('content_blog')?.markAsTouched();
        });

        // Apply dark theme styling to match the form
        const editorElement = editor.ui.view.editable.element;
        if (editorElement) {
          editorElement.style.backgroundColor = '#24263A';
          editorElement.style.color = '#ffffff !important';
          editorElement.style.border = '1px solid #374151';
          editorElement.style.minHeight = '150px';
          editorElement.style.borderRadius = '0.5rem';
        }

        // Add CSS to override CKEditor's default styles for dark theme
        const style = document.createElement('style');
        style.innerHTML = `
          .ck-editor__editable {
            background-color: #24263A !important;
            color: #ffffff !important;
          }
          .ck-editor__editable p {
            color: #ffffff !important;
          }
          .ck-editor__editable h1,
          .ck-editor__editable h2,
          .ck-editor__editable h3,
          .ck-editor__editable h4,
          .ck-editor__editable h5,
          .ck-editor__editable h6 {
            color: #ffffff !important;
          }
          .ck-editor__editable strong,
          .ck-editor__editable b {
            color: #ffffff !important;
          }
          .ck-editor__editable em,
          .ck-editor__editable i {
            color: #ffffff !important;
          }
          .ck-editor__editable u {
            color: #ffffff !important;
          }
          .ck-editor__editable li {
            color: #ffffff !important;
          }
          .ck-editor__editable a {
            color: #60a5fa !important;
          }
          .ck-editor__editable blockquote {
            color: #ffffff !important;
            border-left: 4px solid #FF0033 !important;
          }
          .ck-editor__editable * {
            color: #ffffff !important;
          }
          .ck-editor__main {
            background-color: #24263A !important;
          }
          .ck-toolbar {
            background-color: #1a1b26 !important;
            border-color: #374151 !important;
          }
          .ck-toolbar .ck-button {
            color: #ffffff !important;
          }
          .ck-toolbar .ck-button:hover {
            background-color: #374151 !important;
          }
          .ck-toolbar .ck-button.ck-on {
            background-color: #FF0033 !important;
            color: #ffffff !important;
          }
          .ck-dropdown__panel {
            background-color: #1a1b26 !important;
            border-color: #374151 !important;
          }
          .ck-list__item {
            color: #ffffff !important;
          }
          .ck-list__item:hover {
            background-color: #374151 !important;
          }
          .ck-heading-dropdown .ck-dropdown__panel {
            background-color: #1a1b26 !important;
            border: 1px solid #374151 !important;
            box-shadow: none !important;
          }
          .ck-heading-dropdown .ck-list__item {
            background-color: #1a1b26 !important;
            color: #ffffff !important;
            border: none !important;
            box-shadow: none !important;
          }
          .ck-heading-dropdown .ck-list__item:hover {
            background-color: #374151 !important;
            border: none !important;
            box-shadow: none !important;
          }
          .ck-heading-dropdown .ck-list__item.ck-on {
            background-color: #FF0033 !important;
            color: #ffffff !important;
            border: none !important;
            box-shadow: none !important;
          }
          .ck-dropdown__button {
            background-color: transparent !important;
            color: #ffffff !important;
            border: none !important;
            box-shadow: none !important;
          }
          .ck-dropdown__button:hover {
            background-color: #374151 !important;
            border: none !important;
            box-shadow: none !important;
          }
          .ck-dropdown__button:focus {
            border: none !important;
            box-shadow: none !important;
            outline: none !important;
          }
        `;
        document.head.appendChild(style);
      })
      .catch((error: any) => {
        console.error('Error creating CKEditor blog:', error);
        this.error = 'Không thể khởi tạo trình soạn thảo blog!';
      });
  }

  onFileSelected(event: any) {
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

      this.selectedFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.promotionForm.get('image')?.setValue(e.target.result);
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    }
  }

  onSubmit() {
    // Clear previous messages
    this.clearMessages();
    this.isSubmitting = true;
    const formData = new FormData();

    // Gửi dữ liệu có thể chỉnh sửa
    formData.append('name', this.promotionForm.get('name')?.value);
    formData.append('content', this.promotionForm.get('content')?.value);
    formData.append('content_blog', this.contentBlogEditor ? this.contentBlogEditor.getData() : this.promotionForm.get('content_blog')?.value);
    formData.append('expiry_date', this.promotionForm.get('expiry_date')?.value);
    formData.append('min_order', this.promotionForm.get('min_order')?.value);

    // Gửi lại giá trị cũ của các trường không thể chỉnh sửa (từ currentPromotion)
    if (this.currentPromotion) {
      formData.append('value', this.currentPromotion.value?.toString() || '0');
      formData.append('unit', this.currentPromotion.unit || '%');
      formData.append('code', this.currentPromotion.code || '');
      
      // Xử lý id_movie theo logic cũ
      if (this.applyAllMovies) {
        // Hoàn toàn không gửi id_movie nếu áp dụng cho tất cả phim
        console.log('Áp dụng cho tất cả phim - KHÔNG gửi id_movie');
      } else {
        // Chỉ gửi id_movie nếu có giá trị hợp lệ và là số
        const movieId = this.currentPromotion.id_movie;
        if (movieId && !isNaN(Number(movieId)) && Number(movieId) > 0) {
          formData.append('id_movie', movieId.toString());
          console.log('Gửi id_movie:', movieId);
        } else {
          console.log('id_movie không hợp lệ:', movieId);
        }
      }
    }

    // Chỉ append file nếu có file mới được chọn
    if (this.selectedFile) {
      formData.append('image', this.selectedFile);
    }

    // Debug FormData
    console.log('=== FormData being sent ===');
    console.log('applyAllMovies:', this.applyAllMovies);
    formData.forEach((value, key) => {
      console.log(`${key}:`, value);
    });
    console.log('=== End FormData ===');

    console.log('📤 Đang gửi yêu cầu cập nhật đến API...');

    this.promotionsService.updatePromotion(this.promotionId, formData).subscribe({
      next: (response) => {
        console.log('✅ Cập nhật khuyến mãi thành công:', response);

        // Clear cache ngay sau khi update thành công
        this.promotionsService.clearCache();
        console.log('🗑️ Đã clear cache sau khi update thành công');

        this.updateSuccess = `Cập nhật khuyến mãi "${this.promotionForm.get('name')?.value}" thành công!`;
        this.isSubmitting = false;

        // Auto hide success message after 4 seconds
        setTimeout(() => {
          this.updateSuccess = null;
        }, 4000);

        // Navigate to list after 2 seconds
        setTimeout(() => {
          this.router.navigate(['/admin/promotions-list']);
        }, 2000);
      },
      error: (error) => {
        console.error('❌ Lỗi khi cập nhật khuyến mãi:', error);
        this.isSubmitting = false;

        let errorMessage = 'Có lỗi xảy ra khi cập nhật khuyến mãi!';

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
    Object.keys(this.promotionForm.controls).forEach(key => {
      this.promotionForm.get(key)?.markAsTouched();
    });
  }

  onImageError(event: any) {
    console.log('❌ Lỗi hiển thị ảnh:', event);
    event.target.style.display = 'none';
  }

  hasError(fieldName: string): boolean {
    const field = this.promotionForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getErrorMessage(fieldName: string): string {
    const field = this.promotionForm.get(fieldName);
    if (field && field.errors && field.touched) {
      const errors = field.errors;
      if (errors['required']) {
        return `${this.getFieldDisplayName(fieldName)} là bắt buộc`;
      }
      if (errors['min']) {
        return `${this.getFieldDisplayName(fieldName)} phải lớn hơn hoặc bằng 0`;
      }
    }
    return '';
  }

  onApplyAllMoviesChange(event: Event) {
    // Disabled - không cho phép thay đổi phạm vi áp dụng
    console.log('Apply all movies checkbox is disabled');
  }

  private getFieldDisplayName(fieldName: string): string {
    const fieldNames: { [key: string]: string } = {
      'name': 'Tên khuyến mãi',
      'value': 'Giá trị',
      'unit': 'Đơn vị',
      'content': 'Mô tả',
      'content_blog': 'Nội dung blog',
      'code': 'Mã khuyến mãi',
      'image': 'Hình ảnh',
      'id_movie': 'Phim áp dụng',
      'expiry_date': 'Ngày hết hạn',
      'min_order': 'Giá trị đơn hàng tối thiểu'
    };
    return fieldNames[fieldName] || fieldName;
  }

  // Clear all messages
  clearMessages(): void {
    this.error = null;
    this.updateSuccess = null;
  }
}
