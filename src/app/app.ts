import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = signal('portfolio-app');
  protected readonly isClicked = signal(false);
  protected readonly currentLang = signal<'EN' | 'DE'>('EN');

  toggleClicked() {
    this.isClicked.update(val => !val);
  }

  setLanguage(lang: 'EN' | 'DE') {
    this.currentLang.set(lang);
  }
}
