import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { App } from './app';

describe('App', () => {
  beforeAll(() => {
    window.scrollTo = vi.fn();
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should open legal notice when clicking privacy policy link', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    const privacyLink = compiled.querySelector('.privacy-link') as HTMLElement;
    expect(privacyLink).toBeTruthy();
    expect(fixture.componentInstance['showLegalNotice']()).toBe(false);
    privacyLink.click();
    fixture.detectChanges();
    expect(fixture.componentInstance['showLegalNotice']()).toBe(true);
    const modal = compiled.querySelector('.modal-card');
    expect(modal).toBeTruthy();

    // Close modal via back button
    const backBtn = compiled.querySelector('.legal-back-btn') as HTMLElement;
    backBtn.click();
    fixture.detectChanges();
    expect(fixture.componentInstance['showLegalNotice']()).toBe(false);

    // Switch to German and test Datenschutzerklärung link
    fixture.componentInstance.setLanguage('DE');
    fixture.detectChanges();
    const dePrivacyLink = compiled.querySelector('.privacy-link') as HTMLElement;
    expect(dePrivacyLink.textContent).toBe('Datenschutzerklärung');
    dePrivacyLink.click();
    fixture.detectChanges();
    expect(fixture.componentInstance['showLegalNotice']()).toBe(true);
  });

  it('should trigger smooth scroll when scrollToSection is called', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    const scrollSpy = vi.spyOn(app['smoothScrollService'], 'scrollTo');

    app.scrollToSection('skills');
    expect(app['activeSection']()).toBe('skills');
    expect(scrollSpy).toHaveBeenCalledWith('#skills');

    app.scrollToSection('#contact');
    expect(app['activeSection']()).toBe('contact');
    expect(scrollSpy).toHaveBeenCalledWith('#contact');
  });

  it('should trigger smooth scroll to top when scrollToTop is called', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    const scrollSpy = vi.spyOn(app['smoothScrollService'], 'scrollTo');

    app.scrollToTop();
    expect(scrollSpy).toHaveBeenCalledWith(0);
  });

  it('should close legal notice modal and mobile menu when navigating to section', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    app['showLegalNotice'].set(true);
    app['isMenuOpen'].set(true);

    app.scrollToSection('projects');
    expect(app['showLegalNotice']()).toBe(false);
    expect(app['isMenuOpen']()).toBe(false);
    expect(app['activeSection']()).toBe('projects');
  });
});
