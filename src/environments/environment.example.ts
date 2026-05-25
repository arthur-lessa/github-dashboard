export interface Environment {
  readonly production: boolean;
  readonly githubToken: string;
}

// Copy this file to `environment.ts` and paste a GitHub personal access token.
// Generate one at: https://github.com/settings/tokens  (scope: read:user)
export const environment: Environment = {
  production: false,
  githubToken: '',
};
