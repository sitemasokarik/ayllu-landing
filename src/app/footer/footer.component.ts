import { Component } from '@angular/core';
import { EmpresaService } from '../empresa.service';
import { Router, RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, RouterOutlet],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.css'
})
export class FooterComponent {
  empresa: any = null;
  loading = true;

  constructor(private empresaService: EmpresaService, private router: Router) {}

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
