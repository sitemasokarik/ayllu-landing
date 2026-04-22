import { Component, OnInit, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { WorldMapComponent } from '../world-map/world-map.component';
import { NgApexchartsModule } from 'ng-apexcharts';
import { BreadcrumbComponent } from '../breadcrumb/breadcrumb.component';
import { Observable } from "rxjs";

interface About {
  blogID: number;
  descripcion: string;
  titulo: string;
  imagenesUrls: string[];
  valores: any[];
}


@Component({
  selector: 'app-nosotros',
  imports: [CommonModule, HttpClientModule, NgApexchartsModule, BreadcrumbComponent, WorldMapComponent],
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './nosotros.component.html',
  styleUrl: './nosotros.component.css'
})
export class NosotrosComponent implements OnInit  {
private apiUrlAbout = 'https://aylluperuback.premiumasp.net/api/v1/blog';

  constructor(private http: HttpClient) {}
    ngOnInit(): void {
      this.loadAbout();
    }
  getBlogById(id: number): Observable<{data: About}> {
    return this.http.get<{data: About}>(`${this.apiUrlAbout}/getbyid/${id}`);
  }

  
  loading = true;
  about: any = null;

  loadAbout(): void {
    this.getBlogById(1).subscribe({
      next: (res: any) => {
        this.about = res.data;
      },
      error: err => console.error('Error al cargar about:', err)
    });
  }
}
