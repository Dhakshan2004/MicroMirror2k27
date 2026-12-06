import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../server/src/models/Counter.js', () => ({
  default: { findOneAndUpdate: vi.fn() },
}));
vi.mock('../../server/src/models/Registration.js', () => ({
  default: { create: vi.fn() },
}));
vi.mock('../../server/src/models/TemporaryPaymentProof.js', () => ({
  default: { create: vi.fn(), deleteOne: vi.fn() },
}));
vi.mock('../../server/src/schemas/registration.js', () => ({
  registrationRequestSchema: { parse: vi.fn((input: unknown) => input) },
}));
vi.mock('../../server/src/services/paymentProof.js', () => ({
  getTicketEligibility: vi.fn(() => ({ eligible: true, reasons: [] })),
  PAYMENT_PROOF_REVIEW_RETENTION_DAYS: 30,
  readPaymentProof: vi.fn(),
}));
vi.mock('../../server/src/services/registrationPricing.js', () => ({
  calculateRegistrationAmount: vi.fn(() => 150),
}));
vi.mock('../../server/src/utils/logger.js', () => ({
  logger: { warn: vi.fn(), error: vi.fn() },
}));

import Counter from '../../server/src/models/Counter.js';
import Registration from '../../server/src/models/Registration.js';
import TemporaryPaymentProof from '../../server/src/models/TemporaryPaymentProof.js';
import { readPaymentProof } from '../../server/src/services/paymentProof.js';
import { createRegistration } from '../../server/src/services/registrationService.js';

const request = {
  leadParticipant: {
    fullName: 'Test Participant',
    college: 'Test College',
    department: 'Computer Science',
    year: '2nd Year',
    mobile: '9876543210',
    email: 'test@example.com',
    foodPreference: 'veg' as const,
  },
  events: [{
    category: 'technical' as const,
    eventName: 'Web Designing',
    teamName: 'Test Team',
    members: [{
      name: 'Test Participant',
      role: 'Lead' as const,
      foodPreference: 'veg' as const,
    }],
  }],
  payment: { utrNumber: '123456789012' },
};

describe('registration payment screenshot retention', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(Counter.findOneAndUpdate).mockResolvedValue({ sequence: 1001 } as never);
    vi.mocked(Registration.create).mockImplementation(async (data) => ({
      registrationId: data.registrationId,
      status: 'pending',
      payment: { amount: 150, status: 'pending' },
    }) as never);
    vi.mocked(TemporaryPaymentProof.create).mockResolvedValue({} as never);
  });

  it('discards the screenshot after a successful OCR match', async () => {
    const image = Buffer.from('receipt');
    vi.mocked(readPaymentProof).mockResolvedValue({
      status: 'match',
      extractedUtrs: ['123456789012'],
      extractedAmounts: [150],
      paymentDateTime: '26 Nov 2026, 11:06 AM',
    });

    await createRegistration(request, image, 'image/png');

    expect(TemporaryPaymentProof.create).not.toHaveBeenCalled();
    expect(Registration.create).toHaveBeenCalledWith(expect.objectContaining({
      payment: expect.objectContaining({
        proof: expect.not.objectContaining({ image }),
      }),
    }));
  });

  it.each(['mismatch', 'unreadable'] as const)(
    'retains a %s screenshot for a limited review period',
    async (status) => {
      const image = Buffer.from('receipt');
      vi.mocked(readPaymentProof).mockResolvedValue({
        status,
        extractedUtrs: [],
        extractedAmounts: [],
        paymentDateTime: null,
      });

      await createRegistration(request, image, 'image/png');

      expect(TemporaryPaymentProof.create).toHaveBeenCalledWith(expect.objectContaining({
        registrationId: 'MIRROR-2K27-1001',
        image,
        contentType: 'image/png',
        expiresAt: expect.any(Date),
      }));
      const { expiresAt } = vi.mocked(TemporaryPaymentProof.create).mock.calls[0]?.[0] as {
        expiresAt: Date;
      };
      expect(expiresAt.getTime()).toBeGreaterThan(Date.now() + 29 * 24 * 60 * 60 * 1000);
      expect(expiresAt.getTime()).toBeLessThan(Date.now() + 31 * 24 * 60 * 60 * 1000);
    },
  );

  it('removes the temporary screenshot if registration persistence fails', async () => {
    vi.mocked(readPaymentProof).mockResolvedValue({
      status: 'unreadable',
      extractedUtrs: [],
      extractedAmounts: [],
      paymentDateTime: null,
    });
    vi.mocked(Registration.create).mockRejectedValue(new Error('Registration write failed'));
    vi.mocked(TemporaryPaymentProof.deleteOne).mockResolvedValue({ deletedCount: 1 } as never);

    await expect(createRegistration(request, Buffer.from('receipt'), 'image/png'))
      .rejects.toThrow('Registration write failed');

    expect(TemporaryPaymentProof.deleteOne).toHaveBeenCalledWith({
      registrationId: 'MIRROR-2K27-1001',
    });
  });
});
