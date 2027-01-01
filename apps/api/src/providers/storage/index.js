import {
  assertImageUpload,
  contentTypeForUploadKey,
  detectImageMagic,
  localStorageProvider,
} from './local.js';

export function getStorageProvider() {
  // S3 signed URLs can replace this adapter later without changing routes.
  return localStorageProvider;
}

export { assertImageUpload, contentTypeForUploadKey, detectImageMagic };
