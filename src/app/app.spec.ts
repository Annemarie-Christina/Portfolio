import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { App } from './app';

describe('App', () => {
  beforeAll(() => {
    window.scrollTo = vi.fn();
  });

  beforeEach(async () => {
    window.history.replaceState({}, '', '/');
    window.localStorage.clear();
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

  it('should keep contact submit button disabled until all fields and privacy checkbox are valid', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const nameInput = compiled.querySelector('#name') as HTMLInputElement;
    const emailInput = compiled.querySelector('#email') as HTMLInputElement;
    const messageInput = compiled.querySelector('#message') as HTMLTextAreaElement;
    const privacyCheckbox = compiled.querySelector('input[name="privacy"]') as HTMLInputElement;
    const submitBtn = compiled.querySelector('.btn-submit') as HTMLButtonElement;

    expect(submitBtn.disabled).toBe(true);

    nameInput.value = 'Björn Daigger';
    nameInput.dispatchEvent(new Event('input'));
    emailInput.value = 'bjoern.daigger@developerakademie.com';
    emailInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(submitBtn.disabled).toBe(true);

    messageInput.value = 'Schicke Page';
    messageInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(submitBtn.disabled).toBe(true);

    privacyCheckbox.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(submitBtn.disabled).toBe(false);
  });

  it('should update URL to /imprint and stay on Imprint & Privacy after reload', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const app = fixture.componentInstance;

    app.setLanguage('DE');
    app.toggleLegalNotice(true);
    expect(window.location.pathname).toBe('/imprint');
    expect(app['showLegalNotice']()).toBe(true);

    // Simulate a full page reload on /imprint
    const reloadedFixture = TestBed.createComponent(App);
    reloadedFixture.detectChanges();
    const reloadedApp = reloadedFixture.componentInstance;
    expect(reloadedApp['showLegalNotice']()).toBe(true);
    expect(reloadedApp['currentLang']()).toBe('DE');

    // Closing restores root URL
    reloadedApp.toggleLegalNotice(false);
    expect(window.location.pathname).toBe('/');
    expect(reloadedApp['showLegalNotice']()).toBe(false);
  });
});
