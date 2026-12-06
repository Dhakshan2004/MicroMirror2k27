import mongoose from 'mongoose';
import { env } from './env.js';
import TemporaryPaymentProof from '../models/TemporaryPaymentProof.js';
import { logger } from '../utils/logger.js';

const DATABASE_STATE_MAP: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

async function migrateLegacyRegistrationIndexes(): Promise<void> {
  const registrations = mongoose.connection.collection('registrations');
  const indexes = await registrations.indexes();

  for (const { field, name } of [
    { field: 'registration_id', name: 'registration_id_1' },
    { field: 'verify_token', name: 'verify_token_1' },
  ]) {
    const legacyIndex = indexes.find((index) => index.name === name);

    if (!legacyIndex) {
      continue;
    }

    if (legacyIndex.unique !== true || legacyIndex.key[field] !== 1) {
      throw new Error(`Unexpected ${name} index definition.`);
    }

    const filter = legacyIndex.partialFilterExpression?.[field];
    if (
      typeof filter === 'object' &&
      filter !== null &&
      '$type' in filter &&
      filter['$type'] === 'string'
    ) {
      continue;
    }

    await registrations.dropIndex(name);
    await registrations.createIndex(
      { [field]: 1 },
      {
        name,
        unique: true,
        partialFilterExpression: { [field]: { $type: 'string' } },
      },
    );
    logger.info(`Migrated the legacy ${field} index to ignore missing values`);
  }
}

export const getDatabaseStatus = (): string => {
  const state = mongoose.connection.readyState;
  return DATABASE_STATE_MAP[state] ?? 'unknown';
};

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    logger.info('MongoDB already connected');
    return;
  }

  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });

    await TemporaryPaymentProof.createIndexes();
    await migrateLegacyRegistrationIndexes();
    logger.info('MongoDB connection established successfully');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown MongoDB error';
    logger.error('MongoDB connection failed', { message });
    throw error;
  }
}

mongoose.connection.on('connected', () => {
  logger.info('MongoDB connected event fired');
});

mongoose.connection.on('error', (error) => {
  logger.error('MongoDB connection error event fired', { message: error.message });
});

mongoose.connection.on('disconnected', () => {
  logger.warn('MongoDB disconnected');
});

export async function closeDatabaseConnection(): Promise<void> {
  if (mongoose.connection.readyState === 0) {
    logger.info('MongoDB connection already closed');
    return;
  }

  await mongoose.disconnect();
  logger.info('MongoDB connection closed gracefully');
}
