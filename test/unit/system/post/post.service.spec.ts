import { Test } from '@nestjs/testing';
import { PostRepository } from '../../../../src/modules/system/post/post.repository.js';
import { PostService } from '../../../../src/modules/system/post/post.service.js';

describe('PostService', () => {
  const posts = {
    findById: vi.fn(),
    findByName: vi.fn(),
    findByCode: vi.fn(),
    countUsers: vi.fn(),
    add: vi.fn(),
    update: vi.fn(),
    deleteByIds: vi.fn(),
  };

  let service: PostService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        PostService,
        { provide: PostRepository, useValue: posts },
      ],
    }).compile();
    service = module.get(PostService);
  });

  it('岗位编码重复时拒绝新增', async () => {
    posts.findByName.mockResolvedValue(null);
    posts.findByCode.mockResolvedValue({ postId: 2, postCode: 'ceo' });
    await expect(
      service.create({
        postCode: 'ceo',
        postName: '董事长',
        postSort: 1,
        status: '0',
      }),
    ).rejects.toThrow("新增岗位「董事长」失败，岗位编码已存在");
    expect(posts.add).not.toHaveBeenCalled();
  });

  it('已分配用户的岗位不能删除', async () => {
    posts.findById.mockResolvedValue({ postId: 1, postName: '董事长' });
    posts.countUsers.mockResolvedValue(1);
    await expect(service.remove([1])).rejects.toThrow('董事长已分配,不能删除');
    expect(posts.deleteByIds).not.toHaveBeenCalled();
  });
});
