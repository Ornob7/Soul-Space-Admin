// Single place for deployment settings. Set them in .env.local (see
// .env.example); the fallbacks keep the original production values.

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://soulspacebackend.coderbangla.com/api/v1"
).replace(/\/+$/, "");

/** Origin of the API (for files it serves, e.g. local uploads). */
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1$/, "");

export const S3_BUCKET = process.env.NEXT_PUBLIC_AWS_S3_BUCKET || "soul-space-s3-bucket";
export const S3_REGION = process.env.NEXT_PUBLIC_AWS_REGION || "ap-south-1";
