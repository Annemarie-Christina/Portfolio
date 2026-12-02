import { Component, input, output, signal } from '@angular/core';

@Component({
  selector: 'app-hero',
  templateUrl: './hero.html',
  styleUrl: './hero.scss',
})
export class Hero {
  readonly currentLang = input<'EN' | 'DE'>('EN');
  readonly activeSection = input<string>('why-me');
  readonly isMenuOpen = input<boolean>(false);

  readonly sectionSelect = output<{ sectionId: string; event?: Event }>();
  readonly languageChange = output<'EN' | 'DE'>();
  readonly mobileMenuToggle = output<void>();

  protected readonly isClicked = signal(false);

  protected toggleClicked(): void {
    this.isClicked.update((val) => !val);
  }

  protected toggleMobileMenu(): void {
    this.mobileMenuToggle.emit();
  }

  protected scrollToSection(sectionId: string, event?: Event): void {
    this.sectionSelect.emit({ sectionId, event });
  }

  protected setLanguage(lang: 'EN' | 'DE'): void {
    this.languageChange.emit(lang);
  }
}
