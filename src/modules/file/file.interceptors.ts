import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-node';
import { uploadToDisk } from '@nestjs/storage';
import { PROFILE_DISK } from '../../core/storage/storage.constants.js';
import { MAX_UPLOAD_BYTES } from './file.constants.js';
import {
  DEFAULT_ALLOWED_CONTENT_TYPES,
  IMAGE_CONTENT_TYPES,
  detectAllowedUploadType,
  detectImageUploadType,
} from './file.mime.js';
import { buildAvatarKey, buildUploadKey } from './file.path.js';

function uploadLimits(maxFiles = 1) {
  return { fileSize: MAX_UPLOAD_BYTES, files: maxFiles };
}

/** 单文件上传（字段名 `file`） */
export function FileUploadInterceptor() {
  return FileInterceptor('file', {
    storage: uploadToDisk({
      disk: PROFILE_DISK,
      contentTypes: DEFAULT_ALLOWED_CONTENT_TYPES,
      detectContentType: detectAllowedUploadType,
      key: (file) =>
        buildUploadKey(file.originalname, file.extension, 'upload'),
    }),
    limits: uploadLimits(1),
  });
}

/** 多文件上传（字段名 `files`） */
export function FileUploadsInterceptor(maxCount = 10) {
  return FilesInterceptor('files', maxCount, {
    storage: uploadToDisk({
      disk: PROFILE_DISK,
      contentTypes: DEFAULT_ALLOWED_CONTENT_TYPES,
      detectContentType: detectAllowedUploadType,
      key: (file) =>
        buildUploadKey(file.originalname, file.extension, 'upload'),
    }),
    limits: uploadLimits(maxCount),
  });
}

/** 头像上传（字段名 `avatarfile`，仅图片） */
export function AvatarUploadInterceptor() {
  return FileInterceptor('avatarfile', {
    storage: uploadToDisk({
      disk: PROFILE_DISK,
      contentTypes: IMAGE_CONTENT_TYPES,
      detectContentType: detectImageUploadType,
      key: (file) => buildAvatarKey(file.originalname, file.extension),
    }),
    limits: uploadLimits(1),
  });
}
