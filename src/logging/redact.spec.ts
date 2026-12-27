import { redact } from './redact';

describe('redact', () => {
  it('blanks credentials at any depth', () => {
    expect(
      redact({
        email: 'a@b.com',
        password: 'hunter2',
        nested: [{ passkey: 'x', access_token: 'y', refresh_token_hash: 'z' }],
      }),
    ).toEqual({
      email: 'a@b.com',
      password: '[redacted]',
      nested: [
        {
          passkey: '[redacted]',
          access_token: '[redacted]',
          refresh_token_hash: '[redacted]',
        },
      ],
    });
  });

  it('leaves empty and plain values alone', () => {
    expect(redact(null)).toBeNull();
    expect(redact('ok')).toBe('ok');
  });
});
