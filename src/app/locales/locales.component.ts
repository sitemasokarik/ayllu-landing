import { Component, OnInit, CUSTOM_ELEMENTS_SCHEMA, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { Observable } from 'rxjs';
import { RouterOutlet } from '@angular/router';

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
  imports: [CommonModule, HttpClientModule, RouterOutlet],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './locales.component.html',
  styleUrls: ['./locales.component.css']
})
export class LocalesComponent implements OnInit {
  loading = true;
  locales: Local[] = [];

  selectedImage: string | null = null;
  currentImages: string[] = [];
  currentIndex: number = 0;

  private apiUrl = 'https://aylluperuback.premiumasp.net/api/v1/local/getall';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadLocales();
  }

  getAllLocales(): Observable<any> {
    return this.http.get<any>(this.apiUrl);
  }

  // abrir imagen: pasamos todas las imágenes del local
  openImage(url: string, images: string[]) {
    this.currentImages = Array.isArray(images) ? images : [];
    // si por alguna razón el url no está exactamente en el array, forzamos index 0
    const idx = this.currentImages.indexOf(url);
    this.currentIndex = idx !== -1 ? idx : 0;
    this.selectedImage = this.currentImages[this.currentIndex] ?? url;
  }

  closeImage() {
    this.selectedImage = null;
    this.currentImages = [];
    this.currentIndex = 0;
  }

  nextImage() {
    if (!this.currentImages || this.currentImages.length === 0) return;
    this.currentIndex = (this.currentIndex + 1) % this.currentImages.length;
    this.selectedImage = this.currentImages[this.currentIndex];
  }

  prevImage() {
    if (!this.currentImages || this.currentImages.length === 0) return;
    this.currentIndex = (this.currentIndex - 1 + this.currentImages.length) % this.currentImages.length;
    this.selectedImage = this.currentImages[this.currentIndex];
  }

  // Soporte de teclado: flechas y ESC
  @HostListener('window:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent) {
    if (!this.selectedImage) return;

    if (event.key === 'ArrowRight') {
      this.nextImage();
      event.preventDefault();
    } else if (event.key === 'ArrowLeft') {
      this.prevImage();
      event.preventDefault();
    } else if (event.key === 'Escape') {
      this.closeImage();
      event.preventDefault();
    }
  }

  loadLocales(): void {
    this.getAllLocales().subscribe({
      next: (res) => {
        console.log('Respuesta completa de la API:', res);
        // Filtramos solo los locales activos
        this.locales = (res.data || []).filter((local: Local) => local.estado === true);
        this.loading = false;
      },
      error: (err) => {
        console.error('Error al cargar locales:', err);
        this.loading = false;
      }
    });
  }
}
