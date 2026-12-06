export const STEGO_MAGIC_0 = 0x53; // 'S'
export const STEGO_MAGIC_1 = 0x54; // 'T'
export const HEADER_BYTES = 7; // 2 marker + 1 flag + 4 length
export const CRYPTO_OVERHEAD_BYTES = 44; // 16 salt + 12 IV + 16 GCM tag
export const PBKDF2_ITERATIONS = 120000;

export interface LoadedImage {
  imageData: ImageData;
  width: number;
  height: number;
  fileName: string;
  fileSize: number;
  hasTransparency: boolean;
  previewUrl: string;
}

export interface HideResult {
  blob: Blob;
  url: string;
  width: number;
  height: number;
  originalImageData: ImageData;
  stegoImageData: ImageData;
  payloadBytes: number;
  messageBytes: number;
  encrypted: boolean;
}

export interface AnalysisReport {
  width: number;
  height: number;
  plainCapacityBytes: number;
  encryptedCapacityBytes: number;
  approxCharsPlain: number;
  approxCharsEncrypted: number;
  hasHiddenMessage: boolean;
  isPasswordProtected: boolean;
}

export interface SelfTestItem {
  name: string;
  passed: boolean;
  detail: string;
}

export function calculateCapacity(width: number, height: number, usePassword: boolean): number {
  const totalBytes = Math.floor((width * height * 3) / 8);
  const available = totalBytes - HEADER_BYTES - (usePassword ? CRYPTO_OVERHEAD_BYTES : 0);
  return Math.max(0, available);
}

export function getUtf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function imageDataHasTransparency(imageData: ImageData): boolean {
  const data = imageData.data;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 255) return true;
  }
  return false;
}

export async function loadImageBlobToImageData(blob: Blob): Promise<{
  imageData: ImageData;
  width: number;
  height: number;
  hasTransparency: boolean;
}> {
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode this file as an image.'));
      el.src = objectUrl;
    });

    const width = img.naturalWidth;
    const height = img.naturalHeight;
    if (!width || !height) {
      throw new Error('The selected image has invalid dimensions.');
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      throw new Error('Canvas 2D context is not available in this browser.');
    }

    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, width, height);
    const hasTransparency = imageDataHasTransparency(imageData);

    return { imageData, width, height, hasTransparency };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function loadImageFile(file: File): Promise<LoadedImage> {
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('Unsupported file type. Please choose an image file such as PNG, JPG, or WebP.');
  }

  const { imageData, width, height, hasTransparency } = await loadImageBlobToImageData(file);
  const previewUrl = URL.createObjectURL(file);

  return {
    imageData,
    width,
    height,
    fileName: file.name,
    fileSize: file.size,
    hasTransparency,
    previewUrl,
  };
}

export function imageDataToPngBlob(imageData: ImageData): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = imageData.width;
    canvas.height = imageData.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Canvas 2D context is not available.'));
      return;
    }
    ctx.putImageData(imageData, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode output PNG image.'));
        return;
      }
      resolve(blob);
    }, 'image/png');
  });
}

async function deriveAesKey(password: string, salt: Uint8Array, usages: KeyUsage[]): Promise<CryptoKey> {
  const passwordBytes = new TextEncoder().encode(password);
  const baseKey = await crypto.subtle.importKey(
    'raw',
    passwordBytes as BufferSource,
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,
    usages
  );
}

async function encryptPayload(plaintextBytes: Uint8Array, password: string): Promise<Uint8Array> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(password, salt, ['encrypt']);

  const encryptedBuffer = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv as BufferSource,
    },
    key,
    plaintextBytes as BufferSource
  );

  const encryptedBytes = new Uint8Array(encryptedBuffer);
  const payload = new Uint8Array(16 + 12 + encryptedBytes.length);
  payload.set(salt, 0);
  payload.set(iv, 16);
  payload.set(encryptedBytes, 28);
  return payload;
}

async function decryptPayload(payload: Uint8Array, password: string): Promise<Uint8Array> {
  if (!password) {
    throw new Error('This message is password protected. Enter the password.');
  }
  if (payload.length < CRYPTO_OVERHEAD_BYTES) {
    throw new Error('No hidden message found in this image.');
  }

  const salt = payload.slice(0, 16);
  const iv = payload.slice(16, 28);
  const ciphertextWithTag = payload.slice(28);

  try {
    const key = await deriveAesKey(password, salt, ['decrypt']);
    const decryptedBuffer = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv as BufferSource,
      },
      key,
      ciphertextWithTag as BufferSource
    );
    return new Uint8Array(decryptedBuffer);
  } catch {
    throw new Error('Wrong password.');
  }
}

export function embedBytesInImageData(source: ImageData, dataBytes: Uint8Array): ImageData {
  const totalChannelsNeeded = dataBytes.length * 8;
  const totalChannelsAvailable = source.width * source.height * 3;
  if (totalChannelsNeeded > totalChannelsAvailable) {
    throw new Error('Message exceeds image capacity.');
  }

  const output = new Uint8ClampedArray(source.data);
  const pixelCount = source.width * source.height;

  // Flatten alpha on every output pixel so canvas alpha premultiplication never corrupts LSBs.
  for (let p = 0; p < pixelCount; p++) {
    output[p * 4 + 3] = 255;
  }

  let channelCursor = 0;
  for (let byteIdx = 0; byteIdx < dataBytes.length; byteIdx++) {
    const byte = dataBytes[byteIdx];
    for (let bitPos = 7; bitPos >= 0; bitPos--) {
      const bit = (byte >> bitPos) & 1;
      const pixelIndex = Math.floor(channelCursor / 3);
      const channelOffset = channelCursor % 3; // 0 = R, 1 = G, 2 = B
      const rgbaIndex = pixelIndex * 4 + channelOffset;

      output[rgbaIndex] = (output[rgbaIndex] & 0xfe) | bit;
      channelCursor++;
    }
  }

  return new ImageData(output, source.width, source.height);
}

function readBytesFromImageData(source: ImageData, startByteIndex: number, byteCount: number): Uint8Array {
  const result = new Uint8Array(byteCount);
  const data = source.data;
  let channelCursor = startByteIndex * 8;

  for (let byteIdx = 0; byteIdx < byteCount; byteIdx++) {
    let value = 0;
    for (let bitPos = 0; bitPos < 8; bitPos++) {
      const pixelIndex = Math.floor(channelCursor / 3);
      const channelOffset = channelCursor % 3;
      const rgbaIndex = pixelIndex * 4 + channelOffset;
      const bit = data[rgbaIndex] & 1;
      value = (value << 1) | bit;
      channelCursor++;
    }
    result[byteIdx] = value;
  }

  return result;
}

export async function hideMessageInImageData(
  source: ImageData,
  message: string,
  password: string
): Promise<{
  stegoImageData: ImageData;
  payloadBytes: number;
  messageBytes: number;
  encrypted: boolean;
}> {
  const usePassword = password.length > 0;
  const messageBytes = new TextEncoder().encode(message);
  const capacity = calculateCapacity(source.width, source.height, usePassword);

  if (messageBytes.length > capacity) {
    throw new Error(
      `Message is too long (${messageBytes.length} bytes). Maximum capacity for this image${usePassword ? ' with password encryption' : ''} is ${capacity} bytes.`
    );
  }

  const payload = usePassword ? await encryptPayload(messageBytes, password) : messageBytes;
  const packet = new Uint8Array(HEADER_BYTES + payload.length);

  packet[0] = STEGO_MAGIC_0;
  packet[1] = STEGO_MAGIC_1;
  packet[2] = usePassword ? 1 : 0;

  const len = payload.length;
  packet[3] = (len >>> 24) & 0xff;
  packet[4] = (len >>> 16) & 0xff;
  packet[5] = (len >>> 8) & 0xff;
  packet[6] = len & 0xff;
  packet.set(payload, HEADER_BYTES);

  const stegoImageData = embedBytesInImageData(source, packet);
  return {
    stegoImageData,
    payloadBytes: payload.length,
    messageBytes: messageBytes.length,
    encrypted: usePassword,
  };
}

interface ParsedHeader {
  valid: boolean;
  encrypted: boolean;
  payloadLength: number;
}

function parseHeader(source: ImageData): ParsedHeader {
  const totalImageBytes = Math.floor((source.width * source.height * 3) / 8);
  if (totalImageBytes < HEADER_BYTES) {
    return { valid: false, encrypted: false, payloadLength: 0 };
  }

  const header = readBytesFromImageData(source, 0, HEADER_BYTES);
  if (header[0] !== STEGO_MAGIC_0 || header[1] !== STEGO_MAGIC_1) {
    return { valid: false, encrypted: false, payloadLength: 0 };
  }

  const flag = header[2];
  if (flag !== 0 && flag !== 1) {
    return { valid: false, encrypted: false, payloadLength: 0 };
  }

  const payloadLength =
    ((header[3] << 24) | (header[4] << 16) | (header[5] << 8) | header[6]) >>> 0;

  if (HEADER_BYTES + payloadLength > totalImageBytes) {
    return { valid: false, encrypted: false, payloadLength: 0 };
  }

  if (flag === 1 && payloadLength < CRYPTO_OVERHEAD_BYTES) {
    return { valid: false, encrypted: false, payloadLength: 0 };
  }

  return {
    valid: true,
    encrypted: flag === 1,
    payloadLength,
  };
}

export async function revealMessageFromImageData(
  source: ImageData,
  password: string
): Promise<{ message: string; encrypted: boolean }> {
  const header = parseHeader(source);
  if (!header.valid) {
    throw new Error('No hidden message found in this image.');
  }

  if (header.encrypted && !password) {
    throw new Error('This message is password protected. Enter the password.');
  }

  const payload = readBytesFromImageData(source, HEADER_BYTES, header.payloadLength);
  const plainBytes = header.encrypted ? await decryptPayload(payload, password) : payload;

  try {
    const decoder = new TextDecoder('utf-8', { fatal: true });
    return {
      message: decoder.decode(plainBytes),
      encrypted: header.encrypted,
    };
  } catch {
    throw new Error('No hidden message found in this image.');
  }
}

export function analyseImageData(source: ImageData): AnalysisReport {
  const plainCapacityBytes = calculateCapacity(source.width, source.height, false);
  const encryptedCapacityBytes = calculateCapacity(source.width, source.height, true);
  const header = parseHeader(source);

  return {
    width: source.width,
    height: source.height,
    plainCapacityBytes,
    encryptedCapacityBytes,
    approxCharsPlain: plainCapacityBytes,
    approxCharsEncrypted: encryptedCapacityBytes,
    hasHiddenMessage: header.valid,
    isPasswordProtected: header.valid ? header.encrypted : false,
  };
}

export function generateDifferenceMap(
  original: ImageData,
  modified: ImageData
): { dataUrl: string; changedPixels: number; changedChannels: number } {
  const width = modified.width;
  const height = modified.height;
  const diff = new Uint8ClampedArray(width * height * 4);
  const origData = original.data;
  const modData = modified.data;

  let changedPixels = 0;
  let changedChannels = 0;

  for (let i = 0; i < modData.length; i += 4) {
    const dr = Math.abs(origData[i] - modData[i]);
    const dg = Math.abs(origData[i + 1] - modData[i + 1]);
    const db = Math.abs(origData[i + 2] - modData[i + 2]);

    if (dr > 0 || dg > 0 || db > 0) {
      changedPixels++;
    }
    if (dr > 0) changedChannels++;
    if (dg > 0) changedChannels++;
    if (db > 0) changedChannels++;

    diff[i] = Math.min(255, dr * 255);
    diff[i + 1] = Math.min(255, dg * 255);
    diff[i + 2] = Math.min(255, db * 255);
    diff[i + 3] = 255;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available.');
  }
  ctx.putImageData(new ImageData(diff, width, height), 0, 0);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    changedPixels,
    changedChannels,
  };
}

function createSyntheticImageData(width: number, height: number): ImageData {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      data[idx] = (x * 13 + y * 7) & 0xff;
      data[idx + 1] = (x * 5 + y * 19) & 0xff;
      data[idx + 2] = (x * 23 + y * 3) & 0xff;
      data[idx + 3] = 255;
    }
  }
  return new ImageData(data, width, height);
}

export async function runStegoSelfTests(): Promise<SelfTestItem[]> {
  const results: SelfTestItem[] = [];
  const sampleImage = createSyntheticImageData(64, 64);

  // 1. Hide and reveal "Meet me at 5 PM" with no password (full PNG roundtrip)
  try {
    const { stegoImageData } = await hideMessageInImageData(sampleImage, 'Meet me at 5 PM', '');
    const blob = await imageDataToPngBlob(stegoImageData);
    const decoded = await loadImageBlobToImageData(blob);
    const revealed = await revealMessageFromImageData(decoded.imageData, '');
    const passed = revealed.message === 'Meet me at 5 PM' && !revealed.encrypted;
    results.push({
      name: 'Hide & reveal without password',
      passed,
      detail: passed ? 'Roundtrip matched "Meet me at 5 PM"' : `Got "${revealed.message}"`,
    });
  } catch (err) {
    results.push({
      name: 'Hide & reveal without password',
      passed: false,
      detail: err instanceof Error ? err.message : String(err),
    });
  }

  // 2, 3, 4. Password "secret": right, wrong, and missing passwords
  let encryptedPngImageData: ImageData | null = null;
  try {
    const { stegoImageData } = await hideMessageInImageData(sampleImage, 'Meet me at 5 PM', 'secret');
    const blob = await imageDataToPngBlob(stegoImageData);
    const decoded = await loadImageBlobToImageData(blob);
    encryptedPngImageData = decoded.imageData;

    const revealed = await revealMessageFromImageData(encryptedPngImageData, 'secret');
    const passed = revealed.message === 'Meet me at 5 PM' && revealed.encrypted;
    results.push({
      name: 'Hide & reveal with right password',
      passed,
      detail: passed ? 'Decrypted "Meet me at 5 PM"' : `Got "${revealed.message}"`,
    });
  } catch (err) {
    results.push({
      name: 'Hide & reveal with right password',
      passed: false,
      detail: err instanceof Error ? err.message : String(err),
    });
  }

  try {
    if (!encryptedPngImageData) throw new Error('Missing encrypted test image');
    await revealMessageFromImageData(encryptedPngImageData, 'wrong-password');
    results.push({
      name: 'Reveal with wrong password',
      passed: false,
      detail: 'Expected an error but decryption succeeded',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const passed = msg === 'Wrong password.';
    results.push({
      name: 'Reveal with wrong password',
      passed,
      detail: passed ? `Received expected error: "${msg}"` : `Unexpected error: "${msg}"`,
    });
  }

  try {
    if (!encryptedPngImageData) throw new Error('Missing encrypted test image');
    await revealMessageFromImageData(encryptedPngImageData, '');
    results.push({
      name: 'Reveal with missing password',
      passed: false,
      detail: 'Expected an error but succeeded',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const passed = msg === 'This message is password protected. Enter the password.';
    results.push({
      name: 'Reveal with missing password',
      passed,
      detail: passed ? `Received expected error: "${msg}"` : `Unexpected error: "${msg}"`,
    });
  }

  // 5. Message that is too long
  try {
    const tinyImage = createSyntheticImageData(8, 8); // floor(64*3/8) - 7 = 24 - 7 = 17 bytes
    const tooLongMsg = 'This message is definitely longer than seventeen bytes.';
    await hideMessageInImageData(tinyImage, tooLongMsg, '');
    results.push({
      name: 'Reject message exceeding capacity',
      passed: false,
      detail: 'Expected capacity error but succeeded',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const passed = msg.toLowerCase().includes('too long') && msg.includes('17 bytes');
    results.push({
      name: 'Reject message exceeding capacity',
      passed,
      detail: passed ? `Received expected error: "${msg}"` : `Unexpected error: "${msg}"`,
    });
  }

  // 6. Image with no hidden data
  try {
    const cleanImage = createSyntheticImageData(32, 32);
    // Ensure first two LSB-decoded bytes are not 'S' 'T'
    cleanImage.data[0] = cleanImage.data[0] & 0xfe;
    await revealMessageFromImageData(cleanImage, '');
    results.push({
      name: 'Image with no hidden data',
      passed: false,
      detail: 'Expected error but revealed a message',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const passed = msg === 'No hidden message found in this image.';
    results.push({
      name: 'Image with no hidden data',
      passed,
      detail: passed ? `Received expected error: "${msg}"` : `Unexpected error: "${msg}"`,
    });
  }

  console.groupCollapsed('Hidden in Plain Sight — Self-Test Suite');
  for (const item of results) {
    const tag = item.passed ? 'PASS' : 'FAIL';
    console.log(`[${tag}] ${item.name} — ${item.detail}`);
  }
  const allPassed = results.every((r) => r.passed);
  console.log(`Summary: ${results.filter((r) => r.passed).length}/${results.length} passed (${allPassed ? 'PASS' : 'FAIL'})`);
  console.groupEnd();

  return results;
}
