import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { StaffsService } from '../../../services/staffs.service';
import { StaffTypeService } from '../../../services/staff-type.service';
import { StaffType } from '../../../models/staff-type';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { AdminLoadingScreenComponent } from '../../shared/spinner/admin-loading-screen.component';
import { Staff } from '../../../models/staff';

// Đảm bảo chỉ import { Staff } từ '../../../models/staff';
// XÓA interface Staff tự định nghĩa trong file này nếu có

declare const Fancybox: any;

@Component({
  selector: 'app-Staffs',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    AdminLoadingScreenComponent
  ],
  templateUrl: './Staffs.component.html',
  styleUrls: ['./Staffs.component.css']
})
export class StaffsComponent implements OnInit, OnDestroy, AfterViewInit {
  staffs: Staff[] = [];
  staffTypes: StaffType[] = [];
  isLoading = false;
  hasError = false;
  showConfirmPopup = false;
  isDeleting = false;
  staffToDelete: Staff | null = null;

  // Thông tin phân trang từ BE
  currentPage = 1;
  totalPages = 1;
  totalItems = 0;
  itemsPerPage = 8;
  paginationLinks: any[] = [];
  isLoadingPagination = false;

  // Popup thêm mới Staff
  showAddPopup = false;
  newStaff: Partial<Staff> = {
    name: '',
    email: '',
    birthday: '',
    image: '',
    id_type: 1,
    role: 'staff',
    phone: ''
  };
  isAdding = false;

  // Popup edit Staff
  showEditPopup = false;
  isEditing = false;
  editingStaff: Staff | null = null;
  // Thêm thuộc tính imageFile cho editStaff
  editStaff: any = {
    name: '',
    email: '',
    birthday: '',
    image: '',
    id_type: 1,
    role: 'staff',
    phone: '',
    imageFile: null // file ảnh mới nếu có
  };

  // Toast notification states
  deleteSuccess: string | null = null;
  addSuccess: string | null = null;
  editSuccess: string | null = null;
  error: string | null = null;

  // Services
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private staffsService = inject(StaffsService);
  private staffTypeService = inject(StaffTypeService);

  selectedStaff: Staff | null = null;

  constructor() { }

  ngOnInit() {
    this.loadStaffs();
    this.loadStaffTypes();
  }

  ngOnDestroy() {
    // Cleanup if needed
  }

  ngAfterViewInit() {
    this.initFancybox();
  }

  private initFancybox() {
    if (typeof Fancybox !== 'undefined') {
      const fancyboxConfig = {
        animated: true,
        showClass: 'fancybox-fadeIn',
        hideClass: 'fancybox-fadeOut',
        dragToClose: true,
        closeButton: 'top',
        Image: {
          fit: 'contain',
          maxHeight: '80vh',
          maxWidth: '80vw',
        },
        Thumbs: false,
        Toolbar: {
          display: {
            left: [],
            middle: [],
            right: ['close'],
          },
        },
        click: 'close',
        clickOutside: 'close',
      };
      Fancybox.bind('[data-fancybox="staff-avatars"]', fancyboxConfig);
    }
  }

  // Hiển thị thông tin phân trang
  getDisplayInfo(): string {
    if (this.totalItems === 0) {
      return 'Không có nhân viên nào';
    }
    return `Hiển thị ${this.staffs.length} nhân viên trong tổng số ${this.totalItems} nhân viên (Trang ${this.currentPage}/${this.totalPages})`;
  }

  // Pagination methods
  goToPage(page: number): void {
    if (page !== this.currentPage && page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadStaffs();
    }
  }

  goToFirstPage(): void {
    this.goToPage(1);
  }

  goToLastPage(): void {
    this.goToPage(this.totalPages);
  }

  goToNextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.goToPage(this.currentPage + 1);
    }
  }

  goToPreviousPage(): void {
    if (this.currentPage > 1) {
      this.goToPage(this.currentPage - 1);
    }
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const maxVisiblePages = 5;
    let startPage = Math.max(1, this.currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(this.totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  }

  shouldShowStartEllipsis(): boolean {
    return this.getPageNumbers()[0] > 1;
  }

  shouldShowEndEllipsis(): boolean {
    const pages = this.getPageNumbers();
    return pages[pages.length - 1] < this.totalPages;
  }

  private loadStaffs() {
    this.isLoading = true;
    this.hasError = false;
    this.error = null;
    this.isLoadingPagination = true;

    console.log('🔄 Đang tải danh sách nhân viên trang:', this.currentPage);

    this.staffsService.getStaffsList(this.currentPage).subscribe({
      next: (response) => {
        console.log('✅ Response từ BE:', response);

        if (response && !response.error && response.data) {
          // Lấy data từ response
          this.staffs = response.data.data || [];
          this.currentPage = response.data.current_page || 1;
          this.totalPages = response.data.last_page || 1;
          this.totalItems = response.data.total || 0;
          this.itemsPerPage = response.data.per_page || 8;
          this.paginationLinks = response.data.links || [];

          console.log('📊 Thông tin phân trang:', {
            currentPage: this.currentPage,
            totalPages: this.totalPages,
            totalItems: this.totalItems,
            itemsPerPage: this.itemsPerPage,
            staffsCount: this.staffs.length,
            linksCount: this.paginationLinks.length
          });
        } else {
          console.error('❌ Response lỗi:', response);
          this.hasError = true;
          this.error = response?.message || 'Có lỗi xảy ra khi tải danh sách nhân viên';
        }

        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
        setTimeout(() => this.initFancybox(), 100);
      },
      error: (error) => {
        console.error('❌ Lỗi khi tải danh sách nhân viên:', error);
        this.hasError = true;
        this.error = 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.';
        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      }
    });
  }

  private loadStaffTypes() {
    console.log('🔄 Đang tải danh sách loại nhân viên');
    this.staffTypeService.getStaffTypesList().subscribe({
      next: (response) => {
        console.log('✅ Response loại nhân viên từ BE:', response);
        if (response && !response.error && response.data) {
          this.staffTypes = response.data.data || [];
          console.log('📊 Danh sách loại nhân viên:', this.staffTypes);
        } else {
          console.error('❌ Response lỗi khi lấy loại nhân viên:', response);
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('❌ Lỗi khi tải danh sách loại nhân viên:', error);
      }
    });
  }

  retry() {
    this.loadStaffs();
  }

  // Hiển thị popup thêm mới
  openAddPopup() {
    this.showAddPopup = true;
    this.newStaff = {
      name: '',
      email: '',
      password: '',
      confirm_password: '',
      id_type: 1
    };
  }

  // Đóng popup thêm mới
  closeAddPopup() {
    this.showAddPopup = false;
  }

  // Hiển thị popup chỉnh sửa
  openEditPopup(staff: Staff) {
    // Tạo bản sao để không ảnh hưởng đến dữ liệu gốc
    this.editingStaff = { ...staff };

    // Chuyển đổi định dạng ngày từ ISO string sang định dạng date input
    let birthday = staff.birthday;
    if (birthday) {
      // Cắt chuỗi lấy phần ngày tháng năm (YYYY-MM-DD)
      birthday = birthday.split('T')[0];
    }

    this.editStaff = {
      ...staff,
      birthday: birthday
    };

    this.showEditPopup = true;
  }

  // Đóng popup chỉnh sửa
  closeEditPopup() {
    this.showEditPopup = false;
    this.editingStaff = null;
    this.editStaff = {};
  }

  // Xác nhận thêm nhân viên mới
  confirmAdd() {
    if (!this.newStaff.name?.trim() || !this.newStaff.email?.trim() || !this.newStaff.password?.trim()) {
      this.error = 'Vui lòng nhập đầy đủ thông tin bắt buộc!';
      return;
    }

    this.isAdding = true;
    this.clearMessages();

    // Xóa trường point nếu có
    if ('point' in this.newStaff) {
      delete this.newStaff.point;
    }

    this.staffsService.addStaff(this.newStaff).subscribe({
      next: (response) => {
        this.isAdding = false;
        if (response && !response.error) {
          this.addSuccess = `Thêm nhân viên "${this.newStaff.name}" thành công!`;
          this.loadStaffs(); // Reload danh sách

          setTimeout(() => {
            this.addSuccess = null;
            this.cdr.detectChanges();
          }, 4000);

          this.showAddPopup = false;
          this.newStaff = {
            name: '',
            email: '',
            password: '',
            confirm_password: '',
            id_type: 1
          };
        } else {
          this.error = response?.message || 'Có lỗi xảy ra khi thêm nhân viên!';
        }
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        this.isAdding = false;
        console.error('Lỗi khi thêm nhân viên:', error);
        let errorMessage = 'Có lỗi xảy ra khi thêm nhân viên!';
        if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.message) {
          errorMessage = error.message;
        }
        this.error = errorMessage;
        this.cdr.detectChanges();
      }
    });
  }

  // Xác nhận chỉnh sửa nhân viên
  confirmEdit() {
    if (!this.editStaff.name?.trim() || !this.editingStaff) {
      this.error = 'Vui lòng nhập đầy đủ thông tin bắt buộc!';
      return;
    }

    const staffId = this.editingStaff?.id;
    if (!staffId) {
      this.error = 'Không thể xác định nhân viên cần cập nhật!';
      return;
    }

    this.isEditing = true;
    this.clearMessages();

    // Xóa trường point nếu có
    if ('point' in this.editStaff) {
      delete this.editStaff.point;
    }

    let dataToSend: any;
    if (this.editStaff.imageFile) {
      // Nếu có file ảnh mới, dùng FormData
      const formData = new FormData();
      formData.append('name', this.editStaff.name);
      formData.append('email', this.editStaff.email);
      formData.append('birthday', this.editStaff.birthday);
      formData.append('phone', this.editStaff.phone);
      formData.append('id_type', String(this.editStaff.id_type));
      formData.append('image', this.editStaff.imageFile);
      dataToSend = formData;
    } else {
      // Không có file ảnh mới, gửi object JSON
      dataToSend = {
        name: this.editStaff.name,
        email: this.editStaff.email,
        birthday: this.editStaff.birthday,
        phone: this.editStaff.phone,
        id_type: this.editStaff.id_type
      };
    }

    console.log('Data gửi lên cho cập nhật:', dataToSend);

    this.staffsService.updateStaff(
      this.editStaff.id,
      dataToSend
    ).subscribe({
      next: (response) => {
        this.isEditing = false;
        if (response && !response.error) {
          this.editSuccess = `Cập nhật nhân viên thành công!`;
          this.loadStaffs();
          setTimeout(() => {
            this.editSuccess = null;
            this.cdr.detectChanges();
          }, 4000);
          this.closeEditPopup();
        } else {
          this.error = response?.message || 'Có lỗi xảy ra khi cập nhật nhân viên!';
        }
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        this.isEditing = false;
        console.error('Lỗi khi cập nhật nhân viên:', error);
        let errorMessage = 'Có lỗi xảy ra khi cập nhật nhân viên!';
        if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.message) {
          errorMessage = error.message;
        }
        this.error = errorMessage;
        this.cdr.detectChanges();
      }
    });
  }

  // XÓA: Các biến liên quan đến xóa
  // XÓA: Các hàm onDelete, confirmDelete, cancelDelete
  // XÓA: Các logic showConfirmPopup, isDeleting, staffToDelete, deleteSuccess
  // XÓA: Gọi service xóa

  clearMessages(): void {
    this.error = null;
    this.deleteSuccess = null;
    this.addSuccess = null;
    this.editSuccess = null;
  }

  // Tính STT đúng theo trang
  getItemIndex(index: number): number {
    return (this.currentPage - 1) * this.itemsPerPage + index + 1;
  }

  // Thêm hàm xử lý chọn file ảnh mới
  onImageFileChange(event: any) {
    const file = event.target.files && event.target.files[0];
    if (file) {
      this.editStaff.imageFile = file;
    }
  }

  // Bổ sung hàm onImageError cho StaffsComponent
  onImageError(event: any): void {
    event.target.src = 'assets/img/user_default.jpg';
  }

  viewStaffDetail(staffId: number): void {
    // Nếu đã có danh sách staffs, tìm trực tiếp
    const found = this.staffs?.find((s: any) => s.id === staffId);
    if (found) {
      this.selectedStaff = found;
      // Nếu có modal, sẽ show modal ở đây
    } else {
      // Nếu muốn lấy chi tiết từ API, gọi service ở đây
      // this.staffsService.getStaffDetail(staffId).subscribe(...)
    }
  }
}
