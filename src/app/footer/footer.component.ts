import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit } from '@angular/core';
import { EmpresaService } from '../empresa.service';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-footer',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [RouterLink, CommonModule],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.css'
})
export class FooterComponent implements OnInit {
  empresa: any = null;
  loading = true;
  currentYear = new Date().getFullYear();

  constructor(public empresaService: EmpresaService) {}

  ngOnInit(): void {
    // Suscribirse a los cambios de la empresa
    this.empresaService.empresa$.subscribe(data => {
      this.empresa = data;
      this.loading = !data;
    });

    // Cargar datos si aún no existen
    if (!this.empresa) {
      this.empresaService.loadEmpresa();
    }
  }
}
