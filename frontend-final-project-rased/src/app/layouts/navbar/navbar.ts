import { Component, inject } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { ThemeService } from '../../services/theme.service';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-navbar',
  imports: [],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css'
})
export class Navbar {
  private authService = inject(AuthService);
  themeService = inject(ThemeService);
  i18n = inject(I18nService);

  currentUser = this.authService.currentUser;

  toggleTheme() {
    this.themeService.toggleTheme();
  }

  toggleLang() {
    this.i18n.toggleLang();
  }
}
