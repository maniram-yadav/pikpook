import sharp from 'sharp';

export async function processOutput(
  buffer: Buffer,
  format: string,
  maxWidth?: number,
  maxHeight?: number,
): Promise<Buffer> {
  let pipeline = sharp(buffer);

  if (maxWidth) {
    pipeline = pipeline.resize({
      width: maxWidth,
      height: maxHeight,
      fit: 'inside',
      withoutEnlargement: true,
    });
  }

  switch (format) {
    case 'jpeg':
      pipeline = pipeline.jpeg({ quality: 90 });
      break;
    case 'webp':
      pipeline = pipeline.webp({ quality: 90 });
      break;
    case 'png':
    default:
      pipeline = pipeline.png();
      break;
  }

  return pipeline.toBuffer();
}

export async function getImageDimensions(
  buffer: Buffer,
): Promise<{ width: number; height: number }> {
  const metadata = await sharp(buffer).metadata();
  return {
    width: metadata.width ?? 0,
    height: metadata.height ?? 0,
  };
}
