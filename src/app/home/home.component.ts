import { Component, OnInit, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { WorldMapComponent } from '../world-map/world-map.component';
import { NgApexchartsModule } from 'ng-apexcharts';
import { BreadcrumbComponent } from '../breadcrumb/breadcrumb.component';
import { Observable } from "rxjs";

interface Servicio {
  id: number;
  nombre: string;
  imagen: string;
  url?: string;
}

interface About {
  blogID: number;
  descripcion: string;
  titulo: string;
  imagenesUrls: string[];
  valores: any[];
}

@Component({
  selector: 'app-home',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
  imports: [CommonModule, HttpClientModule, NgApexchartsModule, BreadcrumbComponent, WorldMapComponent]
})
export class HomeComponent implements OnInit {
  title = 'Home';
  loading = true;
  servicios: Servicio[] = [];
  blogID!: number;

  private apiUrl = 'https://aylluperuback.premiumasp.net/api/v1/evento/getall';
  private apiUrlAbout = 'https://aylluperuback.premiumasp.net/api/v1/blog';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadServicios();
    this.loadAbout();
  }

  getAllServicios(): Observable<Servicio[]> {
    return this.http.get<Servicio[]>(this.apiUrl);
  }

  getBlogById(id: number): Observable<{data: About}> {
    return this.http.get<{data: About}>(`${this.apiUrlAbout}/getbyid/${id}`);
  }

  about: any = null;

  loadAbout(): void {
    const idBlog = 1;

    this.getBlogById(idBlog).subscribe({
      next: (res: any) => {
        this.about = res.data;  // Guardamos TODO el contenido del blog
        this.loading = false;
      },
      error: err => {
        console.error(err);
        this.loading = false;
        // Swal.fire('Error', 'No se pudo cargar el blog', 'error');
      }
    });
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
