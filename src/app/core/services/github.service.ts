import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import type {
  DashboardStats,
  GraphQlResponse,
  RawProfileData,
  RawYearData,
  UserProfile,
  YearContributions,
} from '../../shared/models/contribution.model';

export interface GraphQlRequestBody {
  readonly query: string;
  readonly variables?: Readonly<Record<string, unknown>>;
}

@Injectable({ providedIn: 'root' })
export class GithubService {
  readonly endpoint = 'https://api.github.com/graphql';

  readonly profileQuery = `
    query {
      viewer {
        login
        name
        bio
        avatarUrl
        followers { totalCount }
        createdAt
        contributionsCollection {
          contributionYears
        }
      }
    }
  `;

  private readonly yearQuery = `
    query($from: DateTime!, $to: DateTime!) {
      viewer {
        contributionsCollection(from: $from, to: $to) {
          totalCommitContributions
          totalPullRequestContributions
          totalIssueContributions
          totalPullRequestReviewContributions
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                color
              }
            }
          }
        }
      }
    }
  `;

  buildHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${environment.githubToken}`,
    };
  }

  profileRequestBody(): GraphQlRequestBody {
    return { query: this.profileQuery };
  }

  yearRequestBody(year: number): GraphQlRequestBody {
    return {
      query: this.yearQuery,
      variables: {
        from: `${year}-01-01T00:00:00Z`,
        to: `${year}-12-31T23:59:59Z`,
      },
    };
  }

  /** Unwraps a GraphQL envelope, throwing on transport-level errors. */
  unwrap<TData>(response: GraphQlResponse<TData>): TData {
    if (response.errors?.length) {
      const message = response.errors.map((error) => error.message).join('; ');
      throw new Error(`GitHub GraphQL error: ${message}`);
    }
    if (!response.data) {
      throw new Error('GitHub GraphQL response contained no data.');
    }
    return response.data;
  }

  mapProfile(response: GraphQlResponse<RawProfileData>): UserProfile {
    const { viewer } = this.unwrap(response);
    return {
      login: viewer.login,
      name: viewer.name ?? viewer.login,
      bio: viewer.bio ?? '',
      avatarUrl: viewer.avatarUrl,
      followersCount: viewer.followers.totalCount,
      createdAt: viewer.createdAt,
      contributionYears: [...viewer.contributionsCollection.contributionYears].sort(
        (a, b) => b - a,
      ),
    };
  }

  mapYear(response: GraphQlResponse<RawYearData>, year: number): YearContributions {
    const collection = this.unwrap(response).viewer.contributionsCollection;
    const calendar = collection.contributionCalendar;
    return {
      year,
      totalContributions: calendar.totalContributions,
      totalCommits: collection.totalCommitContributions,
      totalPullRequests: collection.totalPullRequestContributions,
      totalIssues: collection.totalIssueContributions,
      totalReviews: collection.totalPullRequestReviewContributions,
      weeks: calendar.weeks.map((week) => ({
        contributionDays: week.contributionDays.map((day) => ({
          date: day.date,
          contributionCount: day.contributionCount,
          color: day.color,
        })),
      })),
    };
  }

  computeStats(years: readonly YearContributions[], createdAt: string): DashboardStats {
    const currentYear = new Date().getFullYear();
    const allTimeTotal = years.reduce((sum, year) => sum + year.totalContributions, 0);
    const currentYearTotal =
      years.find((year) => year.year === currentYear)?.totalContributions ?? 0;

    const best = years.reduce<YearContributions | null>((top, year) => {
      if (!top || year.totalContributions > top.totalContributions) {
        return year;
      }
      return top;
    }, null);

    const days = this.flattenDays(years);
    const longestStreak = this.computeLongestStreak(days);

    const createdMs = new Date(createdAt).getTime();
    const daysSinceCreation = Math.max(
      1,
      Math.ceil((Date.now() - createdMs) / (1000 * 60 * 60 * 24)),
    );
    const dailyAverage = Math.round((allTimeTotal / daysSinceCreation) * 10) / 10;

    return {
      allTimeTotal,
      currentYearTotal,
      bestYear: best?.year ?? currentYear,
      bestYearTotal: best?.totalContributions ?? 0,
      longestStreak,
      dailyAverage,
    };
  }

  private flattenDays(
    years: readonly YearContributions[],
  ): { date: string; count: number }[] {
    return years
      .flatMap((year) => year.weeks)
      .flatMap((week) => week.contributionDays)
      .map((day) => ({ date: day.date, count: day.contributionCount }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  private computeLongestStreak(days: readonly { date: string; count: number }[]): number {
    let longest = 0;
    let current = 0;
    let previousMs: number | null = null;
    const oneDay = 1000 * 60 * 60 * 24;

    for (const day of days) {
      if (day.count <= 0) {
        current = 0;
        previousMs = new Date(day.date).getTime();
        continue;
      }
      const currentMs = new Date(day.date).getTime();
      const consecutive = previousMs !== null && currentMs - previousMs === oneDay;
      current = consecutive ? current + 1 : 1;
      longest = Math.max(longest, current);
      previousMs = currentMs;
    }
    return longest;
  }
}
