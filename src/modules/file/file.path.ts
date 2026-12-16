import { randomUUID } from 'node:crypto';
import { basename, extname } from 'node:path';
import { RESOURCE_PREFIX } from '../../core/storage/storage.constants.js';

export type UploadFolder = 'upload' | 'avatar' | 'download' | 'import';

/** yyyy/MM/dd */
export function datePath(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}/${m}/${d}`;
}

/** 去掉路径与危险字符，只保留文件名主体 */
export function safeBaseName(originalName: string): string {
  const base = basename(originalName).replace(/\.[^.]+$/, '');
  const cleaned = base
    .replace(/[^\w\u4e00-\u9fa5-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'file';
}

function normalizeExtension(
  extension: string | undefined,
  originalName: string,
): string {
  const fromInfo = extension?.replace(/^\./, '').toLowerCase();
  if (fromInfo) {
    return fromInfo;
  }
  return extname(originalName).replace(/^\./, '').toLowerCase() || 'bin';
}

/**
 * 通用上传键：`upload/yyyy/MM/dd/原名_短id.ext`
 * 对齐若依 extractFilename。
 */
export function buildUploadKey(
  originalName: string,
  extension?: string,
  folder: UploadFolder = 'upload',
): string {
  const ext = normalizeExtension(extension, originalName);
  const name = safeBaseName(originalName);
  const id = randomUUID().replace(/-/g, '').slice(0, 8);
  return `${folder}/${datePath()}/${name}_${id}.${ext}`;
}

/**
 * 头像键：`avatar/yyyy/MM/dd/uuid.ext`
 * 对齐若依 uuidFilename。
 */
export function buildAvatarKey(
  originalName: string,
  extension?: string,
): string {
  const ext = normalizeExtension(extension, originalName);
  return `avatar/${datePath()}/${randomUUID().replace(/-/g, '')}.${ext}`;
}

/** `/profile/upload/...` → `upload/...` */
export function stripResourcePrefix(resource: string): string {
  const trimmed = resource.trim();
  if (trimmed.startsWith(`${RESOURCE_PREFIX}/`)) {
    return trimmed.slice(RESOURCE_PREFIX.length + 1);
  }
  if (trimmed === RESOURCE_PREFIX) {
    return '';
  }
  return trimmed.replace(/^\//, '');
}

/** `upload/...` → `/profile/upload/...` */
export function toResourcePath(key: string): string {
  const normalized = key.replace(/^\/+/, '');
  return `${RESOURCE_PREFIX}/${normalized}`;
}

export function keyFileName(key: string): string {
  const normalized = key.replace(/\\/g, '/');
  const idx = normalized.lastIndexOf('/');
  return idx >= 0 ? normalized.slice(idx + 1) : normalized;
}
