import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { LoadingScreenComponent } from '../shared/spinner/loading-screen.component';
import { HttpClient } from '@angular/common/http';
import { Promotion } from '../../models/promotions';
import { environment } from '../../../environments/environment';
import { SeoService } from '../../services/seo.service';

@Component({
  selector: 'app-promotion',
  templateUrl: './promotion.component.html',
  styleUrls: ['./promotion.component.css'],
  standalone: true,
  imports: [CommonModule, RouterModule, LoadingScreenComponent]
})
export class PromotionComponent implements OnInit {
  isLoading = true;
  promotions: Promotion[] = [];
  error: string | null = null;

  private apiUrl = `${environment.apiUrl}/api`

  constructor(
    private http: HttpClient,
    private seoService: SeoService
  ) { }

  ngOnInit(): void {
    // Set SEO for promotion page
    this.seoService.setPageSeo('promo');
    this.loadPromotions();
  }

  private loadPromotions(): void {
    this.isLoading = true;
    this.http.get<any>(`${this.apiUrl}/home-promotion`).subscribe({
      next: (response) => {
        console.log('API Response:', response);

        // Handle different response formats
        if (response && response.data) {
          this.promotions = response.data;
        } else if (Array.isArray(response)) {
          this.promotions = response;
        } else {
          this.promotions = [];
        }

        this.isLoading = false;
        console.log('Loaded promotions:', this.promotions);
      },
      error: (error) => {
        console.error('Error loading promotions:', error);
        this.error = 'Không thể tải danh sách khuyến mãi!';
        this.isLoading = false;
      }
    });
  }



}
