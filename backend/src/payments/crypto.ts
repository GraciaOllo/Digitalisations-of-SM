import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const algorithm = 'aes-256-gcm';

function getEncryptionKey() {
  const encoded = process.env.ORANGE_MONEY_ENCRYPTION_KEY?.trim() || '';
  const key = Buffer.from(encoded, 'base64');
  if (
    key.length !== 32 ||
    key.toString('base64').replace(/=+$/, '') !== encoded.replace(/=+$/, '')
  ) {
    throw new InternalServerErrorException(
      'Orange Money credential encryption is not configured',
    );
  }
  return key;
}

export function isEncryptionKeyConfigured() {
  try {
    getEncryptionKey();
    return true;
  } catch {
    return false;
  }
}

export function encryptSecret(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv(algorithm, getEncryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(value, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('base64')}.${authTag.toString('base64')}.${encrypted.toString('base64')}`;
}

export function decryptSecret(value: string) {
  const [ivValue, tagValue, encryptedValue] = value.split('.');
  if (!ivValue || !tagValue || !encryptedValue) {
    throw new InternalServerErrorException(
      'Stored Orange Money credentials are invalid',
    );
  }
  try {
    const decipher = createDecipheriv(
      algorithm,
      getEncryptionKey(),
      Buffer.from(ivValue, 'base64'),
    );
    decipher.setAuthTag(Buffer.from(tagValue, 'base64'));
    return Buffer.concat([
      decipher.update(Buffer.from(encryptedValue, 'base64')),
      decipher.final(),
    ]).toString('utf8');
  } catch {
    throw new InternalServerErrorException(
      'Unable to decrypt Orange Money credentials',
    );
  }
}

export function assertEncryptionKeyConfigured() {
  try {
    getEncryptionKey();
  } catch {
    throw new BadRequestException(
      'Configure ORANGE_MONEY_ENCRYPTION_KEY on the server before adding merchant credentials',
    );
  }
}
