import { Injectable, NgZone, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import Lenis, { ScrollToOptions } from 'lenis';

@Injectable({
  providedIn: 'root',
})
export class SmoothScrollService {
  private lenis: Lenis | null = null;
  private readonly ngZone = inject(NgZone);
  private readonly platformId = inject(PLATFORM_ID);

  /**
   * Initializes the Lenis smooth scroll instance inside the browser.
   * Runs inside NgZone.runOutsideAngular to avoid triggering Angular change detection
   * on every wheel event and animation frame.
   */
  init(): void {
    if (!isPlatformBrowser(this.platformId) || this.lenis) {
      return;
    }

    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function' ||
      typeof ResizeObserver === 'undefined'
    ) {
      return;
    }

    this.ngZone.runOutsideAngular(() => {
      this.lenis = new Lenis({
        autoRaf: true,
        smoothWheel: true,
        duration: 1.2,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        anchors: true,
        autoToggle: true,
      });
    });
  }

  /**
   * Smoothly scrolls to a target (number offset, CSS selector, or HTMLElement).
   */
  scrollTo(target: number | string | HTMLElement, options?: ScrollToOptions): void {
    if (this.lenis) {
      this.lenis.scrollTo(target, {
        duration: 1.2,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        ...options,
      });
    } else if (isPlatformBrowser(this.platformId)) {
      if (typeof target === 'number') {
        window.scrollTo?.({ top: target, behavior: 'smooth' });
      } else if (typeof target === 'string') {
        const el = document.querySelector(target);
        el?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      } else if (target instanceof HTMLElement) {
        target.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  /**
   * Pauses Lenis smooth scrolling (e.g. when an overlay modal is opened).
   */
  stop(): void {
    this.lenis?.stop();
  }

  /**
   * Resumes Lenis smooth scrolling (e.g. when an overlay modal is closed).
   */
  start(): void {
    this.lenis?.start();
  }

  /**
   * Cleans up the Lenis instance.
   */
  destroy(): void {
    if (this.lenis) {
      this.lenis.destroy();
      this.lenis = null;
    }
  }
}
