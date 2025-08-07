import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { RoomsService } from '../../../../services/rooms.service';
import { Room, Row, Seat, SeatRow } from '../../../../models/rooms';
import { Subscription, forkJoin } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-Rooms-edit',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './Rooms-edit.component.html',
  styleUrls: ['./Rooms-edit.component.css']
})
export class RoomsEditComponent implements OnInit, OnDestroy {
  // Properties
  roomId!: number;
  room: Room = {} as Room;
  seatRows: SeatRow[] = [];
  selectedSeat: Seat | null = null;
  availableRows: string[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N'];
  usedRows: Set<string> = new Set();

  // State flags
  isLoading = true;
  loadingSeats = false;
  isEditing = false;
  isSaving = false;
  isSavingRow = false;
  isSavingSeat = false;
  isDeletingSeat = false;
  isDeletingRow = false;

  // Form fields
  roomName = '';
  newRowName = '';
  newSeatNumber = 0;
  newSeatType = 1;
  currentRowForSeat: Row | null = null;

  // UI state
  hasError = false;
  errorMessage = '';
  successMessage = '';
  showAddRowDialog = false;
  showAddSeatDialog = false;
  showConfirmDialog = false;
  confirmMessage = '';
  confirmAction: () => void = () => { };

  private subscription = new Subscription();

  // Services
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private roomsService = inject(RoomsService);
  private cdr = inject(ChangeDetectorRef);
  private http = inject(HttpClient);

  ngOnInit() {
    this.subscription.add(
      this.route.paramMap.subscribe(params => {
        const idParam = params.get('id');
        if (idParam) {
          this.roomId = +idParam;
          this.loadRoomDetails();
        } else {
          this.handleError('ID phòng không hợp lệ');
        }
      })
    );
  }

  ngOnDestroy() {
    this.subscription.unsubscribe();
  }

  // Core functionality methods
  private loadRoomDetails() {
    this.isLoading = true;
    this.hasError = false;

    this.subscription.add(
      this.roomsService.getRoomById(this.roomId).subscribe({
        next: (response) => {
          if (!response.error) {
            this.room = response.data;
            this.roomName = this.room.name;
            this.isLoading = false;
            this.loadSeatRows();
          } else {
            this.handleError(response);
          }
        },
        error: (error) => this.handleError(error)
      })
    );
  }

  private loadSeatRows() {
    this.loadingSeats = true;

    this.subscription.add(
      this.roomsService.getSeatsByRoomId(this.roomId).subscribe({
        next: (response) => {
          if (!response.error) {
            this.seatRows = response.data
              .map((row: SeatRow) => ({
                ...row,
                seats: (row.seats || []).map(seat => ({
                  ...seat,
                  type: seat.type || 'đơn',
                  row: seat.row || '',
                  number: seat.number || 0
                }))
              }))
              .sort((a: SeatRow, b: SeatRow) => a.name.localeCompare(b.name));

            this.updateUsedRows();
            this.loadingSeats = false;
          } else {
            this.handleError(response);
          }
        },
        error: (error) => this.handleError(error),
        complete: () => this.loadingSeats = false
      })
    );
  }

  // Room editing methods
  saveRoomChanges() {
    if (!this.roomName.trim()) {
      this.handleError({ error: { message: 'Tên phòng không được để trống' } });
      return;
    }

    this.isSaving = true;
    this.clearMessages();

    this.subscription.add(
      this.roomsService.updateRoom(this.roomId, { name: this.roomName }).subscribe({
        next: (response) => {
          if (!response.error) {
            this.room.name = this.roomName;
            this.isEditing = false;
            this.showSuccessMessage('Cập nhật tên phòng thành công');
            this.roomsService.clearCache();
          } else {
            this.handleError(response);
          }
        },
        error: (error) => this.handleError(error),
        complete: () => this.isSaving = false
      })
    );
  }

  // Row management methods
  addNewRow() {
    if (!this.newRowName.trim()) {
      this.handleError({ error: { message: 'Tên hàng không được để trống' } });
      return;
    }

    this.isSavingRow = true;
    this.clearMessages();

    this.subscription.add(
      this.roomsService.addRow(this.roomId, { name: this.newRowName }).subscribe({
        next: (response) => {
          if (!response.error) {
            this.showSuccessMessage('Thêm hàng mới thành công');
            this.showAddRowDialog = false;
            this.loadSeatRows();
          } else {
            this.handleError(response);
          }
        },
        error: (error) => this.handleError(error),
        complete: () => this.isSavingRow = false
      })
    );
  }

  deleteRow(row: SeatRow) {
    this.isDeletingRow = true;
    this.clearMessages();

    this.subscription.add(
      this.roomsService.deleteRow(row.id).subscribe({
        next: (response) => {
          if (!response.error) {
            this.showSuccessMessage(`Xóa hàng ${row.name} thành công`);
            this.loadSeatRows();
          } else {
            this.handleError(response);
          }
        },
        error: (error) => this.handleError(error),
        complete: () => {
          this.isDeletingRow = false;
          this.showConfirmDialog = false;
        }
      })
    );
  }

  // Seat management methods
  addNewSeat() {
    if (!this.currentRowForSeat || this.newSeatNumber <= 0) {
      this.handleError({ error: { message: 'Thông tin ghế không hợp lệ' } });
      return;
    }

    this.isSavingSeat = true;
    this.clearMessages();

    this.subscription.add(
      this.roomsService.addSeat(this.currentRowForSeat.id, {
        number: this.newSeatNumber,
        id_type: this.newSeatType
      }).subscribe({
        next: (response) => {
          if (!response.error) {
            this.showSuccessMessage('Thêm ghế mới thành công');
            this.showAddSeatDialog = false;
            this.loadSeatRows();
          } else {
            this.handleError(response);
          }
        },
        error: (error) => this.handleError(error),
        complete: () => this.isSavingSeat = false
      })
    );
  }

  deleteSeat(seat: Seat) {
    this.isDeletingSeat = true;
    this.clearMessages();

    // First try to update seat status
    this.http.put(`${this.roomsService['apiUrl']}/seats/${seat.id}`, { status: "Chưa giao hàng" })
      .subscribe({
        complete: () => {
          // Then delete the seat
          this.subscription.add(
            this.roomsService.deleteSeat(seat.id).subscribe({
              next: (response) => {
                if (!response.error) {
                  this.showSuccessMessage(`Xóa ghế ${this.formatSeatNumber(seat)} thành công`);
                  this.loadSeatRows();
                  this.selectedSeat = null;
                } else {
                  this.handleError(response);
                }
              },
              error: (error) => this.handleError(error),
              complete: () => {
                this.isDeletingSeat = false;
                this.showConfirmDialog = false;
              }
            })
          );
        }
      });
  }

  addMultipleSeats(row: SeatRow) {
    this.isSavingSeat = true;
    this.clearMessages();

    // Tạo mảng promises cho việc thêm 9 ghế
    const addSeatPromises = Array.from({ length: 9 }, (_, index) => {
      return this.roomsService.addSeat(row.id, {
        number: index + 1,
        id_type: 1 // Ghế đơn
      }).toPromise();
    });

    // Xử lý tất cả các promises
    Promise.all(addSeatPromises)
      .then(responses => {
        // Kiểm tra nếu có bất kỳ response nào có error
        const errorResponse = responses.find(response => response?.error);
        if (errorResponse) {
          throw { error: errorResponse };
        }
        this.showSuccessMessage('Thêm nhiều ghế thành công');
        this.loadSeatRows();
      })
      .catch(error => {
        // Xử lý các loại lỗi khác nhau
        if (error.error?.message) {
          this.handleError(error);
        } else if (error.message) {
          this.handleError({
            error: {
              message: `Lỗi khi thêm nhiều ghế: ${error.message}`
            }
          });
        } else {
          this.handleError({
            error: {
              message: 'Có lỗi xảy ra khi thêm nhiều ghế'
            }
          });
        }
      })
      .finally(() => {
        this.isSavingSeat = false;
        this.cdr.detectChanges();
      });
  }

  // UI Helper methods
  getSeatClass(seat: Seat): string {
    const baseClass = 'font-bold rounded-md h-8 flex items-center justify-center transition-colors duration-200 ';

    if (this.selectedSeat?.id === seat.id) {
      return baseClass + 'bg-[#ff0033] text-white';
    }

    return baseClass + (seat.type === 'đôi'
      ? 'bg-white text-[#ff0033] border-2 border-[#ff0033] hover:bg-[#ff0033] hover:text-white cursor-pointer'
      : 'bg-white text-[#ff0033] hover:bg-[#ff0033] hover:text-white cursor-pointer');
  }

  formatSeatNumber(seat: Seat | null): string {
    if (!seat) return '';
    return `${seat.row || ''}${(seat.number || 0).toString().padStart(2, '0')}`;
  }

  // Statistics methods
  getTotalRows = () => this.seatRows?.length || 0;

  getTotalSeats(): number {
    return this.seatRows?.reduce((total, row) => total + (row.seats?.length || 0), 0) || 0;
  }

  getTotalSingleSeats(): number {
    return this.seatRows?.reduce((total, row) =>
      total + (row.seats?.filter(seat => seat.type === 'đơn').length || 0), 0) || 0;
  }

  getTotalCoupleSeats(): number {
    return this.seatRows?.reduce((total, row) =>
      total + (row.seats?.filter(seat => seat.type === 'đôi').length || 0), 0) || 0;
  }

  // Dialog control methods
  openAddRowDialog() {
    this.showAddRowDialog = true;
    this.newRowName = '';
  }

  openAddSeatDialog(row: any) {
    this.showAddSeatDialog = true;
    this.currentRowForSeat = row as Row;
    this.newSeatNumber = (row.seats?.length || 0) + 1;
    this.newSeatType = 1;
  }

  closeAddRowDialog = () => this.showAddRowDialog = false;
  closeAddSeatDialog = () => this.showAddSeatDialog = false;
  closeConfirmDialog = () => this.showConfirmDialog = false;

  deleteSeatWithConfirm(seat: Seat) {
    this.confirmMessage = `Bạn có chắc chắn muốn xóa ghế ${this.formatSeatNumber(seat)} không?`;
    this.confirmAction = () => this.deleteSeat(seat);
    this.showConfirmDialog = true;
  }

  deleteRowWithConfirm(row: SeatRow) {
    this.confirmMessage = `Bạn có chắc chắn muốn xóa hàng ${row.name} không? Tất cả ghế trong hàng này cũng sẽ bị xóa.`;
    this.confirmAction = () => this.deleteRow(row);
    this.showConfirmDialog = true;
  }

  // Utility methods
  private updateUsedRows() {
    this.usedRows = new Set(this.seatRows?.map(row => row.name) || []);
  }

  isRowUsed = (rowName: string) => this.usedRows.has(rowName);

  onSeatSelect(seat: Seat) {
    this.selectedSeat = this.selectedSeat?.id === seat.id ? null : seat;
  }

  startEditing = () => this.isEditing = true;

  cancelEditing() {
    this.isEditing = false;
    this.roomName = this.room.name;
  }

  saveAndReturn() {
    if (this.isEditing) {
      this.saveRoomChanges();
    }
    this.router.navigate(['/admin/rooms-list']);
  }

  // Thêm phương thức canDeleteSeat
  canDeleteSeat(seat: Seat): boolean {
    // Kiểm tra xem ghế có thể xóa được không
    // Ví dụ: chỉ cho phép xóa ghế chưa được đặt
    return true; // Hoặc thêm logic kiểm tra khác tùy vào yêu cầu
  }

  // Thêm phương thức confirmActionExecute
  confirmActionExecute() {
    if (this.confirmAction) {
      this.confirmAction();
    }
  }

  private clearMessages() {
    this.errorMessage = '';
    this.successMessage = '';
    this.hasError = false;
  }

  private handleError(error: any) {
    this.isLoading = false;
    this.isSaving = false;
    this.hasError = true;

    // Xử lý lỗi từ API
    if (error.error) {
      if (error.error.message) {
        // Nếu có thông báo lỗi cụ thể từ API
        this.errorMessage = error.error.message;
      } else if (typeof error.error === 'string') {
        // Nếu error.error là string
        this.errorMessage = error.error;
      }
    } else if (error.message) {
      // Nếu là lỗi thông thường
      this.errorMessage = error.message;
    } else {
      // Mặc định
      this.errorMessage = 'Đã xảy ra lỗi không xác định';
    }

    this.cdr.detectChanges();

    // Đợi 2 giây rồi reload trang
    setTimeout(() => {
      window.location.reload();
    }, 2000);
  }

  private showSuccessMessage(message: string) {
    this.successMessage = message;
    this.hasError = false;
    this.cdr.detectChanges();
    setTimeout(() => {
      this.successMessage = '';
      this.cdr.detectChanges();
    }, 3000);
  }
}
