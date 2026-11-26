import { randomUUID } from 'node:crypto';
import { all, one, run, tx, nowIso, addMinutes } from '../db.ts';
import { config } from '../config.ts';
import { HttpError, bad, v } from '../http.ts';
import { generateOtp, hashOtp, normalizePhone, rateLimit, safeEqualHex, signJwt } from '../security.ts';
import { sendSms } from '../drivers.ts';

export function publicUser(u: Record<string, any>) {
  return { id: u.id, phone: u.phone, name: u.name, role: u.role, avatar: u.avatar ?? null, pointsBalance: u.points_balance ?? 0 };
}

export async function requestOtp(phoneRaw: unknown, ip: string) {
  const phone = normalizePhone(phoneRaw);
  if (!phone) throw bad('Enter a valid Kenyan mobile number (e.g. 0712345678)', 'invalid_phone');
  if (!rateLimit(`otp:phone:${phone}`, 5, 10 * 60_000) || !rateLimit(`otp:ip:${ip}`, 30, 10 * 60_000))
    throw new HttpError(429, 'rate_limited', 'Too many code requests. Try again in a few minutes.');
  const code = generateOtp();
  run('UPDATE otp_codes SET consumed = 1 WHERE phone = ? AND consumed = 0', phone);
  run('INSERT INTO otp_codes (phone, code_hash, expires_at) VALUES (?, ?, ?)', phone, hashOtp(phone, code), addMinutes(nowIso(), config.otpTtlMinutes));
  try { await sendSms(phone, `Your GDM verification code is ${code}. It expires in ${config.otpTtlMinutes} minutes.`); }
  catch (err) {
    run('UPDATE otp_codes SET consumed = 1 WHERE phone = ? AND consumed = 0', phone);
    console.error(JSON.stringify({ level: 'error', msg: 'sms_failed', err: (err as Error).message }));
    throw new HttpError(502, 'sms_failed', 'We could not send the code. Check the number and try again.');
  }
  const isNew = !one('SELECT 1 AS x FROM users WHERE phone = ?', phone);
  // devCode is returned ONLY outside production with the console SMS driver, so local testing works without an SMS gateway.
  return { sent: true, isNewUser: isNew, expiresInMinutes: config.otpTtlMinutes, ...(config.sms.driver === 'console' && !config.isProd ? { devCode: code } : {}) };
}

export function verifyOtp(body: any) {
  const phone = normalizePhone(body.phone);
  if (!phone) throw bad('Invalid phone number', 'invalid_phone');
  const code = v.str(body.code, 'code', { min: config.otpLength, max: config.otpLength });
  if (!rateLimit(`otpverify:${phone}`, 10, 10 * 60_000)) throw new HttpError(429, 'rate_limited', 'Too many attempts. Request a new code later.');

  // Failure counters must persist, so they are written in their own transaction and the error is thrown AFTER it commits
  // (throwing inside tx() would roll the counter back and make brute-force lockout ineffective).
  const failure = tx((): HttpError | null => {
    const row = one('SELECT * FROM otp_codes WHERE phone = ? AND consumed = 0 ORDER BY id DESC LIMIT 1', phone);
    if (!row || row.expires_at < nowIso()) return new HttpError(401, 'otp_expired', 'Code expired. Request a new one.');
    if (row.attempts >= 5) return new HttpError(401, 'otp_locked', 'Too many wrong attempts. Request a new code.');
    if (!safeEqualHex(row.code_hash, hashOtp(phone, code))) {
      run('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?', row.id);
      return new HttpError(401, 'otp_invalid', 'Incorrect code');
    }
    run('UPDATE otp_codes SET consumed = 1 WHERE id = ?', row.id);
    return null;
  });
  if (failure) throw failure;

  return tx(() => {
    let user = one('SELECT * FROM users WHERE phone = ?', phone);
    if (!user) {
      // Registration. Admin accounts can never be self-registered; they are created with scripts/create-admin.
      const name = v.str(body.name, 'name', { min: 2, max: 80 });
      const role = v.oneOf(body.role, 'role', ['buyer', 'vendor'] as const);
      const id = randomUUID();
      run('INSERT INTO users (id, phone, name, role) VALUES (?, ?, ?, ?)', id, phone, name, role);
      if (role === 'vendor') {
        run('INSERT INTO vendors (user_id, business_name, location) VALUES (?, ?, ?)', id,
          v.str(body.businessName, 'businessName', { min: 2, max: 100, optional: true }) || name, v.str(body.location, 'location', { max: 100, optional: true }) || 'Gikomba');
      }
      user = one('SELECT * FROM users WHERE id = ?', id)!;
    }
    return { token: signJwt({ sub: user.id }), user: publicUser(user) };
  });
}

export const me = (id: string) => publicUser(one('SELECT * FROM users WHERE id = ?', id)!);
