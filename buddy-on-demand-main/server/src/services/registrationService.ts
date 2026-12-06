import Counter from '../models/Counter.js';
import Registration from '../models/Registration.js';
import TemporaryPaymentProof from '../models/TemporaryPaymentProof.js';
import { registrationRequestSchema } from '../schemas/registration.js';
import type { RegistrationRequest, RegistrationSubmissionResponse } from '../types/registration.js';
import { logger } from '../utils/logger.js';
import {
  getTicketEligibility,
  PAYMENT_PROOF_REVIEW_RETENTION_DAYS,
  readPaymentProof,
} from './paymentProof.js';
import { calculateRegistrationAmount } from './registrationPricing.js';

const REGISTRATION_COUNTER_ID = 'registration';

export async function generateRegistrationId(): Promise<string> {
  const counter = await Counter.findOneAndUpdate(
    { _id: REGISTRATION_COUNTER_ID },
    [
      {
        $set: {
          sequence: {
            $add: [
              { $max: [{ $ifNull: ['$sequence', 1000] }, 1000] },
              1,
            ],
          },
        },
      },
    ],
    { new: true, upsert: true, updatePipeline: true },
  );

  const nextSequence = counter?.sequence;
  if (typeof nextSequence !== 'number' || nextSequence < 1001) {
    throw new Error('Unable to allocate a valid registration ID.');
  }

  return `MIRROR-2K27-${nextSequence}`;
}

export async function createRegistration(
  input: unknown,
  paymentProofImage: Buffer,
  paymentProofContentType: 'image/jpeg' | 'image/png' | 'image/webp',
): Promise<RegistrationSubmissionResponse> {
  const parsedInput = registrationRequestSchema.parse(input) as RegistrationRequest;

  const registrationId = await generateRegistrationId();
  const paymentAmount = calculateRegistrationAmount(parsedInput.events);
  let proofOcr: Awaited<ReturnType<typeof readPaymentProof>>;

  try {
    proofOcr = await readPaymentProof(paymentProofImage, parsedInput.payment.utrNumber, paymentAmount);
  } catch (error) {
    logger.warn('Payment screenshot OCR failed; registration requires manual review.', {
      message: error instanceof Error ? error.message : 'Unknown OCR error',
    });
    proofOcr = { status: 'unreadable', extractedUtrs: [], extractedAmounts: [], paymentDateTime: null };
  }
  const ticket = getTicketEligibility(proofOcr, parsedInput.payment.utrNumber, paymentAmount);

  const shouldRetainProof = proofOcr.status !== 'match';
  if (shouldRetainProof) {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + PAYMENT_PROOF_REVIEW_RETENTION_DAYS);
    await TemporaryPaymentProof.create({
      registrationId,
      image: paymentProofImage,
      contentType: paymentProofContentType,
      expiresAt,
    });
  }

  let registration;
  try {
    registration = await Registration.create({
      registrationId,
      leadParticipant: {
        ...parsedInput.leadParticipant,
        fullName: parsedInput.leadParticipant.fullName.trim(),
        college: parsedInput.leadParticipant.college.trim(),
        department: parsedInput.leadParticipant.department.trim(),
        year: parsedInput.leadParticipant.year.trim(),
        mobile: parsedInput.leadParticipant.mobile.trim(),
        email: parsedInput.leadParticipant.email.trim().toLowerCase(),
        foodPreference: parsedInput.leadParticipant.foodPreference,
      },
      events: parsedInput.events.map((event) => ({
        category: event.category,
        eventName: event.eventName.trim(),
        teamName: event.teamName.trim(),
        members: event.members.map((member) => ({
          name: member.name.trim(),
          role: member.role,
          foodPreference: member.foodPreference,
        })),
      })),
      payment: {
        amount: paymentAmount,
        utrNumber: parsedInput.payment.utrNumber,
        status: 'pending',
        proof: {
          contentType: paymentProofContentType,
          ocrStatus: proofOcr.status,
          extractedUtrs: proofOcr.extractedUtrs,
          extractedAmounts: proofOcr.extractedAmounts,
          paymentDateTime: proofOcr.paymentDateTime,
          uploadedAt: new Date(),
        },
      },
      status: 'pending',
    });
  } catch (error) {
    if (shouldRetainProof) {
      try {
        await TemporaryPaymentProof.deleteOne({ registrationId });
      } catch (cleanupError) {
        logger.error('Failed to clean up temporary payment screenshot after registration failed.', {
          registrationId,
          message: cleanupError instanceof Error ? cleanupError.message : 'Unknown cleanup error',
        });
      }
    }

    throw error;
  }

  return {
    registrationId: registration.registrationId,
    status: registration.status,
    ticket,
    payment: {
      amount: registration.payment.amount,
      status: registration.payment.status,
    },
  };
}
