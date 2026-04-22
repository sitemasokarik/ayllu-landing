import { Component, OnInit, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { Observable } from 'rxjs';
import { RouterOutlet } from '@angular/router';

interface Servicio {
  id: number;
  nombre: string;
  descripcion: string;
  imagen: string;
  url?: string;
}

@Component({
  selector: 'app-servicios',
  standalone: true,
  imports: [CommonModule, HttpClientModule, RouterOutlet],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './servicios.component.html',
  styleUrls: ['./servicios.component.css']
})
export class ServiciosComponent implements OnInit {
  loading = true;
  servicios: Servicio[] = [];
  private apiUrl = 'https://aylluperuback.premiumasp.net/api/v1/evento/getall';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadServicios();
  }

  getAllServicios(): Observable<Servicio[]> {
    return this.http.get<Servicio[]>(this.apiUrl);
  }
  
  loadServicios(): void {
    this.getAllServicios().subscribe({
      next: (res: any) => {
        this.servicios = (res.data || []).map((servicio: any) => {
          servicio.imagen = servicio.fotos || '/assets/images/default.jpg';
          return servicio;
        });
        console.log('Servicios asignados:', this.servicios);
        this.loading = false;
      },
      error: err => {
        console.error("Error al cargar servicios:", err);
        this.loading = false;
      },
    });
  }
}
