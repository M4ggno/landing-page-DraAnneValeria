import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';

const FADE_MS = 500;

@Component({
  imports: [],
  selector: 'app-loader',
  styleUrl: './loader.css',
  templateUrl: './loader.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Loader {
  protected readonly hidden = signal(false);
  protected readonly removed = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);
    const timers: Array<ReturnType<typeof setTimeout>> = [];
    const schedule = (fn: () => void, ms: number): void => {
      timers.push(setTimeout(fn, ms));
    };
    destroyRef.onDestroy(() => timers.forEach((id) => clearTimeout(id)));

    const reduce =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
    const hideAt = reduce ? 300 : 1650;

    schedule(() => {
      this.hidden.set(true);
      // Desmonta o SVG animado do DOM depois do fade (encerra as animações infinitas).
      schedule(() => this.removed.set(true), reduce ? 0 : FADE_MS);
    }, hideAt);
  }
}
