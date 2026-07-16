import { Component, OnInit, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { API } from '../config/api.config';
import { parseMediaUrls } from '../shared/media.util';
import { getPageBanner } from '../shared/landing-config.util';
import { LandingConfigService } from '../shared/landing-config.service';
import { MediaCarouselComponent } from '../shared/media-carousel/media-carousel.component';

interface Servicio {
  eventoID: number;
  nombre: string;
  descripcion: string;
  imagenes: string[];
}

@Component({
  selector: 'app-servicios',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, HttpClientModule, RouterLink, MediaCarouselComponent],
  templateUrl: './servicios.component.html',
  styleUrls: ['./servicios.component.css'],
})
export class ServiciosComponent implements OnInit {
  loading = true;
  servicios: Servicio[] = [];
  bannerUrl = '/assets/images/banner_servicios.jpg';
  detailServicio: Servicio | null = null;
  showDetailModal = false;

  private apiUrl = `${API.evento}/getall`;

  constructor(
    private http: HttpClient,
    private landingConfigService: LandingConfigService,
  ) {}

  ngOnInit(): void {
    this.landingConfigService.getConfig().subscribe((cfg) => {
      this.bannerUrl = getPageBanner(cfg, 'servicios');
    });
    this.loadServicios();
  }

  loadServicios(): void {
    this.http.get<any>(this.apiUrl).subscribe({
      next: (res) => {
        this.servicios = (res.data || [])
          .filter((s: any) => s.estado !== false)
          .map((s: any) => ({
            eventoID: s.eventoID,
            nombre: s.nombre,
            descripcion: s.descripcion,
            imagenes: parseMediaUrls(s.fotosUrls ?? s.fotos),
          }));
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      },
    });
  }

  getPhotos(servicio: Servicio): string[] {
    return servicio?.imagenes?.length ? servicio.imagenes : [];
  }

  openDetail(servicio: Servicio): void {
    this.detailServicio = servicio;
    this.showDetailModal = true;
    document.body.style.overflow = 'hidden';
  }

  closeDetail(): void {
    this.showDetailModal = false;
    this.detailServicio = null;
    document.body.style.overflow = '';
  }
}
