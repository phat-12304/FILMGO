import { Component, OnInit, inject, ChangeDetectorRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FoodsService } from '../../../../services/foods.service';
import { CategoryFoodService } from '../../../../services/category-food.service';
import { FoodType, Foods } from '../../../../models/foods';
import { HttpErrorResponse } from '@angular/common/http';
import { AlertService } from '../../../../services/alert.service';
import { SpinnerComponent } from '../../../shared/spinner/spinner.component';

declare const Fancybox: any;

@Component({
  selector: 'app-food-edit',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, SpinnerComponent],
  templateUrl: './Food-edit.component.html',
  styleUrls: ['./Food-edit.component.css']
})
export class FoodEditComponent implements OnInit, AfterViewInit {
  foodId: number = 0;
  foodForm!: FormGroup;
  foodTypes: FoodType[] = [];
  loadError: string | null = null;
  isLoading: boolean = true;
  isSubmitting: boolean = false;
  submitted: boolean = false;
  error: string | null = null;
  updateSuccess: string | null = null;
  showDebug: boolean = false;

  // Image related properties
  previewImage: string | null = null;
  currentImage: string | null = null;
  imageFile: File | null = null;
  originalFood: Foods | null = null;

  // Services
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private foodsService = inject(FoodsService);
  private categoryFoodService = inject(CategoryFoodService);
  private alertService = inject(AlertService);

  ngOnInit() {
    this.initForm();
    this.loadFoodTypes();
    this.route.params.subscribe(params => {
      this.foodId = +params['id'];
      this.loadFoodData();
    });
  }

  ngAfterViewInit() {
    // Initialize Fancybox for image preview
    if (typeof Fancybox !== 'undefined') {
      Fancybox.bind('[data-fancybox="food-image"]', {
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
  }

  private initForm(): void {
    this.foodForm = this.fb.group({
      name: ['', [Validators.required]],
      price: ['', [Validators.required, Validators.min(25000)]],
      stock: ['', [Validators.required, Validators.min(0)]],
      id_type_food: [null, [Validators.required]],
      image: ['']
    });
  }

  private loadFoodData(): void {
    this.isLoading = true;

    this.foodsService.getFoodById(this.foodId).subscribe({
      next: (food: Foods) => {
        this.originalFood = food;
        this.currentImage = food.image;

        this.foodForm.patchValue({
          name: food.name,
          price: food.price,
          stock: food.stock,
          id_type_food: food.id_type_food
        });

        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Lỗi khi tải thông tin món ăn:', error);
        this.isLoading = false;

        let errorMessage = 'Không thể tải thông tin món ăn!';
        if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.message) {
          errorMessage = error.message;
        }

        this.alertService.showError('LỖI TẢI DỮ LIỆU', errorMessage);

        // Chuyển hướng về trang danh sách sau 2 giây
        setTimeout(() => {
          this.router.navigate(['/admin/food-list']);
        }, 2000);
      }
    });
  }

  private loadFoodTypes(): void {
    this.categoryFoodService.getAllFoodTypes().subscribe({
      next: (foodTypes: FoodType[]) => {
        this.foodTypes = foodTypes;
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        console.error('Lỗi khi tải danh sách loại món ăn:', error);
        this.alertService.showError('LỖI TẢI DỮ LIỆU', 'Không thể tải danh sách loại món ăn');
      }
    });
  }

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length) {
      const file = input.files[0];

      // Kiểm tra kích thước file (5MB)
      const maxSize = 5 * 1024 * 1024;
      if (file.size > maxSize) {
        this.alertService.showError('LỖI TẢI FILE', 'File quá lớn! Vui lòng chọn file nhỏ hơn 5MB.');
        input.value = '';
        return;
      }

      // Kiểm tra định dạng file
      const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        this.alertService.showError('LỖI TẢI FILE', 'Định dạng file không hỗ trợ! Vui lòng chọn file JPEG, PNG, JPG, GIF hoặc WEBP.');
        input.value = '';
        return;
      }

      this.imageFile = file;

      // Preview image
      const reader = new FileReader();
      reader.onload = () => {
        this.previewImage = reader.result as string;
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    }
  }

  onSubmit(): void {
    this.submitted = true;
    this.clearMessages();

    if (this.foodForm.invalid) {
      this.markAllFieldsAsTouched();
      this.alertService.showError('LỖI CẬP NHẬT', 'Vui lòng điền đầy đủ thông tin bắt buộc!');
      return;
    }

    this.isSubmitting = true;

    const formData = new FormData();
    formData.append('name', this.foodForm.value.name);
    formData.append('price', this.foodForm.value.price);
    formData.append('stock', this.foodForm.value.stock);
    formData.append('id_type_food', this.foodForm.value.id_type_food);

    // Chỉ thêm ảnh nếu người dùng đã chọn ảnh mới
    if (this.imageFile) {
      formData.append('image', this.imageFile);
    }

    this.foodsService.updateFood(this.foodId, formData).subscribe({
      next: (response: any) => {
        if (!response.error) {
          this.foodsService.clearCache();

          this.alertService.showSuccess(
            'CẬP NHẬT THÀNH CÔNG!',
            `Đã cập nhật món ăn "${this.foodForm.value.name}" thành công.`
          );

          // Navigate to list after 2 seconds
          setTimeout(() => {
            this.router.navigate(['/admin/food-list']);
          }, 2000);
        } else {
          this.alertService.showError('LỖI CẬP NHẬT', response.message || 'Cập nhật món ăn thất bại!');
        }
        this.isSubmitting = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Lỗi khi cập nhật món ăn:', error);
        this.isSubmitting = false;

        let errorMessage = 'Có lỗi xảy ra khi cập nhật món ăn!';
        if (error.status === 422 && error.error?.errors) {
          const validationErrors = Object.values(error.error.errors).flat();
          errorMessage = 'Dữ liệu không hợp lệ: ' + validationErrors.join(', ');
        } else if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.message) {
          errorMessage = error.message;
        }

        this.alertService.showError('LỖI CẬP NHẬT', errorMessage);
        this.cdr.detectChanges();
      }
    });
  }

  private markAllFieldsAsTouched() {
    Object.keys(this.foodForm.controls).forEach(key => {
      this.foodForm.get(key)?.markAsTouched();
    });
  }

  getFormErrors(): any {
    const formErrors: any = {};
    Object.keys(this.foodForm.controls).forEach(key => {
      const controlErrors = this.foodForm.get(key)?.errors;
      if (controlErrors) {
        formErrors[key] = controlErrors;
      }
    });
    return formErrors;
  }

  hasError(fieldName: string): boolean {
    const field = this.foodForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getErrorMessage(fieldName: string): string {
    const field = this.foodForm.get(fieldName);
    if (field && field.errors && field.touched) {
      const errors = field.errors;
      if (errors['required']) {
        return `${this.getFieldDisplayName(fieldName)} là bắt buộc`;
      }
      if (errors['min']) {
        if (fieldName === 'price') {
          return `${this.getFieldDisplayName(fieldName)} phải lớn hơn 25.000 VND`;
        }
        return `${this.getFieldDisplayName(fieldName)} phải lớn hơn hoặc bằng 0`;
      }
    }
    return '';
  }

  private getFieldDisplayName(fieldName: string): string {
    const fieldNames: { [key: string]: string } = {
      'name': 'Tên món ăn',
      'price': 'Giá',
      'stock': 'Số lượng tồn kho',
      'id_type_food': 'Loại món ăn',
      'image': 'Hình ảnh'
    };
    return fieldNames[fieldName] || fieldName;
  }

  clearMessages(): void {
    this.error = null;
    this.updateSuccess = null;
  }

  // Helper getter cho form controls
  get f() {
    return this.foodForm.controls;
  }

  onImageError(event: any) {
    // Thay thế bằng ảnh mặc định khi ảnh gốc không tải được
    event.target.src = 'assets/img/default-food.png';
  }

  formatPrice(price: number): string {
    // Sử dụng NumberFormat để định dạng số, sau đó thay thế ký hiệu ₫ bằng VND
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })
      .format(price)
      .replace('₫', 'VND');
  }

  getFoodTypeName(id_type_food: number): string {
    const foodType = this.foodTypes.find(type => type.id === id_type_food);
    return foodType ? foodType.name : 'Không xác định';
  }
}
