import Registration from '../models/Registration.js';
import TemporaryPaymentProof from '../models/TemporaryPaymentProof.js';
import type { RegistrationStatus } from '../types/registration.js';

interface ListRegistrationsFilters {
  event?: string;
  category?: string;
  status?: string;
}

const normalizeParticipant = (participant: Record<string, unknown> | null | undefined) => ({
  fullName: String(participant?.fullName ?? participant?.name ?? participant?.leadName ?? 'N/A'),
  college: String(participant?.college ?? 'N/A'),
  department: String(participant?.department ?? 'N/A'),
  year: String(participant?.year ?? 'N/A'),
  mobile: String(participant?.mobile ?? participant?.phone ?? 'N/A'),
  email: String(participant?.email ?? ''),
  foodPreference: participant?.foodPreference === 'non-veg' ? 'non-veg' : 'veg',
});

const normalizeEvent = (event: Record<string, unknown> | null | undefined, index: number) => {
  const rawMembers = Array.isArray(event?.members) ? event.members : [];
  const eventMembers = rawMembers.map((member) => {
    if (typeof member === 'string') {
      return { name: member, role: 'Member', foodPreference: 'veg' };
    }

    const memberRecord = member as Record<string, unknown> | undefined;
    return {
      name: String(memberRecord?.name ?? memberRecord?.fullName ?? 'N/A'),
      role: String(memberRecord?.role ?? 'Member'),
      foodPreference: memberRecord?.foodPreference === 'non-veg' ? 'non-veg' : 'veg',
    };
  });

  if (eventMembers.length === 0) {
    const fallbackName = event?.member2Name ?? event?.memberName ?? event?.leaderName;
    if (fallbackName) {
      eventMembers.push({ name: String(fallbackName), role: 'Member', foodPreference: 'veg' });
    }
  }

  return {
    eventName: String(event?.eventName ?? event?.title ?? event?.name ?? `Event ${index + 1}`),
    category: String(event?.category ?? 'technical') as 'technical' | 'non-technical',
    teamName: String(event?.teamName ?? event?.team ?? 'N/A'),
    members: eventMembers,
  };
};

export async function listAdminRegistrations(filters: ListRegistrationsFilters) {
  const query: Record<string, unknown> = {};

  if (filters.event) {
    query['events.eventName'] = filters.event;
  }

  if (filters.category) {
    query['events.category'] = filters.category;
  }

  if (filters.status) {
    query.status = filters.status;
  }

  const registrations = await Registration.find(query).sort({ createdAt: -1 }).lean();
  const registrationIds = registrations.map((registration) => String(registration.registrationId));
  const documentIds = registrations.map((registration) => registration._id);
  const [temporaryProofs, legacyProofRegistrations] = registrations.length > 0
    ? await Promise.all([
        TemporaryPaymentProof.find({
          registrationId: { $in: registrationIds },
          expiresAt: { $gt: new Date() },
        }).select('registrationId').lean(),
        Registration.find({
          _id: { $in: documentIds },
          'payment.proof.image': { $exists: true },
        }).select('_id').lean(),
      ])
    : [[], []];
  const registrationsWithScreenshots = new Set([
    ...temporaryProofs.map((proof) => String(proof.registrationId)),
    ...legacyProofRegistrations.flatMap((registration) => {
      const match = registrations.find((candidate) => String(candidate._id) === String(registration._id));
      return match ? [String(match.registrationId)] : [];
    }),
  ]);

  return registrations.map((registration) => {
    const participant = registration.leadParticipant as unknown as Record<string, unknown> | undefined;
    const payment = registration.payment as unknown as Record<string, unknown> | undefined;
    const proof = payment?.['proof'] as Record<string, unknown> | undefined;

    return {
      id: String(registration._id),
      registrationId: String(registration.registrationId ?? registration._id ?? 'N/A'),
      leadParticipant: normalizeParticipant(participant),
      events: Array.isArray(registration.events) && registration.events.length > 0
        ? registration.events.map((event, index) => normalizeEvent(event as unknown as Record<string, unknown>, index))
        : [],
      payment: {
        utrNumber: String(payment?.['utrNumber'] ?? 'N/A'),
        status: String(payment?.['status'] ?? 'pending') as 'pending' | 'verified' | 'rejected',
        proof: proof
          ? {
              ocrStatus: String(proof['ocrStatus'] ?? 'unreadable') as 'match' | 'mismatch' | 'unreadable',
              extractedUtrs: Array.isArray(proof['extractedUtrs'])
                ? proof['extractedUtrs'].map(String)
                : [],
              extractedAmounts: Array.isArray(proof['extractedAmounts'])
                ? proof['extractedAmounts'].map(Number).filter(Number.isFinite)
                : [],
              paymentDateTime: typeof proof['paymentDateTime'] === 'string'
                ? proof['paymentDateTime']
                : null,
              contentType: String(proof['contentType'] ?? ''),
              hasScreenshot: registrationsWithScreenshots.has(String(registration.registrationId)),
            }
          : null,
      },
      status: String(registration.status ?? 'pending') as 'pending' | 'approved' | 'rejected',
      createdAt: registration.createdAt,
      updatedAt: registration.updatedAt,
      approvedAt: registration.approvedAt,
      rejectedAt: registration.rejectedAt,
    };
  });
}

export async function getAdminPaymentProof(id: string) {
  const registration = await Registration.findById(id)
    .select('+payment.proof.image')
    .exec();
  const legacyImage = registration?.payment?.proof?.image;

  if (!registration) {
    const error = new Error('Payment screenshot not found');
    (error as Error & { statusCode?: number }).statusCode = 404;
    throw error;
  }

  if (legacyImage) {
    return {
      image: legacyImage,
      contentType: registration.payment.proof?.contentType ?? 'application/octet-stream',
    };
  }

  const proof = await TemporaryPaymentProof.findOne({
    registrationId: registration.registrationId,
    expiresAt: { $gt: new Date() },
  }).select('+image').exec();

  if (!proof?.image) {
    const error = new Error('Payment screenshot not found or its review retention period has expired');
    (error as Error & { statusCode?: number }).statusCode = 404;
    throw error;
  }

  return {
    image: proof.image,
    contentType: proof.contentType,
  };
}

export async function updateAdminPaymentStatus(id: string, status: 'verified' | 'rejected') {
  const registration = await Registration.findByIdAndUpdate(
    id,
    { $set: { 'payment.status': status } },
    { new: true, runValidators: true },
  ).lean();

  if (!registration) {
    const error = new Error('Registration not found');
    (error as Error & { statusCode?: number }).statusCode = 404;
    throw error;
  }

  return {
    id: String(registration._id),
    registrationId: registration.registrationId,
    paymentStatus: registration.payment.status,
  };
}

export async function updateAdminRegistrationStatus(id: string, status: 'approved' | 'rejected') {
  const registration = await Registration.findById(id).lean();

  if (!registration) {
    const error = new Error('Registration not found');
    (error as Error & { statusCode?: number }).statusCode = 404;
    throw error;
  }

  const update: {
    status: RegistrationStatus;
    approvedAt?: Date;
    rejectedAt?: Date;
  } = {
    status,
  };

  if (status === 'approved') {
    update.approvedAt = new Date();
    update.rejectedAt = undefined;
  }

  if (status === 'rejected') {
    update.rejectedAt = new Date();
    update.approvedAt = undefined;
  }

  const updatedRegistration = await Registration.findByIdAndUpdate(
    id,
    {
      $set: update,
    },
    { new: true, runValidators: true },
  ).lean();

  if (!updatedRegistration) {
    const error = new Error('Registration not found');
    (error as Error & { statusCode?: number }).statusCode = 404;
    throw error;
  }

  return {
    id: String(updatedRegistration._id),
    registrationId: updatedRegistration.registrationId,
    status: updatedRegistration.status,
    approvedAt: updatedRegistration.approvedAt,
    rejectedAt: updatedRegistration.rejectedAt,
    updatedAt: updatedRegistration.updatedAt,
  };
}
