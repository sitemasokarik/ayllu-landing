import { Component, OnInit } from '@angular/core';
import { EmpresaService } from '../empresa.service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-header',
  imports: [CommonModule, RouterModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent implements OnInit {
  empresa: any = {};
  loading = true;

  constructor(private empresaService: EmpresaService) {}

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