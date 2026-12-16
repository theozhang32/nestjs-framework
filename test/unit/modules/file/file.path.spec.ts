import {
  buildAvatarKey,
  buildUploadKey,
  datePath,
  safeBaseName,
  stripResourcePrefix,
  toResourcePath,
} from '../../../../src/modules/file/file.path.js';

describe('file.path', () => {
  it('datePath 格式为 yyyy/MM/dd', () => {
    expect(datePath(new Date('2026-03-16T12:00:00'))).toBe('2026/03/16');
  });

  it('safeBaseName 去掉路径与危险字符', () => {
    expect(safeBaseName('../../a b.png')).toBe('a_b');
    expect(safeBaseName('报表.xlsx')).toBe('报表');
  });

  it('buildUploadKey / buildAvatarKey 落在约定目录', () => {
    const upload = buildUploadKey('demo.png', '.png', 'upload');
    expect(upload).toMatch(
      /^upload\/\d{4}\/\d{2}\/\d{2}\/demo_[a-f0-9]{8}\.png$/,
    );

    const avatar = buildAvatarKey('face.jpg', '.jpg');
    expect(avatar).toMatch(
      /^avatar\/\d{4}\/\d{2}\/\d{2}\/[a-f0-9]{32}\.jpg$/,
    );
  });

  it('资源路径与 key 互转', () => {
    expect(toResourcePath('upload/a.png')).toBe('/profile/upload/a.png');
    expect(stripResourcePrefix('/profile/upload/a.png')).toBe('upload/a.png');
  });
});
