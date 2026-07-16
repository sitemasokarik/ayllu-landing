import { Component, OnInit, HostListener, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { API } from '../config/api.config';
import { parseMediaUrls } from '../shared/media.util';
import { buildMapEmbedUrl, getPageBanner } from '../shared/landing-config.util';
import { LandingConfigService } from '../shared/landing-config.service';
import { MediaCarouselComponent } from '../shared/media-carousel/media-carousel.component';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

interface Local {
  localID: number;
  nombre: string;
  direccion: string;
  capacidad: number;
  precioAlquiler: number;
  horasEvento: number;
  fotosUrls: string[];
  terminosCondiciones: string;
  estado: boolean;
}

@Component({
  selector: 'app-locales',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, HttpClientModule, RouterLink, MediaCarouselComponent],
  templateUrl: './locales.component.html',
  styleUrls: ['./locales.component.css'],
})
export class LocalesComponent implements OnInit {
  loading = true;
  locales: Local[] = [];
  bannerUrl = '/assets/images/banner_locales.jpg';

  selectedImage: string | null = null;
  currentImages: string[] = [];
  currentIndex = 0;

  detailLocal: Local | null = null;
  showDetailModal = false;
  showTycModal = false;
  tycLocal: Local | null = null;

  private apiUrl = `${API.local}/getall`;

  constructor(
    private http: HttpClient,
    private landingConfigService: LandingConfigService,
    private sanitizer: DomSanitizer,
  ) {}

  ngOnInit(): void {
    this.landingConfigService.getConfig().subscribe((cfg) => {
      this.bannerUrl = getPageBanner(cfg, 'locales');
    });
    this.loadLocales();
  }

  loadLocales(): void {
    this.http.get<any>(this.apiUrl).subscribe({
      next: (res) => {
        this.locales = (res.data || [])
          .filter((local: Local) => local.estado === true)
          .map((local: Local) => ({
            ...local,
            fotosUrls: parseMediaUrls(local.fotosUrls),
          }));
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      },
    });
  }

  getPhotos(local: Local): string[] {
    return local?.fotosUrls?.length ? local.fotosUrls : [];
  }

  getMapUrl(address: string): SafeResourceUrl | null {
    const url = buildMapEmbedUrl(address);
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  }

  openDetail(local: Local): void {
    this.detailLocal = local;
    this.showDetailModal = true;
    document.body.style.overflow = 'hidden';
  }

  closeDetail(): void {
    this.showDetailModal = false;
    this.detailLocal = null;
    document.body.style.overflow = '';
  }

  openTyc(local: Local, event?: Event): void {
    event?.stopPropagation();
    if (!local.terminosCondiciones?.trim()) return;
    this.tycLocal = local;
    this.showTycModal = true;
    document.body.style.overflow = 'hidden';
  }

  closeTyc(): void {
    this.showTycModal = false;
    this.tycLocal = null;
    if (!this.showDetailModal) {
      document.body.style.overflow = '';
    }
  }

  openImage(url: string, images: string[], event?: Event): void {
    event?.stopPropagation();
    this.currentImages = Array.isArray(images) ? images.filter(Boolean) : [];
    const idx = this.currentImages.indexOf(url);
    this.currentIndex = idx !== -1 ? idx : 0;
    this.selectedImage = this.currentImages[this.currentIndex] ?? url;
  }

  closeImage(): void {
    this.selectedImage = null;
    this.currentImages = [];
    this.currentIndex = 0;
  }

  nextImage(): void {
    if (!this.currentImages.length) return;
    this.currentIndex = (this.currentIndex + 1) % this.currentImages.length;
    this.selectedImage = this.currentImages[this.currentIndex];
  }

  prevImage(): void {
    if (!this.currentImages.length) return;
    this.currentIndex = (this.currentIndex - 1 + this.currentImages.length) % this.currentImages.length;
    this.selectedImage = this.currentImages[this.currentIndex];
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent): void {
    if (this.selectedImage) {
      if (event.key === 'ArrowRight') { this.nextImage(); event.preventDefault(); }
      else if (event.key === 'ArrowLeft') { this.prevImage(); event.preventDefault(); }
      else if (event.key === 'Escape') { this.closeImage(); event.preventDefault(); }
      return;
    }
    if (event.key === 'Escape') {
      if (this.showTycModal) this.closeTyc();
      else if (this.showDetailModal) this.closeDetail();
    }
  }
}
