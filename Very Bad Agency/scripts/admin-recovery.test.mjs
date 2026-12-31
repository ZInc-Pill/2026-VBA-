import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRecoveryLink } from '../admin/recoveryLink.ts';
const ref = 'a'.repeat(20);
test('the emailed link and the clicked address are both accepted', () => {
  assert.deepEqual(parseRecoveryLink(` https://${ref}.supabase.co/auth/v1/verify?token=abc&type=recovery&redirect_to=http://localhost:3000 `, ref), { tokenHash: 'abc' });
  assert.deepEqual(parseRecoveryLink('http://localhost:3000/#access_token=a.b.c&refresh_token=r&type=recovery', ref), { accessToken: 'a.b.c', refreshToken: 'r' });
});
test('other projects, link types, hosts and expired links are refused', () => {
  for (const value of ['', 'abc', `https://${'b'.repeat(20)}.supabase.co/auth/v1/verify?token=abc&type=recovery`,
    `https://${ref}.supabase.co/auth/v1/verify?token=abc&type=signup`, `https://${ref}.supabase.co/auth/v1/verify?type=recovery`,
    'https://evil.example/#access_token=a&refresh_token=r&type=recovery', 'http://localhost:3000/#error=access_denied&error_code=otp_expired'])
    assert.equal(parseRecoveryLink(value, ref), null, value);
});
