import { Component, OnInit, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { API } from '../config/api.config';
import { resolveMediaUrl } from '../shared/media.util';
import { getPageBanner, parseLandingConfig } from '../shared/landing-config.util';
import { LandingConfigService } from '../shared/landing-config.service';

interface About {
  blogID: number;
  descripcion: string;
  resumen: string;
  titulo: string;
  misionTitulo: string;
  misionTexto: string;
  visionTitulo: string;
  visionTexto: string;
  imagenesUrls: string[];
  valores: { nombre: string; descripcion: string }[];
  landingConfig?: unknown;
}

@Component({
  selector: 'app-nosotros',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, HttpClientModule, RouterLink],
  standalone: true,
  templateUrl: './nosotros.component.html',
  styleUrl: './nosotros.component.css',
})
export class NosotrosComponent implements OnInit {
  private apiUrlAbout = API.blog;

  loading = true;
  about: About | null = null;
  bannerUrl = '/assets/images/banner_nosotros.jpg';

  constructor(
    private http: HttpClient,
    private landingConfigService: LandingConfigService,
  ) {}

  ngOnInit(): void {
    this.landingConfigService.getConfig().subscribe((cfg) => {
      this.bannerUrl = getPageBanner(cfg, 'nosotros');
    });
    this.loadAbout();
  }

  get hasMision(): boolean {
    return !!(this.about?.misionTitulo?.trim() || this.about?.misionTexto?.trim());
  }

  get hasVision(): boolean {
    return !!(this.about?.visionTitulo?.trim() || this.about?.visionTexto?.trim());
  }

  get collageImages(): string[] {
    if (this.about?.imagenesUrls?.length) {
      return this.about.imagenesUrls;
    }
    return ['/assets/images/equipo_ayllu.jpeg'];
  }

  get featuredImage(): string {
    return this.collageImages[0] || '';
  }

  get collageGalleryImages(): string[] {
    return this.collageImages.length > 1 ? this.collageImages.slice(1) : [];
  }

  loadAbout(): void {
    this.http.get<{ data: About }>(`${this.apiUrlAbout}/getbyid/1`).subscribe({
      next: (res) => {
        this.about = res.data;
        if (this.about?.imagenesUrls?.length) {
          this.about.imagenesUrls = this.about.imagenesUrls.map((u) => resolveMediaUrl(u));
        }
        const cfg = parseLandingConfig(this.about?.landingConfig);
        this.bannerUrl = getPageBanner(cfg, 'nosotros');
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      },
    });
  }
}
