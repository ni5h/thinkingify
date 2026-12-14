import { afterNextRender, Component, ElementRef, input, NgZone, inject, output, signal, viewChild } from '@angular/core';

interface GoogleSignIn {
  initialize(options: { client_id: string; callback: (answer: { credential: string }) => void }): void;
  renderButton(where: HTMLElement, look: Record<string, string | number>): void;
}
type WindowWithGoogle = Window & { google?: { accounts?: { id?: GoogleSignIn } } };

const SCRIPT = 'https://accounts.google.com/gsi/client';

// Google's own "Continue with Google" button. Google's code is only loaded on
// the sign-in page, never on the pages children use.
@Component({
  selector: 'app-google-button',
  standalone: true,
  template: `
    <div class="flex min-h-11 justify-center" #place></div>
    @if (failed()) {
      <p class="mt-2 text-sm text-muted" role="status">Google sign-in couldn't load. Check your connection and refresh the page.</p>
    }
  `,
})
export class GoogleButtonComponent {
  readonly clientId = input.required<string>();
  readonly signedIn = output<string>(); // Google's proof of who signed in

  readonly failed = signal(false);
  private readonly place = viewChild.required<ElementRef<HTMLElement>>('place');
  private readonly zone = inject(NgZone);

  constructor() {
    afterNextRender(() => {
      this.loadGoogle().then(
        (google) => {
          google.initialize({
            client_id: this.clientId(),
            callback: ({ credential }) => this.zone.run(() => this.signedIn.emit(credential)),
          });
          google.renderButton(this.place().nativeElement, { type: 'standard', size: 'large', theme: 'outline', text: 'continue_with', width: 300 });
        },
        () => this.failed.set(true),
      );
    });
  }

  private loadGoogle(): Promise<GoogleSignIn> {
    const ready = () => (window as WindowWithGoogle).google?.accounts?.id;
    return new Promise((resolve, reject) => {
      const already = ready();
      if (already) return resolve(already);
      const script = document.createElement('script');
      script.src = SCRIPT;
      script.async = true;
      script.onload = () => {
        const google = ready();
        google ? resolve(google) : reject();
      };
      script.onerror = () => reject();
      document.head.append(script);
    });
  }
}
