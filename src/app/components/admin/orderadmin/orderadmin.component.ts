import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrderService } from '../../../services/order.service';

@Component({
  selector: 'app-orderadmin',
  standalone: true,
  templateUrl: './orderadmin.component.html',
  styleUrls: ['./orderadmin.component.css'],
  imports: [CommonModule]
})
export class OrderAdminComponent implements OnInit {
  orders: any[] = [];
  isLoading = false;
  hasError = false;
  isDeleting = false;
  deleteSuccess = '';
  error = '';
  showConfirmPopup = false;
  orderToDelete: any = null;
  currentPage = 1;
  itemsPerPage = 10;
  totalItems = 0;
  totalPages = 0;
  isLoadingPagination = false;

  // Chi tiết popup
  selectedOrder: any = null;
  showDetailPopup: boolean = false;

  constructor(private orderService: OrderService) {}

  ngOnInit(): void {
    this.getOrders();
  }

  getOrders(): void {
    this.isLoading = true;
    this.orderService.getOrders().subscribe({
      next: (data: any) => {
        this.orders = Array.isArray(data) ? data : data.data || [];
        this.isLoading = false;
        this.hasError = false;
      },
      error: (err) => {
        console.error('Lỗi khi tải đơn hàng:', err);
        this.hasError = true;
        this.isLoading = false;
      }
    });
  }

  // Xoá
  oneDelete(ticket_id: number) {
    this.orderToDelete = this.orders.find(o => o.ticket_id === ticket_id);
    this.showConfirmPopup = true;
  }

  cancelDelete() {
    this.showConfirmPopup = false;
    this.orderToDelete = null;
  }

  confirmDelete() {
    if (!this.orderToDelete) return;
    this.isDeleting = true;
    this.orderService.deleteOrder(this.orderToDelete.ticket_id).subscribe({
      next: () => {
        this.orders = this.orders.filter(o => o.ticket_id !== this.orderToDelete.ticket_id);
        this.deleteSuccess = `Đơn hàng #${this.orderToDelete.ticket_id} đã được xóa.`;
        this.resetDeleteState();
      },
      error: (err) => {
        console.error('Lỗi khi xóa:', err);
        this.error = `Không thể xóa đơn hàng #${this.orderToDelete.ticket_id}`;
        this.isDeleting = false;
      }
    });
  }

  resetDeleteState() {
    this.isDeleting = false;
    this.showConfirmPopup = false;
    this.orderToDelete = null;

    setTimeout(() => {
      this.deleteSuccess = '';
      this.error = '';
    }, 3000);
  }

  // Chi tiết popup
  openDetailPopup(order: any): void {
    this.selectedOrder = order;
    this.showDetailPopup = true;
  }

  closeDetailPopup(): void {
    this.selectedOrder = null;
    this.showDetailPopup = false;
  }
}

