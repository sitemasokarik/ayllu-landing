import { CommonModule } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA, Input, OnDestroy, OnInit } from '@angular/core';

@Component({
  selector: 'app-media-carousel',
  standalone: true,
  imports: [CommonModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './media-carousel.component.html',
  styleUrl: './media-carousel.component.css',
})
export class MediaCarouselComponent implements OnInit, OnDestroy {
  @Input() images: string[] = [];
  @Input() alt = 'Imagen';
  @Input() autoPlayMs = 5000;
  @Input() showControls = true;
  @Input() compact = false;

  currentIndex = 0;
  private timer: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    if (this.images?.length > 1 && this.autoPlayMs > 0) {
      this.timer = setInterval(() => this.next(true), this.autoPlayMs);
    }
  }

  ngOnDestroy(): void {
    this.clearTimer();
  }

  get hasMultiple(): boolean {
    return (this.images?.length ?? 0) > 1;
  }

  get currentImage(): string {
    return this.images?.[this.currentIndex] ?? '';
  }

  prev(event?: Event): void {
    event?.stopPropagation();
    if (!this.hasMultiple) return;
    this.currentIndex = (this.currentIndex - 1 + this.images.length) % this.images.length;
    this.restartTimer();
  }

  next(fromAuto = false, event?: Event): void {
    event?.stopPropagation();
    if (!this.hasMultiple) return;
    this.currentIndex = (this.currentIndex + 1) % this.images.length;
    if (!fromAuto) this.restartTimer();
  }

  goTo(index: number, event?: Event): void {
    event?.stopPropagation();
    if (index < 0 || index >= this.images.length) return;
    this.currentIndex = index;
    this.restartTimer();
  }

  private restartTimer(): void {
    if (!this.hasMultiple || this.autoPlayMs <= 0) return;
    this.clearTimer();
    this.timer = setInterval(() => this.next(true), this.autoPlayMs);
  }

  private clearTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
