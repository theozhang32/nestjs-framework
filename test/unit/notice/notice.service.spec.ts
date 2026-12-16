import { Test } from '@nestjs/testing';
import { NoticeReadRepository } from '../../../src/modules/notice/notice-read.repository.js';
import { NoticeRepository } from '../../../src/modules/notice/notice.repository.js';
import { NoticeService } from '../../../src/modules/notice/notice.service.js';

describe('NoticeService', () => {
  const notices = {
    findPage: vi.fn(),
    findById: vi.fn(),
    listOpenTop: vi.fn(),
    add: vi.fn(),
    update: vi.fn(),
    deleteByIds: vi.fn(),
  };
  const reads = {
    findReadNoticeIds: vi.fn(),
    markRead: vi.fn(),
    markReadBatch: vi.fn(),
    deleteByNoticeIds: vi.fn(),
    findReadUsersPage: vi.fn(),
  };

  let service: NoticeService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        NoticeService,
        { provide: NoticeRepository, useValue: notices },
        { provide: NoticeReadRepository, useValue: reads },
      ],
    }).compile();
    service = module.get(NoticeService);
  });

  it('公告不存在时拒绝查询', async () => {
    notices.findById.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toThrow('公告不存在');
  });

  it('删除前清理已读记录', async () => {
    notices.findById.mockResolvedValue({ noticeId: 1 });
    await service.remove([1]);
    expect(reads.deleteByNoticeIds).toHaveBeenCalledWith([1]);
    expect(notices.deleteByIds).toHaveBeenCalledWith([1]);
  });

  it('listTop 返回带 isRead 与 unreadCount 的 AjaxResult', async () => {
    notices.listOpenTop.mockResolvedValue([
      {
        noticeId: 2,
        noticeTitle: '维护',
        noticeType: '1',
        status: '0',
        createBy: 'admin',
        createTime: new Date('2026-01-01T00:00:00'),
      },
      {
        noticeId: 1,
        noticeTitle: '发布',
        noticeType: '2',
        status: '0',
        createBy: 'admin',
        createTime: new Date('2026-01-01T00:00:00'),
      },
    ]);
    reads.findReadNoticeIds.mockResolvedValue(new Set([1]));

    const result = await service.listTop(7);
    expect(result.code).toBe(0);
    expect(result.unreadCount).toBe(1);
    expect(result.data).toEqual([
      expect.objectContaining({ noticeId: 2, isRead: false }),
      expect.objectContaining({ noticeId: 1, isRead: true }),
    ]);
  });

  it('标记已读前校验公告存在', async () => {
    notices.findById.mockResolvedValue(null);
    await expect(service.markRead(9, 1)).rejects.toThrow('公告不存在');
    expect(reads.markRead).not.toHaveBeenCalled();
  });
});
