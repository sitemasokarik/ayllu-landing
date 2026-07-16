import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map, shareReplay } from 'rxjs/operators';
import { API } from '../config/api.config';
import { createDefaultLandingConfig, LandingConfig, parseLandingConfig } from './landing-config.util';

@Injectable({ providedIn: 'root' })
export class LandingConfigService {
  private cache$?: Observable<LandingConfig>;

  constructor(private http: HttpClient) {}

  getConfig(): Observable<LandingConfig> {
    if (!this.cache$) {
      this.cache$ = this.http.get<any>(`${API.blog}/getbyid/1`).pipe(
        map((res) => parseLandingConfig(res?.data?.landingConfig ?? res?.data?.LandingConfig)),
        catchError(() => of(createDefaultLandingConfig())),
        shareReplay(1),
      );
    }
    return this.cache$;
  }

  clearCache(): void {
    this.cache$ = undefined;
  }
}