import { maskEmail } from './demo.config';

describe('maskEmail', () => {
  const before = process.env.DEMO_MODE;
  afterEach(() => (process.env.DEMO_MODE = before));

  it('hides real addresses in demo mode only', () => {
    process.env.DEMO_MODE = 'true';
    expect(maskEmail('jane@gmail.com')).toBe('j***@hidden');
    expect(maskEmail('voter@demo.example')).toBe('voter@demo.example');

    process.env.DEMO_MODE = 'false';
    expect(maskEmail('jane@gmail.com')).toBe('jane@gmail.com');
  });
});
