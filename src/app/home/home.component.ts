import {

  Component,

  OnInit,

  OnDestroy,

  AfterViewInit,

  ElementRef,

  ViewChild,

  CUSTOM_ELEMENTS_SCHEMA,

  Inject,

  PLATFORM_ID,

  ChangeDetectorRef,

} from '@angular/core';

import { CommonModule, isPlatformBrowser } from '@angular/common';

import { HttpClient, HttpClientModule } from '@angular/common/http';

import { RouterLink } from '@angular/router';

import { forkJoin, of, Observable } from 'rxjs';

import { catchError } from 'rxjs/operators';
import { API } from '../config/api.config';
import { resolveMediaUrl, parseMediaUrls } from '../shared/media.util';
import { getHeroSlidesForView, getPageBanner, parseLandingConfig, StatItem } from '../shared/landing-config.util';
import { MediaCarouselComponent } from '../shared/media-carousel/media-carousel.component';



interface Servicio {

  id: number;

  nombre: string;

  imagen: string;

  imagenes: string[];

  url?: string;

}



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



interface HeroSlide {

  tag: string;

  title: string;

  subtitle: string;

  image: string;

}



@Component({

  selector: 'app-home',

  standalone: true,

  schemas: [CUSTOM_ELEMENTS_SCHEMA],

  templateUrl: './home.component.html',

  styleUrls: ['./home.component.css'],

  imports: [CommonModule, HttpClientModule, RouterLink, MediaCarouselComponent],

})

export class HomeComponent implements OnInit, AfterViewInit, OnDestroy {

  @ViewChild('homeRoot') homeRoot!: ElementRef<HTMLElement>;



  showLoader = true;

  loaderExiting = false;

  pageReady = false;

  loadProgress = 0;



  loadingServicios = true;

  loadingAbout = true;

  servicios: Servicio[] = [];

  about: About | null = null;



  currentSlide = 0;

  private slideTimer?: ReturnType<typeof setInterval>;

  private observer?: IntersectionObserver;

  private loaderTimeout?: ReturnType<typeof setTimeout>;

  private readonly minLoaderMs = 1400;



  marqueeItems = [

    'Matrimonios', 'Quinceañeros', 'Corporativos', 'Aniversarios',

    'Baby Showers', 'Graduaciones', 'Matrimonios', 'Quinceañeros',

    'Corporativos', 'Aniversarios', 'Baby Showers', 'Graduaciones',

  ];



  heroSlides: HeroSlide[] = [

    {

      tag: 'Matrimonios',

      title: 'Hacemos de tu boda un recuerdo inolvidable',

      subtitle: 'Cada detalle pensado para contar tu historia de amor con elegancia y calidez.',

      image: '/assets/images/banner-3.jpg',

    },

    {

      tag: 'Eventos corporativos',

      title: 'Experiencias que inspiran y conectan',

      subtitle: 'Producción integral para empresas que buscan impacto, orden y excelencia.',

      image: '/assets/images/banner_servicios.jpg',

    },

    {

      tag: 'Celebraciones',

      title: 'Momentos únicos, recuerdos para siempre',

      subtitle: 'Quinceañeros, aniversarios y fiestas con la magia que tu evento merece.',

      image: '/assets/images/banner_nosotros.jpg',

    },

  ];



  stats: StatItem[] = [

    { value: '+500', numericValue: 500, prefix: '+', suffix: '', label: 'Eventos realizados', animate: true, displayValue: '+500' },

    { value: '+15', numericValue: 15, prefix: '+', suffix: '', label: 'Años de experiencia', animate: true, displayValue: '+15' },

    { value: '100%', label: 'Compromiso personal', animate: false, displayValue: '100%' },

    { value: '360°', label: 'Producción integral', animate: false, displayValue: '360°' },

  ];

  private statsAnimated = false;

  ctaBannerUrl = '/assets/images/banner_presupuestador.jpg';



  pillars = [

    {

      icon: 'solar:clipboard-list-bold',

      title: 'Planificación experta',

      text: 'Coordinamos cada etapa con precisión para que tú solo disfrutes el momento.',

    },

    {

      icon: 'solar:home-smile-bold',

      title: 'Locales exclusivos',

      text: 'Espacios seleccionados que se adaptan al estilo y escala de tu celebración.',

    },

    {

      icon: 'solar:chef-hat-bold',

      title: 'Banquetería & decoración',

      text: 'Ambientación, gastronomía y detalles que elevan la experiencia de tus invitados.',

    },

    {

      icon: 'solar:headphones-round-bold',

      title: 'Acompañamiento total',

      text: 'Un equipo dedicado antes, durante y después de tu evento.',

    },

  ];



  processSteps = [

    { step: '01', title: 'Consulta', text: 'Escuchamos tu visión, necesidades y presupuesto.' },

    { step: '02', title: 'Diseño', text: 'Creamos una propuesta personalizada y detallada.' },

    { step: '03', title: 'Producción', text: 'Coordinamos proveedores, locales y cada detalle.' },

    { step: '04', title: 'Celebración', text: 'Tu evento fluye impecablemente. Tú solo disfrutas.' },

  ];



  private apiUrl = `${API.evento}/getall`;

  private apiUrlAbout = API.blog;

  private loadStartedAt = 0;

  private dataReady = false;

  private assetsReady = false;



  constructor(

    private http: HttpClient,

    @Inject(PLATFORM_ID) private platformId: object,

    private cdr: ChangeDetectorRef,

  ) {}



  ngOnInit(): void {

    if (isPlatformBrowser(this.platformId)) {

      document.body.classList.add('ayllu-loading-active');

    }



    this.loadStartedAt = Date.now();

    this.animateProgress(15);

    this.loadPageData();

  }



  ngAfterViewInit(): void {

    // Observer se inicializa al terminar el loader

  }



  ngOnDestroy(): void {

    this.clearSlideTimer();

    this.observer?.disconnect();

    if (this.loaderTimeout) clearTimeout(this.loaderTimeout);



    if (isPlatformBrowser(this.platformId)) {

      document.body.classList.remove('ayllu-loading-active');

    }

  }



  goToSlide(index: number): void {

    this.currentSlide = index;

  }



  nextSlide(): void {

    this.currentSlide = (this.currentSlide + 1) % this.heroSlides.length;

  }



  private clearSlideTimer(): void {

    if (this.slideTimer) {

      clearInterval(this.slideTimer);

      this.slideTimer = undefined;

    }

  }



  private startSlideTimer(): void {

    this.clearSlideTimer();

    this.slideTimer = setInterval(() => this.nextSlide(), 7000);

  }



  private animateProgress(target: number): void {

    if (target > this.loadProgress) {

      this.loadProgress = target;

    }

  }



  private preloadHeroImages(): void {

    if (!isPlatformBrowser(this.platformId)) {

      this.assetsReady = true;

      return;

    }



    const urls = this.heroSlides.map((s) => s.image);

    let loaded = 0;



    const done = () => {

      loaded++;

      this.animateProgress(15 + Math.round((loaded / urls.length) * 45));

      if (loaded >= urls.length) {

        this.assetsReady = true;

        this.tryFinishLoading();

      }

    };



    urls.forEach((url) => {

      const img = new Image();

      img.onload = done;

      img.onerror = done;

      img.src = url;

    });

  }



  private loadPageData(): void {

    forkJoin({

      servicios: this.http.get<any>(this.apiUrl).pipe(catchError(() => of({ data: [] }))),

      about: this.http.get<any>(`${this.apiUrlAbout}/getbyid/1`).pipe(catchError(() => of({ data: null }))),

    }).subscribe(({ servicios, about }) => {

      this.servicios = (servicios.data || []).map((s: any) => {
        const imagenes = parseMediaUrls(s.fotosUrls ?? s.fotos);
        return {
          ...s,
          id: s.eventoID,
          imagenes,
          imagen: imagenes[0] || '/assets/images/default.jpg',
        };
      });

      this.about = about.data;
      if (this.about?.imagenesUrls?.length) {
        this.about.imagenesUrls = this.about.imagenesUrls.map((u: string) => resolveMediaUrl(u));
      }

      const landingConfig = parseLandingConfig(this.about?.landingConfig);
      this.heroSlides = getHeroSlidesForView(landingConfig).map((s) => ({
        tag: s.tag,
        title: s.title,
        subtitle: s.subtitle,
        image: s.imageUrl,
      }));
      this.stats = landingConfig.stats;
      this.ctaBannerUrl = getPageBanner(landingConfig, 'homeCta');
      this.preloadHeroImages();

      this.loadingServicios = false;

      this.loadingAbout = false;

      this.animateProgress(85);

      this.dataReady = true;

      this.tryFinishLoading();

    });

  }



  private tryFinishLoading(): void {

    if (!this.dataReady || !this.assetsReady) return;



    const elapsed = Date.now() - this.loadStartedAt;

    const remaining = Math.max(0, this.minLoaderMs - elapsed);



    this.animateProgress(100);



    this.loaderTimeout = setTimeout(() => this.dismissLoader(), remaining);

  }



  private dismissLoader(): void {

    this.loaderExiting = true;



    setTimeout(() => {

      this.showLoader = false;

      this.pageReady = true;



      if (isPlatformBrowser(this.platformId)) {

        document.body.classList.remove('ayllu-loading-active');

      }



      this.startSlideTimer();

      this.initRevealObserver();

    }, 700);

  }



  private initRevealObserver(): void {

    if (!isPlatformBrowser(this.platformId)) return;



    this.observer = new IntersectionObserver(

      (entries) => {

        entries.forEach((entry) => {

          if (entry.isIntersecting) {

            entry.target.classList.add('is-visible');

            if (entry.target.classList.contains('ayllu-stats')) {
              this.animateStats();
            }

            this.observer?.unobserve(entry.target);

          }

        });

      },

      { threshold: 0.1, rootMargin: '0px 0px -32px 0px' }

    );



    requestAnimationFrame(() => {

      this.homeRoot?.nativeElement

        .querySelectorAll('.reveal')

        .forEach((el) => this.observer!.observe(el));

    });

  }

  get collageImages(): string[] {
    if (this.about?.imagenesUrls?.length) {
      return this.about.imagenesUrls;
    }
    return ['/assets/images/equipo_ayllu.jpeg'];
  }

  private animateStats(): void {
    if (!isPlatformBrowser(this.platformId) || this.statsAnimated) return;
    this.statsAnimated = true;

    this.stats.forEach((stat, index) => {
      if (!stat.animate || stat.numericValue == null) {
        stat.displayValue = stat.value;
        return;
      }

      const target = stat.numericValue;
      const prefix = stat.prefix || '';
      const suffix = stat.suffix || '';
      const duration = 1800;
      const start = performance.now() + index * 120;

      const tick = (now: number) => {
        const elapsed = now - start;
        if (elapsed < 0) {
          requestAnimationFrame(tick);
          return;
        }
        const progress = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(target * eased);
        stat.displayValue = `${prefix}${current}${suffix}`;
        this.cdr.markForCheck();
        if (progress < 1) requestAnimationFrame(tick);
      };

      requestAnimationFrame(tick);
    });

  }

}


