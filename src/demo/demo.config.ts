/** Read at call time so tests and the config loader can set it first. */
export const isDemoMode = (): boolean => process.env.DEMO_MODE === 'true';

export const DEMO_EMAIL_DOMAIN = '@demo.example';

/** Public on purpose: these accounts only exist on a demo database. */
export const DEMO_ACCOUNTS = [
  {
    role: 'voter',
    name: 'Ada Voter',
    email: `voter${DEMO_EMAIL_DOMAIN}`,
    password: 'DemoVoter1!',
  },
  {
    role: 'admin',
    name: 'Tunde Admin',
    email: `admin${DEMO_EMAIL_DOMAIN}`,
    password: 'DemoAdmin1!',
  },
] as const;

/** Hides the addresses of real sign-ups from whoever uses the demo admin. */
export function maskEmail(email: string): string {
  if (!isDemoMode() || email.endsWith(DEMO_EMAIL_DOMAIN)) return email;
  return `${email.charAt(0)}***@hidden`;
}
