import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from './services/theme.service';
import { EmpresaService } from './empresa.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit {
  constructor(
    private themeService: ThemeService,
    private empresaService: EmpresaService
  ) {}

  ngOnInit(): void {
    const localStorageTheme = localStorage.getItem('theme');
    const theme = this.themeService.calculateSettingAsThemeString(localStorageTheme);
    this.themeService.updateThemeOnHtmlEl(theme);
    this.empresaService.loadEmpresa();
  }
}
