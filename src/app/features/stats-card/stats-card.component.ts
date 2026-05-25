import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-stats-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <div class="scard" [style.--accent]="accentColor()">
      <div class="scard__icon-wrap">
        @if (icon()) {
          <mat-icon class="scard__icon">{{ icon() }}</mat-icon>
        }
      </div>
      <div class="scard__body">
        <span class="scard__label">{{ label() }}</span>
        <span class="scard__value">{{ value() }}</span>
        @if (description()) {
          <span class="scard__description">{{ description() }}</span>
        }
      </div>
    </div>
  `,
  styles: [`
    .scard {
      --accent: var(--accent-blue);
      display: flex;
      align-items: flex-start;
      gap: 0.625rem;
      background: var(--surface-1);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 0.625rem 0.875rem;
      transition: border-color 0.2s, transform 0.15s;
      height: 100%;
    }
    .scard:hover {
      border-color: color-mix(in srgb, var(--accent) 50%, transparent);
      transform: translateY(-1px);
    }
    .scard__icon-wrap {
      width: 2rem;
      height: 2rem;
      border-radius: 8px;
      background: color-mix(in srgb, var(--accent) 15%, transparent);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .scard__icon {
      font-size: 1.1rem;
      width: 1.1rem;
      height: 1.1rem;
      color: var(--accent);
    }
    .scard__body {
      display: flex;
      flex-direction: column;
      min-width: 0;
      gap: 0.05rem;
    }
    .scard__label {
      font-size: 0.65rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--text-secondary);
    }
    .scard__value {
      font-size: 1.375rem;
      font-weight: 700;
      line-height: 1.2;
      color: var(--text-primary);
      letter-spacing: -0.02em;
    }
    .scard__description {
      font-size: 0.7rem;
      color: var(--text-muted);
      margin-top: 0.05rem;
      line-height: 1.35;
    }
  `],
})
export class StatsCardComponent {
  readonly label       = input.required<string>();
  readonly value       = input.required<string | number>();
  readonly description = input<string>();
  readonly icon        = input<string>();
  readonly accentColor = input<string>('var(--accent-blue)');
}
