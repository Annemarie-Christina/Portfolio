import { Component, signal, OnInit, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
  imports: [FormsModule],
})
export class App implements OnInit, OnDestroy {
  protected readonly title = signal('portfolio-app');
  protected readonly isClicked = signal(false);
  protected readonly currentLang = signal<'EN' | 'DE'>('EN');
  protected readonly activeProject = signal<number>(1);
  protected readonly showLegalNotice = signal(false);
  protected readonly locationText = signal('');
  protected readonly activeState = signal<'location' | 'remote' | 'relocate'>('location');
  protected readonly isMenuOpen = signal(false);
  protected readonly activeSection = signal<string>('why-me');
  private animTimeoutId: any;

  ngOnInit() {
    this.startTypewriterAnimation();
  }

  ngOnDestroy() {
    if (this.animTimeoutId) {
      clearTimeout(this.animTimeoutId);
    }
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


  // Contact Form model fields
  protected contactName = '';
  protected contactEmail = '';
  protected contactMessage = '';
  protected contactPrivacy = false;
  protected formSubmitted = signal(false);

  toggleMobileMenu() {
    this.isMenuOpen.update(val => !val);
    if (this.isMenuOpen()) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  toggleClicked() {
    this.isClicked.update(val => !val);
  }

  toggleLegalNotice(show: boolean) {
    this.showLegalNotice.set(show);
    if (show) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }

  setLanguage(lang: 'EN' | 'DE') {
    this.currentLang.set(lang);
  }

  setActiveProject(id: number) {
    this.activeProject.set(id);
  }

  scrollToTop() {
    document.getElementById('hero')?.scrollIntoView({ behavior: 'smooth' });
  }

  onSubmitForm(form: any) {
    if (form.valid && this.contactPrivacy) {
      console.log('Sending message:', {
        name: this.contactName,
        email: this.contactEmail,
        message: this.contactMessage,
      });
      this.formSubmitted.set(true);

      // Reset form after a brief visual confirmation
      setTimeout(() => {
        form.resetForm();
        this.contactName = '';
        this.contactEmail = '';
        this.contactMessage = '';
        this.contactPrivacy = false;
        this.formSubmitted.set(false);
      }, 3000);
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
