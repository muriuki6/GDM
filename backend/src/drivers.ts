import { config } from './config.ts';
import { readFileSync } from 'node:fs';
import { publicEncrypt, constants } from 'node:crypto';

// ---------------- SMS ----------------
export const sentSms: { to: string; message: string }[] = []; // inspected by tests / dev console

export async function sendSms(to: string, message: string): Promise<void> {
  if (config.sms.driver === 'console') {
    sentSms.push({ to, message });
    if (config.env !== 'test') console.log(`[sms:console] to=${to} :: ${message}`);
    return;
  }
  if (config.sms.driver === 'africastalking') {
    const base = config.sms.username === 'sandbox' ? 'https://api.sandbox.africastalking.com' : 'https://api.africastalking.com';
    const form = new URLSearchParams({ username: config.sms.username, to: `+${to}`, message });
    if (config.sms.senderId) form.set('from', config.sms.senderId);
    const r = await fetch(`${base}/version1/messaging`, {
      method: 'POST',
      headers: { apiKey: config.sms.apiKey, Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    if (!r.ok) throw new Error(`SMS provider error ${r.status}`);
    // AT answers 201 even when a recipient is rejected (invalid number, insufficient balance): check each recipient.
    const j: any = await r.json().catch(() => null);
    const recipients: any[] = j?.SMSMessageData?.Recipients ?? [];
    if (!recipients.length || recipients.some((x) => x.status !== 'Success')) throw new Error(`SMS not accepted: ${recipients[0]?.status ?? j?.SMSMessageData?.Message ?? 'no recipients'}`);
    return;
  }
  throw new Error(`Unknown SMS_DRIVER ${config.sms.driver}`);
}

// ---------------- M-Pesa (STK push) ----------------
export interface StkInit { merchantRequestId: string; checkoutRequestId: string }
export interface StkResult { checkoutRequestId: string; success: boolean; resultDesc: string; receipt?: string; amount?: number; phone?: string }
export type StkCompletionHandler = (r: StkResult) => void;

let onComplete: StkCompletionHandler = () => {};
export const setStkCompletionHandler = (h: StkCompletionHandler) => { onComplete = h; };

let tokenCache: { token: string; exp: number } | null = null;
const darajaBase = () => (config.mpesa.env === 'production' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke');

async function darajaToken(): Promise<string> {
  if (tokenCache && tokenCache.exp > Date.now() + 30_000) return tokenCache.token;
  const basic = Buffer.from(`${config.mpesa.consumerKey}:${config.mpesa.consumerSecret}`).toString('base64');
  const r = await fetch(`${darajaBase()}/oauth/v1/generate?grant_type=client_credentials`, { headers: { Authorization: `Basic ${basic}` } });
  if (!r.ok) throw new Error(`Daraja auth failed (${r.status})`);
  const j: any = await r.json();
  tokenCache = { token: j.access_token, exp: Date.now() + Number(j.expires_in ?? 3000) * 1000 };
  return tokenCache.token;
}

export async function initiateStk(phone: string, amount: number, accountRef: string, desc: string): Promise<StkInit> {
  if (config.mpesa.driver === 'simulator') {
    const init = { merchantRequestId: 'SIM-M-' + Math.random().toString(36).slice(2, 10), checkoutRequestId: 'SIM-C-' + Math.random().toString(36).slice(2, 12) };
    // DEV ONLY: phone 254700000000 simulates a declined/insufficient-funds payment.
    const fail = phone === '254700000000';
    setTimeout(() => onComplete({
      checkoutRequestId: init.checkoutRequestId, success: !fail,
      resultDesc: fail ? 'The balance is insufficient for the transaction' : 'The service request is processed successfully.',
      receipt: fail ? undefined : 'SIM' + Math.random().toString(36).slice(2, 9).toUpperCase(), amount, phone,
    }), config.mpesa.simulatorDelayMs).unref();
    return init;
  }
  if (config.mpesa.driver === 'daraja') {
    const ts = new Date().toISOString().replace(/\D/g, '').slice(0, 14); // yyyyMMddHHmmss
    const password = Buffer.from(`${config.mpesa.shortcode}${config.mpesa.passkey}${ts}`).toString('base64');
    const r = await fetch(`${darajaBase()}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${await darajaToken()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        BusinessShortCode: config.mpesa.shortcode, Password: password, Timestamp: ts,
        TransactionType: 'CustomerPayBillOnline', Amount: amount, PartyA: phone, PartyB: config.mpesa.shortcode, PhoneNumber: phone,
        CallBackURL: `${config.publicBaseUrl}/api/payments/mpesa/callback/${config.mpesa.callbackSecret}`,
        AccountReference: accountRef.slice(0, 12), TransactionDesc: desc.slice(0, 13),
      }),
    });
    const j: any = await r.json().catch(() => ({}));
    if (!r.ok || j.ResponseCode !== '0') throw new Error(`STK push rejected: ${j.errorMessage ?? j.ResponseDescription ?? r.status}`);
    return { merchantRequestId: j.MerchantRequestID, checkoutRequestId: j.CheckoutRequestID };
  }
  throw new Error(`Unknown MPESA_DRIVER ${config.mpesa.driver}`);
}

/** Parse Daraja's STK callback JSON into our StkResult. */
export function parseDarajaCallback(body: any): StkResult | null {
  const cb = body?.Body?.stkCallback;
  if (!cb?.CheckoutRequestID) return null;
  const items: { Name: string; Value?: any }[] = cb.CallbackMetadata?.Item ?? [];
  const get = (n: string) => items.find((i) => i.Name === n)?.Value;
  return {
    checkoutRequestId: String(cb.CheckoutRequestID), success: Number(cb.ResultCode) === 0, resultDesc: String(cb.ResultDesc ?? ''),
    receipt: get('MpesaReceiptNumber') ? String(get('MpesaReceiptNumber')) : undefined,
    amount: get('Amount') !== undefined ? Number(get('Amount')) : undefined,
    phone: get('PhoneNumber') !== undefined ? String(get('PhoneNumber')) : undefined,
  };
}

// ---------------- STK status query (reconciliation + webhook verification) ----------------
export interface StkQuery { state: 'success' | 'failed' | 'pending'; resultDesc: string }
export async function queryStk(checkoutRequestId: string): Promise<StkQuery> {
  if (config.mpesa.driver !== 'daraja') throw new Error('STK query is only available with the daraja driver');
  const ts = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
  const password = Buffer.from(`${config.mpesa.shortcode}${config.mpesa.passkey}${ts}`).toString('base64');
  const r = await fetch(`${darajaBase()}/mpesa/stkpushquery/v1/query`, {
    method: 'POST', headers: { Authorization: `Bearer ${await darajaToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ BusinessShortCode: config.mpesa.shortcode, Password: password, Timestamp: ts, CheckoutRequestID: checkoutRequestId }),
  });
  const j: any = await r.json().catch(() => ({}));
  // While the customer is still entering their PIN Daraja answers with an error that says the request is being processed.
  if (!r.ok) {
    if (/being processed/i.test(String(j.errorMessage ?? ''))) return { state: 'pending', resultDesc: j.errorMessage };
    throw new Error(`STK query failed: ${j.errorMessage ?? r.status}`);
  }
  if (j.ResultCode === undefined || j.ResultCode === null || j.ResultCode === '') return { state: 'pending', resultDesc: String(j.ResponseDescription ?? '') };
  return { state: Number(j.ResultCode) === 0 ? 'success' : 'failed', resultDesc: String(j.ResultDesc ?? '') };
}

// ---------------- B2C (vendor payouts and refunds) ----------------
export interface B2cResult { originatorConversationId: string; conversationId?: string; success: boolean; resultDesc: string; receipt?: string; amount?: number }
let onB2c: (r: B2cResult) => void = () => {};
export const setB2cCompletionHandler = (h: (r: B2cResult) => void) => { onB2c = h; };

/** SecurityCredential = base64(RSA-PKCS1(initiator password) with Safaricom's public certificate). */
export function buildSecurityCredential(password = config.mpesa.b2cPassword, certPath = config.mpesa.certPath): string {
  return publicEncrypt({ key: readFileSync(certPath), padding: constants.RSA_PKCS1_PADDING }, Buffer.from(password)).toString('base64');
}

export async function initiateB2c(phone: string, amount: number, originatorId: string, remarks: string): Promise<{ conversationId: string }> {
  if (config.mpesa.driver === 'simulator') {
    const fail = phone === '254700000000';
    setTimeout(() => onB2c({ originatorConversationId: originatorId, conversationId: 'SIM-AG-' + originatorId.slice(0, 8), success: !fail,
      resultDesc: fail ? 'The initiator information is invalid.' : 'The service request is processed successfully.', receipt: fail ? undefined : 'SIMB' + Math.random().toString(36).slice(2, 8).toUpperCase(), amount }), config.mpesa.simulatorDelayMs).unref();
    return { conversationId: 'SIM-AG-' + originatorId.slice(0, 8) };
  }
  if (config.mpesa.driver === 'daraja') {
    const base = `${config.publicBaseUrl}/api/payments/mpesa/b2c`;
    const r = await fetch(`${darajaBase()}${config.mpesa.b2cPath}`, {
      method: 'POST', headers: { Authorization: `Bearer ${await darajaToken()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        OriginatorConversationID: originatorId, InitiatorName: config.mpesa.b2cInitiator, SecurityCredential: buildSecurityCredential(),
        CommandID: 'BusinessPayment', Amount: amount, PartyA: config.mpesa.b2cShortcode, PartyB: phone, Remarks: remarks.slice(0, 100), Occasion: 'GDM',
        QueueTimeOutURL: `${base}/timeout/${config.mpesa.callbackSecret}`, ResultURL: `${base}/result/${config.mpesa.callbackSecret}`,
      }),
    });
    const j: any = await r.json().catch(() => ({}));
    if (!r.ok || String(j.ResponseCode) !== '0') throw new Error(`B2C rejected: ${j.errorMessage ?? j.ResponseDescription ?? r.status}`);
    return { conversationId: String(j.ConversationID ?? '') };
  }
  throw new Error(`Unknown MPESA_DRIVER ${config.mpesa.driver}`);
}

export function parseB2cResult(body: any): B2cResult | null {
  const r = body?.Result;
  if (!r?.OriginatorConversationID) return null;
  const params: { Key: string; Value?: any }[] = r.ResultParameters?.ResultParameter ?? [];
  const get = (k: string) => params.find((p) => p.Key === k)?.Value;
  return {
    originatorConversationId: String(r.OriginatorConversationID), conversationId: r.ConversationID ? String(r.ConversationID) : undefined,
    success: Number(r.ResultCode) === 0, resultDesc: String(r.ResultDesc ?? ''),
    receipt: get('TransactionReceipt') ? String(get('TransactionReceipt')) : r.TransactionID ? String(r.TransactionID) : undefined,
    amount: get('TransactionAmount') !== undefined ? Number(get('TransactionAmount')) : undefined,
  };
}
