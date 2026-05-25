/** Domain models exposed to the UI. */

export interface ContributionDay {
  readonly date: string;
  readonly contributionCount: number;
  readonly color: string;
}

export interface ContributionWeek {
  readonly contributionDays: readonly ContributionDay[];
}

export interface YearContributions {
  readonly year: number;
  readonly totalContributions: number;
  readonly totalCommits: number;
  readonly totalPullRequests: number;
  readonly totalIssues: number;
  readonly totalReviews: number;
  readonly weeks: readonly ContributionWeek[];
}

export interface DashboardStats {
  readonly allTimeTotal: number;
  readonly currentYearTotal: number;
  readonly bestYear: number;
  readonly bestYearTotal: number;
  readonly longestStreak: number;
  readonly dailyAverage: number;
}

export interface UserProfile {
  readonly login: string;
  readonly name: string;
  readonly bio: string;
  readonly avatarUrl: string;
  readonly followersCount: number;
  readonly createdAt: string;
  readonly contributionYears: readonly number[];
}

/** Aggregated payload consumed by the dashboard. */
export interface DashboardData {
  readonly profile: UserProfile;
  readonly years: readonly YearContributions[];
  readonly stats: DashboardStats;
}

/* ------------------------------------------------------------------ */
/* Raw GraphQL response shapes (used only for typed mapping).          */
/* ------------------------------------------------------------------ */

export interface GraphQlError {
  readonly message: string;
  readonly type?: string;
}

export interface GraphQlResponse<TData> {
  readonly data?: TData;
  readonly errors?: readonly GraphQlError[];
}

export interface RawContributionDay {
  readonly date: string;
  readonly contributionCount: number;
  readonly color: string;
}

export interface RawContributionWeek {
  readonly contributionDays: readonly RawContributionDay[];
}

export interface RawContributionCalendar {
  readonly totalContributions: number;
  readonly weeks: readonly RawContributionWeek[];
}

export interface RawContributionsCollection {
  readonly totalCommitContributions: number;
  readonly totalPullRequestContributions: number;
  readonly totalIssueContributions: number;
  readonly totalPullRequestReviewContributions: number;
  readonly contributionCalendar: RawContributionCalendar;
}

export interface RawProfileData {
  readonly viewer: {
    readonly login: string;
    readonly name: string | null;
    readonly bio: string | null;
    readonly avatarUrl: string;
    readonly followers: { readonly totalCount: number };
    readonly createdAt: string;
    readonly contributionsCollection: {
      readonly contributionYears: readonly number[];
    };
  };
}

export interface RawYearData {
  readonly viewer: {
    readonly contributionsCollection: RawContributionsCollection;
  };
}
