export const MAX_CHECKIN_NOTE_LENGTH = 2000;
export const MAX_CHECKIN_MINUTES = 1440;
export const MAX_CHECKIN_IMAGE_BYTES = 5 * 1024 * 1024;
export const CHECKIN_IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";
export const CHECKIN_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
