import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../server/src/models/Registration.js', () => ({
  default: {
    find: vi.fn(),
    findById: vi.fn(),
  },
}));
vi.mock('../../server/src/models/TemporaryPaymentProof.js', () => ({
  default: {
    find: vi.fn(),
    findOne: vi.fn(),
  },
}));

import Registration from '../../server/src/models/Registration.js';
import TemporaryPaymentProof from '../../server/src/models/TemporaryPaymentProof.js';
import {
  getAdminPaymentProof,
  listAdminRegistrations,
} from '../../server/src/services/adminRegistrationService.js';

describe('admin registration listing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists legacy registrations without payment proof metadata', async () => {
    const legacyRegistration = {
      _id: 'legacy-id',
      registrationId: 'MIRROR-2K27-1001',
      leadParticipant: {
        fullName: 'Test Participant',
        college: 'Test College',
        department: 'Computer Science',
        year: '2nd Year',
        mobile: '9876543210',
      },
      events: [],
      status: 'pending',
      createdAt: new Date('2026-11-17T00:00:00.000Z'),
    };
    const query = {
      sort: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([legacyRegistration]),
    };
    const emptyQuery = {
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([]),
    };

    vi.mocked(Registration.find)
      .mockReturnValueOnce(query as never)
      .mockReturnValueOnce(emptyQuery as never);
    vi.mocked(TemporaryPaymentProof.find).mockReturnValue({
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([]),
    } as never);

    await expect(listAdminRegistrations({})).resolves.toMatchObject([
      {
        registrationId: 'MIRROR-2K27-1001',
        payment: {
          utrNumber: 'N/A',
          status: 'pending',
          proof: null,
        },
      },
    ]);
  });

  it('lists OCR date/time and indicates when a temporary review screenshot is available', async () => {
    const registration = {
      _id: 'document-id',
      registrationId: 'MIRROR-2K27-1002',
      leadParticipant: { fullName: 'Test Participant' },
      events: [],
      payment: {
        utrNumber: '123456789012',
        status: 'pending',
        proof: {
          ocrStatus: 'mismatch',
          extractedUtrs: ['123456789013'],
          extractedAmounts: [150],
          paymentDateTime: '26 Nov 2026, 11:06 AM',
          contentType: 'image/png',
        },
      },
      status: 'pending',
      createdAt: new Date('2026-11-17T00:00:00.000Z'),
    };
    const registrationsQuery = {
      sort: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([registration]),
    };
    const emptyLegacyProofQuery = {
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([]),
    };

    vi.mocked(Registration.find)
      .mockReturnValueOnce(registrationsQuery as never)
      .mockReturnValueOnce(emptyLegacyProofQuery as never);
    vi.mocked(TemporaryPaymentProof.find).mockReturnValue({
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([{ registrationId: registration.registrationId }]),
    } as never);

    await expect(listAdminRegistrations({})).resolves.toMatchObject([
      {
        payment: {
          proof: {
            paymentDateTime: '26 Nov 2026, 11:06 AM',
            hasScreenshot: true,
          },
        },
      },
    ]);
  });

  it('returns the original payment screenshot bytes from the hydrated registration', async () => {
    const image = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
    const query = {
      select: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue({
        payment: {
          proof: {
            image,
            contentType: 'image/png',
          },
        },
      }),
    };
    vi.mocked(Registration.findById).mockReturnValue(query as never);

    await expect(getAdminPaymentProof('registration-id')).resolves.toEqual({
      image,
      contentType: 'image/png',
    });
    expect(query.select).toHaveBeenCalledWith('+payment.proof.image');
  });

  it('returns an unexpired temporary review screenshot when no legacy embedded image exists', async () => {
    const image = Buffer.from('review screenshot');
    vi.mocked(Registration.findById).mockReturnValue({
      select: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue({
        registrationId: 'MIRROR-2K27-1003',
        payment: { proof: {} },
      }),
    } as never);
    vi.mocked(TemporaryPaymentProof.findOne).mockReturnValue({
      select: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue({
        image,
        contentType: 'image/png',
      }),
    } as never);

    await expect(getAdminPaymentProof('registration-id')).resolves.toEqual({
      image,
      contentType: 'image/png',
    });
    expect(TemporaryPaymentProof.findOne).toHaveBeenCalledWith(expect.objectContaining({
      registrationId: 'MIRROR-2K27-1003',
      expiresAt: expect.objectContaining({ $gt: expect.any(Date) }),
    }));
  });
});
