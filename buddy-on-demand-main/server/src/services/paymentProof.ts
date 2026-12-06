import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createWorker, PSM } from 'tesseract.js';
import { EVENT_RULES, MAX_EVENTS_PER_REGISTRATION } from '../config/events.js';
import type { PaymentProofOcrStatus } from '../types/registration.js';
import { REGISTRATION_FEE_INR } from './registrationPricing.js';

export const MAX_PAYMENT_PROOF_BYTES = 5 * 1024 * 1024;
export const PAYMENT_PROOF_REVIEW_RETENTION_DAYS = 30;
const largestEventRosters = Object.values(EVENT_RULES)
  .map((event) => event.maxMembers)
  .sort((first, second) => second - first)
  .slice(0, MAX_EVENTS_PER_REGISTRATION);
const maxPossibleParticipants =
  largestEventRosters.reduce((total, size) => total + size, 0) - Math.max(0, largestEventRosters.length - 1);
const maxPossiblePaymentAmount = maxPossibleParticipants * REGISTRATION_FEE_INR;

export interface PaymentProofOcrResult {
  status: PaymentProofOcrStatus;
  extractedUtrs: string[];
  extractedAmounts: number[];
  paymentDateTime: string | null;
}

export interface TicketEligibility {
  eligible: boolean;
  reasons: string[];
}

export function detectPaymentProofContentType(image: Buffer): 'image/jpeg' | 'image/png' | 'image/webp' | undefined {
  if (image.length >= 3 && image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff) {
    return 'image/jpeg';
  }

  if (
    image.length >= 8 &&
    image.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return 'image/png';
  }

  if (
    image.length >= 12 &&
    image.toString('ascii', 0, 4) === 'RIFF' &&
    image.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }

  return undefined;
}

export function comparePaymentProofText(text: string, enteredUtr: string, expectedAmount: number): {
  status: PaymentProofOcrStatus;
  extractedUtrs: string[];
  extractedAmounts: number[];
  paymentDateTime: string | null;
} {
  const paymentDateTime = extractPaymentDateTime(text);
  const extractedUtrs = [...new Set(
    Array.from(text.matchAll(/(?:^|\D)(\d{12})(?!\d)/g), (match) => match[1])
      .filter((utr): utr is string => Boolean(utr)),
  )];
  const amountPatterns = [
    /(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.\d{1,2})?)(?![\d.,])/gi,
    /\b(?:amount\s+paid|paid\s+amount|total\s+amount|amount|total)\s*[:\-]?\s*(?:(?:₹|rs\.?|inr)\s*)?([0-9][0-9,]*(?:\.\d{1,2})?)(?![\d.,])/gi,
  ];
  const currencyAmounts = amountPatterns.flatMap((pattern) =>
    Array.from(text.matchAll(pattern), (match) => {
      const amount = Number(match[1]?.replace(/,/g, ''));
      return Number.isFinite(amount) ? Math.round(amount * 100) / 100 : null;
    }).filter((amount): amount is number => amount !== null),
  );
  const standaloneAmounts = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^[0-9][0-9,]*(?:\.0{1,2})?$/.test(line))
    .map((line) => Number(line.replace(/,/g, '').replace(/\.0+$/, '')))
    .filter((amount) =>
      Number.isInteger(amount) &&
      amount >= REGISTRATION_FEE_INR &&
      amount <= maxPossiblePaymentAmount &&
      amount % REGISTRATION_FEE_INR === 0,
    );
  const extractedAmounts = [...new Set([...currencyAmounts, ...standaloneAmounts])];

  if (extractedUtrs.length === 0 || extractedAmounts.length === 0) {
    return { status: 'unreadable', extractedUtrs, extractedAmounts, paymentDateTime };
  }

  return {
    status: extractedUtrs.includes(enteredUtr) && extractedAmounts.includes(expectedAmount)
      ? 'match'
      : 'mismatch',
    extractedUtrs,
    extractedAmounts,
    paymentDateTime,
  };
}

export function extractPaymentDateTime(text: string): string | null {
  const normalizedText = text.replace(/\s+/g, ' ');
  const dateTimePatterns = [
    /\b\d{1,2}\s+[a-z]{3,9}\.?,?\s+\d{4}\s*(?:,|at)?\s*\d{1,2}:\d{2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?\b/i,
    /\b[a-z]{3,9}\.?\s+\d{1,2},?\s+\d{4}\s*(?:,|at)?\s*\d{1,2}:\d{2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?\b/i,
    /\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\s*(?:,|at)?\s*\d{1,2}:\d{2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?\b/i,
    /\b\d{4}-\d{2}-\d{2}[t ]\d{2}:\d{2}(?::\d{2})?(?:z|[+-]\d{2}:?\d{2})?\b/i,
  ];

  for (const pattern of dateTimePatterns) {
    const match = normalizedText.match(pattern);
    if (match) return match[0].replace(/\s+/g, ' ').trim();
  }

  return null;
}

export function getTicketEligibility(
  proof: PaymentProofOcrResult,
  enteredUtr: string,
  expectedAmount: number,
): TicketEligibility {
  const reasons: string[] = [];
  const utrMatches = proof.extractedUtrs.includes(enteredUtr);
  const amountMatches = proof.extractedAmounts.includes(expectedAmount);

  if (proof.extractedUtrs.length === 0) {
    reasons.push('We could not read a 12-digit UTR from the payment screenshot.');
  } else if (!utrMatches) {
    reasons.push('The UTR detected in the screenshot does not match the UTR you entered.');
  }

  if (proof.extractedAmounts.length === 0) {
    reasons.push('We could not read the payment amount from the screenshot.');
  } else if (!amountMatches) {
    reasons.push(`The detected payment amount does not match the required ₹${expectedAmount}.`);
  }

  return {
    eligible: proof.status === 'match' && utrMatches && amountMatches,
    reasons,
  };
}

export async function readPaymentProof(image: Buffer, enteredUtr: string, expectedAmount: number): Promise<{
  status: PaymentProofOcrStatus;
  extractedUtrs: string[];
  extractedAmounts: number[];
  paymentDateTime: string | null;
}> {
  const cachePath = path.join(tmpdir(), 'mirror-2k27-ocr');
  await mkdir(cachePath, { recursive: true });
  const worker = await createWorker('eng', 1, { cachePath });

  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const result = await worker.recognize(image);
    return comparePaymentProofText(result.data.text, enteredUtr, expectedAmount);
  } finally {
    await worker.terminate();
  }
}

export async function readPaymentProofDateTimes(images: readonly Buffer[]): Promise<Array<string | null>> {
  if (images.length === 0) return [];

  const cachePath = path.join(tmpdir(), 'mirror-2k27-ocr');
  await mkdir(cachePath, { recursive: true });
  const worker = await createWorker('eng', 1, { cachePath });

  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const paymentDateTimes: Array<string | null> = [];
    for (const image of images) {
      const result = await worker.recognize(image);
      paymentDateTimes.push(extractPaymentDateTime(result.data.text));
    }
    return paymentDateTimes;
  } finally {
    await worker.terminate();
  }
}
