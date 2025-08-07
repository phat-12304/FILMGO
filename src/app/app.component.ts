import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AlertContainerComponent } from './components/shared/alert-container/alert-container.component';
import { ThemeService } from './services/theme.service';
import { IdleTimeoutService } from './services/IdleTimeout.service'; 

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, AlertContainerComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  title = 'DATNS';

  constructor(
    private themeService: ThemeService,
    private IdleService: IdleTimeoutService // Inject service
  ) {}

  ngOnInit() {
    this.themeService;
    this.IdleService.startWatching();
  }
}
