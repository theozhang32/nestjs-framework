import { Test } from '@nestjs/testing';
import { getDiskToken, InMemoryDisk } from '@nestjs/storage';
import { AppConfigService } from '../../../../src/core/config/app-config.service.js';
import { PROFILE_DISK } from '../../../../src/core/storage/storage.constants.js';
import { FileService } from '../../../../src/modules/file/file.service.js';

describe('FileService', () => {
  let fileService: FileService;
  const disk = new InMemoryDisk({
    publicUrl: 'http://localhost:3000/profile',
  });

  beforeEach(async () => {
    disk.clear();
    const module = await Test.createTestingModule({
      providers: [
        FileService,
        {
          provide: AppConfigService,
          useValue: {
            uploadDir: './upload-test',
            appUrl: 'http://localhost:3000',
          },
        },
        { provide: getDiskToken(PROFILE_DISK), useValue: disk },
      ],
    }).compile();

    fileService = module.get(FileService);
  });

  it('toUploadResult 拼出上传响应字段', async () => {
    await disk.put('upload/2026/03/16/a_1.png', Buffer.from('x'), {
      contentType: 'image/png',
    });
    const result = fileService.toUploadResult({
      fieldname: 'file',
      originalname: 'a.png',
      encoding: '7bit',
      mimetype: 'image/png',
      size: 1,
      key: 'upload/2026/03/16/a_1.png',
      contentType: 'image/png',
    });
    expect(result.fileName).toBe('/profile/upload/2026/03/16/a_1.png');
    expect(result.newFileName).toBe('a_1.png');
    expect(result.url).toBe(
      'http://localhost:3000/profile/upload/2026/03/16/a_1.png',
    );
  });

  it('拒绝路径穿越的下载', () => {
    expect(() => fileService.downloadKey('../a.png')).toThrow(/非法/);
    expect(() =>
      fileService.resourceKey('/profile/../etc/passwd.png'),
    ).toThrow(/非法/);
  });

  it('downloadKey 只接受 download 目录下的文件名', () => {
    expect(fileService.downloadKey('report_1.xlsx')).toBe(
      'download/report_1.xlsx',
    );
    expect(() => fileService.downloadKey('upload/a.png')).toThrow(/非法/);
  });
});
