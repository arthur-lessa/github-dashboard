import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { forkJoin, of } from 'rxjs';
import { map } from 'rxjs/operators';
import { GithubService } from '../../core/services/github.service';
import type {
  DashboardStats,
  GraphQlResponse,
  RawProfileData,
  RawYearData,
  UserProfile,
  YearContributions,
} from '../../shared/models/contribution.model';
import { HeatmapComponent } from '../contribution-heatmap/heatmap.component';
import { StatsCardComponent } from '../stats-card/stats-card.component';

interface BarDatum {
  readonly year: number;
  readonly total: number;
  readonly heightPercent: number;
  readonly formattedTotal: string;
  readonly deltaPercent: number | null;
}

@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatIconModule,
    FormsModule,
    SelectModule,
    StatsCardComponent,
    HeatmapComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  private readonly github = inject(GithubService);
  private readonly http = inject(HttpClient);

  protected readonly profile = httpResource<UserProfile>(
    () => ({
      url: this.github.endpoint,
      method: 'POST',
      headers: this.github.buildHeaders(),
      body: this.github.profileRequestBody(),
    }),
    {
      parse: (raw): UserProfile =>
        this.github.mapProfile(raw as GraphQlResponse<RawProfileData>),
    },
  );

  protected readonly years = rxResource<
    readonly YearContributions[],
    readonly number[] | undefined
  >({
    params: () =>
      this.profile.hasValue() ? this.profile.value().contributionYears : undefined,
    stream: ({ params }) => {
      if (!params.length) {
        return of<readonly YearContributions[]>([]);
      }
      return forkJoin(
        params.map((year) =>
          this.http
            .post<GraphQlResponse<RawYearData>>(
              this.github.endpoint,
              this.github.yearRequestBody(year),
              { headers: this.github.buildHeaders() },
            )
            .pipe(map((response) => this.github.mapYear(response, year))),
        ),
      );
    },
  });

  protected readonly user = computed<UserProfile | null>(() =>
    this.profile.hasValue() ? this.profile.value() : null,
  );

  protected readonly loading = computed(
    () => this.profile.isLoading() || this.years.isLoading(),
  );

  protected readonly error = computed<string | null>(() => {
    const failure = this.profile.error() ?? this.years.error();
    if (!failure) {
      return null;
    }
    if (failure instanceof HttpErrorResponse) {
      if (failure.status === 401) {
        return 'Token inválido ou ausente (HTTP 401). Confira o token e o scope read:user.';
      }
      return `Falha HTTP ${failure.status} ao consultar a API do GitHub.`;
    }
    return failure instanceof Error ? failure.message : 'Erro desconhecido.';
  });

  protected readonly stats = computed<DashboardStats | null>(() => {
    if (!this.profile.hasValue() || !this.years.hasValue()) {
      return null;
    }
    const years = this.years.value();
    if (!years.length) {
      return null;
    }
    return this.github.computeStats(years, this.profile.value().createdAt);
  });

  protected readonly selectedYear = linkedSignal<number | null>(() =>
    this.years.hasValue() ? (this.years.value()[0]?.year ?? null) : null,
  );

  protected readonly selectedYearData = computed<YearContributions | null>(() => {
    if (!this.years.hasValue()) {
      return null;
    }
    const year = this.selectedYear();
    return this.years.value().find((entry) => entry.year === year) ?? null;
  });

  protected readonly barData = computed<readonly BarDatum[]>(() => {
    if (!this.years.hasValue()) {
      return [];
    }
    const years = this.years.value();
    if (!years.length) {
      return [];
    }
    const sorted = [...years].sort((a, b) => a.year - b.year);
    const max = Math.max(...sorted.map((y) => y.totalContributions), 1);
    return sorted.map((yr, i) => {
      const prev = sorted[i - 1];
      const delta =
        prev && prev.totalContributions > 0
          ? Math.round(((yr.totalContributions - prev.totalContributions) / prev.totalContributions) * 100)
          : null;
      return {
        year: yr.year,
        total: yr.totalContributions,
        heightPercent: Math.max(4, Math.round((yr.totalContributions / max) * 100)),
        formattedTotal: this.formatNumber(yr.totalContributions),
        deltaPercent: delta,
      };
    });
  });

  protected readonly selectedYearTotal = computed(
    () => this.selectedYearData()?.totalContributions ?? 0,
  );

  /** Options array for the PrimeNG p-select. */
  protected readonly yearOptions = computed<{ label: string; value: number }[]>(() =>
    [...(this.user()?.contributionYears ?? [])].map((yr) => ({
      label: String(yr),
      value: yr,
    })),
  );

  protected formatNumber(value: number): string {
    return value.toLocaleString('pt-BR');
  }

  protected formatDelta(delta: number): string {
    return delta >= 0 ? `+${delta}%` : `${delta}%`;
  }

  protected joinYear(createdAt: string): string {
    return new Date(createdAt).getFullYear().toString();
  }

  protected accountAgeLabel(createdAt: string): string {
    const ms = Date.now() - new Date(createdAt).getTime();
    const years = Math.floor(ms / (1000 * 60 * 60 * 24 * 365.25));
    if (years < 1) {
      const months = Math.floor(ms / (1000 * 60 * 60 * 24 * 30.44));
      return months <= 1 ? 'menos de 1 mês' : `${months} meses de conta`;
    }
    return years === 1 ? '1 ano de conta' : `${years} anos de conta`;
  }

  protected pct(part: number, total: number): number {
    if (total === 0) return 0;
    return Math.round((part / total) * 100);
  }

  protected onYearChange(year: number): void {
    this.selectedYear.set(year);
  }
}
