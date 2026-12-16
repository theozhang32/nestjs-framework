import { z } from 'zod';
import {
  binaryFileProperty,
  binaryFilesProperty,
} from '../../common/schemas/swagger-multipart.js';
import { ajaxOkSchema } from '../../common/schemas/swagger-response.js';

export const downloadQuerySchema = z.object({
  fileName: z.string().trim().min(1).meta({
    description: '下载文件名（download 目录下）',
    example: '1700000000000_demo.xlsx',
  }),
  delete: z.stringbool().optional().default(false).meta({
    description: '下载后是否删除',
    example: false,
  }),
});
export type DownloadQuery = z.infer<typeof downloadQuerySchema>;

export const downloadResourceQuerySchema = z.object({
  resource: z.string().trim().min(1).meta({
    description: '资源路径（/profile/...）',
    example: '/profile/upload/2024/01/01/a.png',
  }),
});
export type DownloadResourceQuery = z.infer<typeof downloadResourceQuerySchema>;

/** 单文件上传 multipart body（字段名 `file`） */
export const fileUploadBodyOpenApi = {
  type: 'object' as const,
  required: ['file'],
  properties: {
    file: binaryFileProperty('上传文件'),
  },
};

/** 多文件上传 multipart body（字段名 `files`） */
export const filesUploadBodyOpenApi = {
  type: 'object' as const,
  required: ['files'],
  properties: {
    files: binaryFilesProperty('上传文件列表'),
  },
};

/** 单文件上传响应：`{ code, msg, url, fileName, newFileName, originalFilename }` */
export const fileUploadResultSchema = ajaxOkSchema.extend({
  url: z.string().meta({
    description: '文件访问 URL',
    example: 'http://localhost:3000/profile/upload/2024/01/01/a.png',
  }),
  fileName: z.string().meta({
    description: '资源路径',
    example: '/profile/upload/2024/01/01/a.png',
  }),
  newFileName: z.string().meta({
    description: '存储文件名',
    example: 'a.png',
  }),
  originalFilename: z.string().meta({
    description: '原始文件名',
    example: 'demo.png',
  }),
});

/** 批量上传响应：各字段用逗号拼接 */
export const filesUploadResultSchema = ajaxOkSchema.extend({
  urls: z.string().meta({
    description: '文件访问 URL，多个用逗号分隔',
    example: 'http://localhost:3000/profile/upload/2024/01/01/a.png',
  }),
  fileNames: z.string().meta({
    description: '资源路径，多个用逗号分隔',
    example: '/profile/upload/2024/01/01/a.png',
  }),
  newFileNames: z.string().meta({
    description: '存储文件名，多个用逗号分隔',
    example: 'a.png',
  }),
  originalFilenames: z.string().meta({
    description: '原始文件名，多个用逗号分隔',
    example: 'demo.png',
  }),
});
