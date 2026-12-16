import { Injectable } from '@nestjs/common';
import {
  InjectDisk,
  type StorageDisk,
  type StoredUpload,
} from '@nestjs/storage';
import { BizException } from '../../common/errors/biz.exception.js';
import { FileErrorCodes } from './error-codes.js';
import { AppConfigService } from '../../core/config/app-config.service.js';
import {
  PROFILE_DISK,
  RESOURCE_PREFIX,
} from '../../core/storage/storage.constants.js';
import {
  FILE_DELIMITER,
  MAX_ORIGINAL_NAME_LENGTH,
} from './file.constants.js';
import {
  DEFAULT_ALLOWED_EXTENSIONS,
  isAllowedExtension,
} from './file.mime.js';
import {
  keyFileName,
  stripResourcePrefix,
  toResourcePath,
} from './file.path.js';

export type FileUploadResult = {
  url: string;
  fileName: string;
  newFileName: string;
  originalFilename: string;
};

@Injectable()
export class FileService {
  constructor(
    @InjectDisk(PROFILE_DISK) private readonly disk: StorageDisk,
    private readonly config: AppConfigService,
  ) {}

  /** 静态资源所在的存储盘 */
  get profileDisk(): StorageDisk {
    return this.disk;
  }

  /** 校验原始文件名长度；超限时删除已落盘文件 */
  async assertOriginalName(file: StoredUpload): Promise<void> {
    if (file.originalname.length <= MAX_ORIGINAL_NAME_LENGTH) {
      return;
    }
    await this.disk.delete(file.key);
    throw new BizException(FileErrorCodes.NAME_TOO_LONG, MAX_ORIGINAL_NAME_LENGTH);
  }

  /** 将已存储文件转为上传结果 */
  toUploadResult(file: StoredUpload): FileUploadResult {
    const fileName = toResourcePath(file.key);
    return {
      url: this.publicUrl(file.key),
      fileName,
      newFileName: keyFileName(file.key),
      originalFilename: file.originalname,
    };
  }

  /** 将多个上传结果按分隔符拼成字符串 */
  joinUploadResults(files: StoredUpload[]): {
    urls: string;
    fileNames: string;
    newFileNames: string;
    originalFilenames: string;
  } {
    const results = files.map((file) => this.toUploadResult(file));
    return {
      urls: results.map((row) => row.url).join(FILE_DELIMITER),
      fileNames: results.map((row) => row.fileName).join(FILE_DELIMITER),
      newFileNames: results.map((row) => row.newFileName).join(FILE_DELIMITER),
      originalFilenames: results
        .map((row) => row.originalFilename)
        .join(FILE_DELIMITER),
    };
  }

  /**
   * 下载前校验：禁止 `..`，扩展名须在白名单。
   * @param value 文件名或 `/profile/...` 资源路径
   */
  assertAllowDownload(value: string): void {
    if (!value || value.includes('..')) {
      throw new BizException(FileErrorCodes.INVALID_DOWNLOAD_NAME, value);
    }
    if (!isAllowedExtension(value, DEFAULT_ALLOWED_EXTENSIONS)) {
      throw new BizException(FileErrorCodes.INVALID_DOWNLOAD_NAME, value);
    }
  }

  /** `/file/download`：只读 download 目录下的文件名 */
  downloadKey(fileName: string): string {
    this.assertAllowDownload(fileName);
    const base = keyFileName(fileName);
    if (base !== fileName.replace(/\\/g, '/')) {
      throw new BizException(FileErrorCodes.INVALID_DOWNLOAD_NAME, fileName);
    }
    return `download/${base}`;
  }

  /** `/file/download/resource`：`/profile/upload/...` → storage key */
  resourceKey(resource: string): string {
    this.assertAllowDownload(resource);
    if (!resource.startsWith(`${RESOURCE_PREFIX}/`)) {
      throw new BizException(FileErrorCodes.INVALID_RESOURCE, resource);
    }
    const key = stripResourcePrefix(resource);
    if (!key || key.includes('..')) {
      throw new BizException(FileErrorCodes.INVALID_RESOURCE, resource);
    }
    return key;
  }

  /** 按存储键删除文件 */
  async deleteKey(key: string): Promise<void> {
    await this.disk.delete(key);
  }

  private publicUrl(key: string): string {
    try {
      return this.disk.url(key);
    } catch {
      const base = this.config.appUrl.replace(/\/$/, '');
      return `${base}${toResourcePath(key)}`;
    }
  }
}
