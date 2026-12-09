const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_INPUT_BYTES = 5 * 1024 * 1024;
const TARGET_DATA_URL_BYTES = 180 * 1024;

export interface CompressedImage {
  dataUrl: string;
  mime: string;
  size: number;
  width: number;
  height: number;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read this image file."));
    };
    img.src = objectUrl;
  });
}

function encodeCanvas(
  canvas: HTMLCanvasElement,
  quality: number,
): { dataUrl: string; mime: string } {
  const webp = canvas.toDataURL("image/webp", quality);
  if (webp.startsWith("data:image/webp")) {
    return { dataUrl: webp, mime: "image/webp" };
  }
  return {
    dataUrl: canvas.toDataURL("image/jpeg", quality),
    mime: "image/jpeg",
  };
}

export async function compressImageFile(file: File): Promise<CompressedImage> {
  if (!ALLOWED_MIME.has(file.type)) {
    throw new Error("Only PNG, JPG, and WebP images are allowed.");
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error("Image exceeds the 5 MB upload limit.");
  }

  const img = await loadImage(file);
  const steps = [
    { maxDim: 960, quality: 0.78 },
    { maxDim: 960, quality: 0.62 },
    { maxDim: 800, quality: 0.5 },
    { maxDim: 640, quality: 0.42 },
    { maxDim: 480, quality: 0.35 },
  ];

  let lastResult: CompressedImage | null = null;
  for (const { maxDim, quality } of steps) {
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Your browser could not process this image.");
    }
    ctx.drawImage(img, 0, 0, width, height);
    const { dataUrl, mime } = encodeCanvas(canvas, quality);
    const approxBytes = Math.round((dataUrl.length * 3) / 4);
    lastResult = { dataUrl, mime, size: approxBytes, width, height };
    if (dataUrl.length <= TARGET_DATA_URL_BYTES) {
      return lastResult;
    }
  }

  if (!lastResult || lastResult.dataUrl.length > 450 * 1024) {
    throw new Error(
      "Image is still too large after compression. Choose a smaller photo.",
    );
  }
  return lastResult;
}
