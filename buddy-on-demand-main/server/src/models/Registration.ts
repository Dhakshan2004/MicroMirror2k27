import mongoose, { type InferSchemaType, Schema } from 'mongoose';
import { EVENT_CATEGORIES } from '../config/events.js';

const participantSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    college: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    year: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true, index: true },
    email: { type: String, required: true, trim: true, lowercase: true, index: true },
    foodPreference: { type: String, enum: ['veg', 'non-veg'], required: true, default: 'veg' },
  },
  { _id: false },
);

const teamMemberSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    role: {
      type: String,
      enum: ['Lead', 'Member'],
      required: true,
    },
    foodPreference: { type: String, enum: ['veg', 'non-veg'], required: true, default: 'veg' },
  },
  { _id: false },
);

const eventSchema = new Schema(
  {
    category: {
      type: String,
      enum: EVENT_CATEGORIES,
      required: true,
    },
    eventName: { type: String, required: true, trim: true },
    teamName: { type: String, required: true, trim: true },
    members: {
      type: [teamMemberSchema],
      required: true,
      default: [],
    },
  },
  { _id: false },
);

const paymentProofSchema = new Schema(
  {
    image: { type: Buffer, select: false },
    contentType: { type: String, enum: ['image/jpeg', 'image/png', 'image/webp'], required: true },
    ocrStatus: { type: String, enum: ['match', 'mismatch', 'unreadable'], required: true },
    extractedUtrs: { type: [String], default: [] },
    extractedAmounts: { type: [Number], default: [] },
    paymentDateTime: { type: String, trim: true },
    uploadedAt: { type: Date, required: true },
  },
  { _id: false },
);

const paymentSchema = new Schema(
  {
    amount: {
      type: Number,
      required: true,
      default: 150,
      min: 0,
    },
    utrNumber: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      index: true,
      set: (value: string) => value.replace(/\s+/g, ''),
    },
    status: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      required: true,
      default: 'pending',
    },
    proof: { type: paymentProofSchema },
  },
  { _id: false },
);

const registrationSchema = new Schema(
  {
    registrationId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    leadParticipant: {
      type: participantSchema,
      required: true,
    },
    events: {
      type: [eventSchema],
      required: true,
      default: [],
    },
    payment: {
      type: paymentSchema,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    approvedAt: { type: Date },
    rejectedAt: { type: Date },
  },
  {
    timestamps: true,
  },
);

registrationSchema.index({ 'leadParticipant.mobile': 1 });
registrationSchema.index({ 'leadParticipant.email': 1 });
registrationSchema.index({ 'payment.utrNumber': 1 }, { unique: true, sparse: true });

export type RegistrationDocument = InferSchemaType<typeof registrationSchema>;

const Registration = mongoose.model<RegistrationDocument>('Registration', registrationSchema);

export default Registration;
