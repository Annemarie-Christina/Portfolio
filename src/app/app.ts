import { Component, signal, OnInit, OnDestroy, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { SmoothScrollService } from './shared/services/smooth-scroll.service';
import { Hero } from './features/hero/hero';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
  imports: [FormsModule, Hero],
})
export class App implements OnInit, OnDestroy {
  protected readonly smoothScrollService = inject(SmoothScrollService);
  private readonly http = inject(HttpClient);
  protected readonly title = signal('portfolio-app');
  protected readonly currentLang = signal<'EN' | 'DE'>(this.getInitialLanguage());
  protected readonly activeProject = signal<number>(1);
  protected readonly showLegalNotice = signal(this.isInitialLegalNoticePath());
  protected readonly locationText = signal('');
  protected readonly activeState = signal<'location' | 'remote' | 'relocate'>('location');
  protected readonly isMenuOpen = signal(false);
  protected readonly activeSection = signal<string>('why-me');
  private animTimeoutId: any;
  private readonly onPopState = () => {
    const isLegal = this.isLegalNoticePath(window.location.pathname);
    this.applyLegalNoticeState(isLegal, false);
  };

  ngOnInit() {
    this.restoreLanguage();
    this.smoothScrollService.init();
    this.startTypewriterAnimation();

    if (typeof window !== 'undefined') {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
      window.addEventListener('popstate', this.onPopState);

      if (this.isLegalNoticePath(window.location.pathname)) {
        window.scrollTo(0, 0);
        this.applyLegalNoticeState(true, false);
      }
    }
  }

  ngOnDestroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('popstate', this.onPopState);
    }
    this.smoothScrollService.destroy();
    if (this.animTimeoutId) {
      clearTimeout(this.animTimeoutId);
    }
  }

  private isLegalNoticePath(pathname: string): boolean {
    const normalized = pathname.replace(/\/+$/, '').toLowerCase();
    return (
      normalized === '/imprint' ||
      normalized === '/impressum' ||
      normalized === '/privacy' ||
      normalized === '/legal-notice'
    );
  }

  private isInitialLegalNoticePath(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }
    return this.isLegalNoticePath(window.location.pathname);
  }

  private getInitialLanguage(): 'EN' | 'DE' {
    try {
      const saved = window.localStorage?.getItem('portfolio_lang');
      if (saved === 'DE' || saved === 'EN') {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'EN';
  }

  private restoreLanguage() {
    this.currentLang.set(this.getInitialLanguage());
  }

  private startTypewriterAnimation() {
    let state: 'location' | 'remote' | 'relocate' = 'location';
    let charIndex = 0;
    let isDeleting = false;

    const runTypewriter = () => {
      const isDe = this.currentLang() === 'DE';
      
      // Determine target text based on state and language
      let targetText = '';
      if (state === 'location') {
        targetText = isDe ? 'Ich wohne in Bochum...' : 'I am located in Bochum...';
      } else if (state === 'remote') {
        targetText = isDe ? 'Ich bin offen für Remote...' : 'I am open to work remote...';
      } else {
        targetText = isDe ? 'Ich bin umzugsbereit...' : 'I am open to relocate...';
      }

      // Update state icon early when starting to type the new state
      if (!isDeleting && charIndex === 0) {
        this.activeState.set(state);
      }

      if (isDeleting) {
        // Erase character
        this.locationText.set(targetText.substring(0, charIndex));
        charIndex--;
        
        if (charIndex < 0) {
          isDeleting = false;
          charIndex = 0;
          // Toggle state
          if (state === 'location') {
            state = 'remote';
          } else if (state === 'remote') {
            state = 'relocate';
          } else {
            state = 'location';
          }
          this.activeState.set(state);
          this.animTimeoutId = setTimeout(runTypewriter, 500); // Wait 500ms before typing next
        } else {
          this.animTimeoutId = setTimeout(runTypewriter, 40); // Erase speed
        }
      } else {
        // Type character
        this.locationText.set(targetText.substring(0, charIndex + 1));
        charIndex++;

        if (charIndex === targetText.length) {
          isDeleting = true;
          this.animTimeoutId = setTimeout(runTypewriter, 3000); // Wait 3s at full text
        } else {
          this.animTimeoutId = setTimeout(runTypewriter, 80); // Typing speed
        }
      }
    };

    runTypewriter();
  }

  protected getHighlightLength(): number {
    const isDe = this.currentLang() === 'DE';
    if (this.activeState() === 'location') {
      return isDe ? 9 : 4; // "Ich wohne" (9) or "I am" (4)
    } else {
      return isDe ? 7 : 4; // "Ich bin" (7) or "I am" (4)
    }
  }

  protected getFullStateText(): string {
    const isDe = this.currentLang() === 'DE';
    const state = this.activeState();
    if (state === 'location') {
      return isDe ? 'Ich wohne in Bochum...' : 'I am located in Bochum...';
    } else if (state === 'remote') {
      return isDe ? 'Ich bin offen für Remote...' : 'I am open to work remote...';
    } else {
      return isDe ? 'Ich bin umzugsbereit...' : 'I am open to relocate...';
    }
  }

  protected getLongestStateText(): string {
    return this.currentLang() === 'DE'
      ? 'Ich bin offen für Remote...'
      : 'I am open to work remote...';
  }

  protected getLongestHighlightLength(): number {
    return this.currentLang() === 'DE' ? 7 : 4;
  }


  // Contact Form model fields
  protected contactName = '';
  protected contactEmail = '';
  protected contactMessage = '';
  protected contactPrivacy = false;
  protected formSubmitted = signal(false);

  toggleMobileMenu() {
    this.isMenuOpen.update(val => !val);
    if (this.isMenuOpen()) {
      this.smoothScrollService.scrollTo(0);
    }
  }

  toggleLegalNotice(show: boolean, event?: Event) {
    if (event) {
      event.preventDefault();
    }
    this.applyLegalNoticeState(show, true);
  }

  private applyLegalNoticeState(show: boolean, updateHistory: boolean) {
    this.showLegalNotice.set(show);
    if (show) {
      document.body.style.overflow = 'hidden';
      this.smoothScrollService.stop();
      if (updateHistory && typeof window !== 'undefined' && !this.isLegalNoticePath(window.location.pathname)) {
        window.history.pushState({ legalNotice: true }, '', '/imprint');
      }
      if (typeof document !== 'undefined') {
        setTimeout(() => {
          document.querySelector('.modal-overlay')?.scrollTo?.(0, 0);
          document.querySelector('.modal-scroll-content')?.scrollTo?.(0, 0);
        }, 0);
      }
    } else {
      document.body.style.overflow = '';
      this.smoothScrollService.start();
      if (updateHistory && typeof window !== 'undefined' && this.isLegalNoticePath(window.location.pathname)) {
        window.history.pushState({}, '', '/');
      }
    }
  }

  setLanguage(lang: 'EN' | 'DE') {
    this.currentLang.set(lang);
    try {
      window.localStorage?.setItem('portfolio_lang', lang);
    } catch {
      // Ignore storage errors
    }
  }

  setActiveProject(id: number) {
    this.activeProject.set(id);
  }

  scrollToSection(sectionId: string, event?: Event) {
    if (event) {
      event.preventDefault();
    }
    const wasLegalOpen = this.showLegalNotice();
    if (wasLegalOpen) {
      this.toggleLegalNotice(false);
    }
    if (this.isMenuOpen()) {
      this.isMenuOpen.set(false);
    }
    const cleanId = sectionId.startsWith('#') ? sectionId : `#${sectionId}`;
    const sectionName = cleanId.replace('#', '');
    this.activeSection.set(sectionName);
    if (wasLegalOpen) {
      setTimeout(() => this.smoothScrollService.scrollTo(cleanId), 0);
    } else {
      this.smoothScrollService.scrollTo(cleanId);
    }
  }

  scrollToTop(event?: Event) {
    if (event) {
      event.preventDefault();
    }
    const wasLegalOpen = this.showLegalNotice();
    if (wasLegalOpen) {
      this.toggleLegalNotice(false);
    }
    if (this.isMenuOpen()) {
      this.isMenuOpen.set(false);
    }
    this.activeSection.set('why-me');
    if (wasLegalOpen) {
      setTimeout(() => this.smoothScrollService.scrollTo(0, { immediate: true }), 0);
    } else {
      this.smoothScrollService.scrollTo(0);
    }
  }

  post = {
    endPoint: 'sendMail.php',
    body: (payload: any) => JSON.stringify(payload),
    options: {
      headers: {
        'Content-Type': 'text/plain',
      },
      responseType: 'text' as const,
    },
  };

  isContactFormValid(form: NgForm): boolean {
    return Boolean(
      form.valid &&
      this.contactName.trim().length > 0 &&
      this.contactEmail.trim().length > 0 &&
      this.contactMessage.trim().length > 0 &&
      this.contactPrivacy
    );
  }

  onSubmitForm(form: NgForm) {
    if (this.isContactFormValid(form)) {
      const contactData = {
        name: this.contactName.trim(),
        email: this.contactEmail.trim(),
        message: this.contactMessage.trim(),
      };

      this.http.post(this.post.endPoint, this.post.body(contactData), this.post.options).subscribe({
        next: () => {
          this.formSubmitted.set(true);
          setTimeout(() => {
            form.resetForm();
            this.contactName = '';
            this.contactEmail = '';
            this.contactMessage = '';
            this.contactPrivacy = false;
            this.formSubmitted.set(false);
          }, 3000);
        },
        error: (error) => {
          console.error(error);
        },
      });
    } else {
      // Mark all fields as touched to trigger validation visuals
      if (form && form.controls) {
        Object.keys(form.controls).forEach(key => {
          form.controls[key].markAsTouched();
        });
      }
    }
  }
}
