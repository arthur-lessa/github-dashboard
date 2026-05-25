import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import type {
  ContributionDay,
  ContributionWeek,
} from '../../shared/models/contribution.model';

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
] as const;

const WEEKDAY_ABBRS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'] as const;

interface CalendarDay {
  readonly date: string;
  readonly contributionCount: number;
  readonly color: string;
  readonly isEmpty: false;
}

interface EmptyDay {
  readonly isEmpty: true;
}

type DayCell = CalendarDay | EmptyDay;

export interface CalendarMonth {
  readonly name: string;
  readonly shortName: string;
  readonly total: number;
  readonly days: readonly DayCell[];
}

@Component({
  selector: 'app-contribution-heatmap',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatTooltipModule],
  templateUrl: './heatmap.component.html',
  styleUrl: './heatmap.component.scss',
})
export class HeatmapComponent {
  readonly weeks = input.required<readonly ContributionWeek[]>();
  readonly year  = input<number>();

  protected readonly weekdayAbbrs = WEEKDAY_ABBRS;

  /** Year that the middle of the calendar belongs to. */
  private readonly primaryYear = computed<number | null>(() => {
    const mid = this.weeks()[Math.floor(this.weeks().length / 2)];
    return mid?.contributionDays[0]
      ? new Date(mid.contributionDays[0].date).getFullYear()
      : null;
  });

  protected readonly calendarMonths = computed<readonly CalendarMonth[]>(() => {
    const py = this.primaryYear();
    if (!py) return [];

    // Flatten all days that belong to the primary year
    const allDays = this.weeks()
      .flatMap((w) => w.contributionDays)
      .filter((d) => new Date(d.date).getFullYear() === py);

    const result: CalendarMonth[] = [];

    for (let m = 0; m < 12; m++) {
      const monthDays = allDays
        .filter((d) => new Date(d.date).getMonth() === m)
        .sort((a, b) => a.date.localeCompare(b.date));

      const total = monthDays.reduce((s, d) => s + d.contributionCount, 0);

      // Monday-based offset for the 1st day of month
      const firstDate = new Date(py, m, 1);
      const dow = firstDate.getDay(); // 0=Sun,1=Mon,...,6=Sat
      const offset = dow === 0 ? 6 : dow - 1; // Mon=0..Sun=6

      const cells: DayCell[] = [];
      for (let i = 0; i < offset; i++) cells.push({ isEmpty: true });
      for (const d of monthDays) {
        cells.push({
          date: d.date,
          contributionCount: d.contributionCount,
          color: d.color,
          isEmpty: false,
        });
      }
      // Pad to exactly 42 cells (6 complete rows of 7) so grid-template-rows: repeat(6, 1fr) is uniform
      while (cells.length < 42) cells.push({ isEmpty: true });

      result.push({
        name: MONTH_NAMES[m] ?? '',
        shortName: MONTH_NAMES[m]?.slice(0, 3) ?? '',
        total,
        days: cells,
      });
    }

    return result;
  });

  protected cellColor(day: CalendarDay): string {
    return day.contributionCount > 0 ? day.color : 'var(--gh-cell-empty)';
  }

  protected cellTitle(day: CalendarDay): string {
    const [year, month, date] = day.date.split('-');
    const plural = day.contributionCount === 1 ? 'contribution' : 'contributions';
    return `${date}/${month}/${year} — ${day.contributionCount} ${plural}`;
  }
}
