/** Swagger multipart：单文件字段（`format: binary` 才会出现文件选择器） */
export function binaryFileProperty(description: string) {
  return {
    type: 'string' as const,
    format: 'binary' as const,
    description,
  };
}

/** Swagger multipart：多文件字段 */
export function binaryFilesProperty(description: string) {
  return {
    type: 'array' as const,
    description,
    items: {
      type: 'string' as const,
      format: 'binary' as const,
    },
  };
}
