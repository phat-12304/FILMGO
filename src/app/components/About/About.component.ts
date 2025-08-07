import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { SeoService } from '../../services/seo.service';

@Component({
  selector: 'app-About',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './About.component.html',
  styleUrls: ['./About.component.css']
})
export class AboutComponent implements OnInit {
  
  constructor(private seoService: SeoService) { }

  ngOnInit(): void {
    // Set SEO for about page
    this.seoService.setPageSeo('about');
  }
}