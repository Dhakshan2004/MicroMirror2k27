import mongoose, { type InferSchemaType, Schema } from 'mongoose';

const temporaryPaymentProofSchema = new Schema(
  {
    registrationId: { type: String, required: true, unique: true },
    image: { type: Buffer, required: true, select: false },
    contentType: { type: String, enum: ['image/jpeg', 'image/png', 'image/webp'], required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

temporaryPaymentProofSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type TemporaryPaymentProofDocument = InferSchemaType<typeof temporaryPaymentProofSchema>;

const TemporaryPaymentProof = mongoose.model<TemporaryPaymentProofDocument>(
  'TemporaryPaymentProof',
  temporaryPaymentProofSchema,
);

export default TemporaryPaymentProof;
