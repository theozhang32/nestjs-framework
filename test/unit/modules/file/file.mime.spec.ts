import {
  detectAllowedUploadType,
  isAllowedExtension,
} from '../../../../src/modules/file/file.mime.js';

describe('file.mime', () => {
  it('按扩展名判断白名单', () => {
    expect(isAllowedExtension('a.PNG')).toBe(true);
    expect(isAllowedExtension('a.exe')).toBe(false);
  });

  it('detectAllowedUploadType 回退到扩展名 MIME', () => {
    expect(
      detectAllowedUploadType(Buffer.alloc(0), {
        fieldname: 'file',
        originalname: 'sheet.xlsx',
        mimetype: 'application/octet-stream',
        contentType: undefined,
        extension: '',
      }),
    ).toBe(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
  });
});
