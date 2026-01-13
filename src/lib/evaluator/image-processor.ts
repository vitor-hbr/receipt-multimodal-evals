import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

/**
 * Process a receipt image for better OCR/extraction
 * Applies contrast enhancement
 */
export async function preprocessImage(
  inputPath: string,
  contrastFactor: number = 1.0
): Promise<Buffer> {
  // Read the image
  const image = sharp(inputPath);

  // Apply contrast enhancement using linear adjustment
  // contrast of 1.0 means no change, > 1.0 increases contrast
  const enhanced = await image
    .linear(contrastFactor, -(128 * (contrastFactor - 1)))
    .png()
    .toBuffer();

  return enhanced;
}

/**
 * Process and save image to a temporary file
 * Returns the path to the temporary file
 */
export async function preprocessImageToFile(
  inputPath: string,
  contrastFactor: number = 1.0
): Promise<string> {
  const buffer = await preprocessImage(inputPath, contrastFactor);

  // Create a temporary file
  const tempDir = os.tmpdir();
  const tempFilename = `receipt_${Date.now()}_${Math.random().toString(36).slice(2)}.png`;
  const tempPath = path.join(tempDir, tempFilename);

  await fs.writeFile(tempPath, buffer);

  return tempPath;
}

/**
 * Convert image buffer to base64 string
 */
export function imageBufferToBase64(buffer: Buffer): string {
  return buffer.toString('base64');
}

/**
 * Read an image file and return as base64
 */
export async function readImageAsBase64(imagePath: string): Promise<string> {
  const buffer = await fs.readFile(imagePath);
  return buffer.toString('base64');
}

/**
 * Clean up a temporary file
 */
export async function cleanupTempFile(tempPath: string): Promise<void> {
  try {
    await fs.unlink(tempPath);
  } catch {
    // Ignore errors during cleanup
  }
}
