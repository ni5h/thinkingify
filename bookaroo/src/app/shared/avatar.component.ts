import { Component, computed, input } from '@angular/core';

// Draws an avatar: an animal on a coloured circle, with an optional extra
// in the corner (like a crown or headphones).
@Component({
  selector: 'app-avatar',
  standalone: true,
  template: `
    <span
      class="relative inline-flex shrink-0 items-center justify-center rounded-full"
      [class]="large() ? 'h-24 w-24 text-5xl' : 'h-8 w-8 text-lg'"
      [style.background-color]="colour() || '#DDF1EE'"
      role="img"
      [attr.aria-label]="label()">
      <span aria-hidden="true">{{ animal() }}</span>
      @if (extra()) {
        <span
          class="absolute -bottom-1 -right-1 flex items-center justify-center rounded-full bg-white shadow"
          [class]="large() ? 'h-9 w-9 text-xl' : 'h-4 w-4 text-[9px]'"
          aria-hidden="true">{{ extra() }}</span>
      }
    </span>
  `,
})
export class AvatarComponent {
  readonly animal = input.required<string>();
  readonly colour = input<string | undefined>('');
  readonly extra = input<string | undefined>('');
  readonly name = input('');
  readonly large = input(false);

  readonly label = computed(() => (this.name() ? `${this.name()}'s avatar` : 'Avatar'));
}
