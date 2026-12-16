import { extname } from 'node:path';
import type { UploadFileInfo } from '@nestjs/storage';

/** 若依 MimeTypeUtils.DEFAULT_ALLOWED_EXTENSION */
export const DEFAULT_ALLOWED_EXTENSIONS = [
  'bmp',
  'gif',
  'jpg',
  'jpeg',
  'png',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'txt',
  'rar',
  'zip',
  'gz',
  'bz2',
  'mp4',
  'avi',
  'rmvb',
  'pdf',
] as const;

/** 头像仅允许图片 */
export const IMAGE_EXTENSIONS = [
  'bmp',
  'gif',
  'jpg',
  'jpeg',
  'png',
  'webp',
] as const;

const EXT_TO_MIME: Record<string, string> = {
  bmp: 'image/bmp',
  gif: 'image/gif',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain; charset=utf-8',
  rar: 'application/vnd.rar',
  zip: 'application/zip',
  gz: 'application/gzip',
  bz2: 'application/x-bzip2',
  mp4: 'video/mp4',
  avi: 'video/x-msvideo',
  rmvb: 'application/vnd.rn-realmedia-vbr',
  pdf: 'application/pdf',
};

export const DEFAULT_ALLOWED_CONTENT_TYPES = [
  ...new Set(DEFAULT_ALLOWED_EXTENSIONS.map((ext) => EXT_TO_MIME[ext])),
];

export const IMAGE_CONTENT_TYPES = [
  ...new Set(IMAGE_EXTENSIONS.map((ext) => EXT_TO_MIME[ext])),
];

export function extensionOf(fileName: string): string {
  return extname(fileName).replace(/^\./, '').toLowerCase();
}

export function isAllowedExtension(
  fileName: string,
  allowed: readonly string[] = DEFAULT_ALLOWED_EXTENSIONS,
): boolean {
  return allowed.includes(extensionOf(fileName));
}

/**
 * uploadToDisk 在魔数识别失败时的回退：按扩展名映射 MIME（对齐若依按后缀校验）。
 * 魔数已识别的图片/PDF 不会走到这里。
 */
export function detectAllowedUploadType(
  _bytes: Buffer,
  file: UploadFileInfo,
): string | undefined {
  const ext = extensionOf(file.originalname);
  if (
    !DEFAULT_ALLOWED_EXTENSIONS.includes(
      ext as (typeof DEFAULT_ALLOWED_EXTENSIONS)[number],
    )
  ) {
    return undefined;
  }
  return EXT_TO_MIME[ext];
}

export function detectImageUploadType(
  _bytes: Buffer,
  file: UploadFileInfo,
): string | undefined {
  const ext = extensionOf(file.originalname);
  if (!IMAGE_EXTENSIONS.includes(ext as (typeof IMAGE_EXTENSIONS)[number])) {
    return undefined;
  }
  return EXT_TO_MIME[ext];
}
