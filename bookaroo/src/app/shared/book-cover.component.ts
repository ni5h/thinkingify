import { Component, computed, input } from '@angular/core';

// 🎨 The colours our covers can be. Add or swap colours here, Neo!
const COVER_COLOURS = ['#2F5DA8', '#7A3FC4', '#C2410C', '#0F766E', '#BE185D', '#1E3A8A', '#A16207', '#15803D'];

// Draws a book cover from the book's title. The same title always gets the
// same colour, so a book looks the same everywhere in Bookaroo.
@Component({
  selector: 'app-book-cover',
  standalone: true,
  template: `
    <div
      class="relative flex aspect-[2/3] w-full flex-col justify-between overflow-hidden rounded-lg text-white shadow-md"
      [class]="small() ? 'py-2 pl-4 pr-1' : 'py-3 pl-5 pr-3'"
      [style.background-color]="colour()">
      <span class="absolute inset-y-0 left-0 w-2 bg-black/25" aria-hidden="true"></span>
      <p class="break-words font-display leading-tight" [class.text-xs]="small()" [class.text-base]="!large() && !small()" [class.line-clamp-5]="!large()" [class.text-3xl]="large()">{{ title() }}</p>
      <p class="line-clamp-2 opacity-90" [class.text-xs]="!large()" [class.text-base]="large()">{{ author() }}</p>
    </div>
  `,
})
export class BookCoverComponent {
  readonly title = input.required<string>();
  readonly author = input('');
  readonly large = input(false);
  readonly small = input(false);

  readonly colour = computed(() => {
    const total = [...this.title()].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
    return COVER_COLOURS[total % COVER_COLOURS.length];
  });
}
