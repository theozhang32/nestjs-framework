import { Injectable, StreamableFile } from '@nestjs/common';
import { excelFile, writeExcel } from '../../../common/excel/excel.js';
import { BizException } from '../../../common/errors/biz.exception.js';
import { postExportColumns } from './post.excel.js';
import { toPostView, PostView } from './post.mapper.js';
import { PostRepository } from './post.repository.js';
import { CreatePost, PostListQuery, UpdatePost } from './post.schemas.js';

const EXPORT_PAGE_SIZE = 10_000;

@Injectable()
export class PostService {
  constructor(private readonly posts: PostRepository) {}

  async list(query: PostListQuery) {
    const [rows, total] = await this.posts.findPage(query);
    return { rows: rows.map(toPostView), total };
  }

  async export(query: PostListQuery): Promise<StreamableFile> {
    const [rows] = await this.posts.findPage({
      ...query,
      pageNum: 1,
      pageSize: EXPORT_PAGE_SIZE,
    });
    const buffer = await writeExcel(
      '岗位数据',
      postExportColumns,
      rows.map(toPostView),
    );
    return excelFile(buffer, '岗位数据.xlsx');
  }

  async options(): Promise<PostView[]> {
    const rows = await this.posts.listAll();
    return rows.map(toPostView);
  }

  async findOne(postId: number): Promise<PostView> {
    return toPostView(await this.require(postId));
  }

  async create(input: CreatePost, operatorName = ''): Promise<void> {
    await this.assertUnique(input.postName, input.postCode);
    await this.posts.add({
      postCode: input.postCode,
      postName: input.postName,
      postSort: input.postSort,
      status: input.status,
      remark: input.remark ?? null,
      operatorName,
    });
  }

  async update(input: UpdatePost, operatorName = ''): Promise<void> {
    await this.require(input.postId);
    await this.assertUnique(input.postName, input.postCode, input.postId);
    await this.posts.update(input.postId, {
      postCode: input.postCode,
      postName: input.postName,
      postSort: input.postSort,
      status: input.status,
      remark: input.remark ?? null,
      operatorName,
    });
  }

  async remove(postIds: number[]): Promise<void> {
    for (const postId of postIds) {
      const post = await this.require(postId);
      const used = await this.posts.countUsers(postId);
      if (used > 0) {
        throw new BizException(`${post.postName}已分配,不能删除`);
      }
    }
    await this.posts.deleteByIds(postIds);
  }

  private async require(postId: number) {
    const post = await this.posts.findById(postId);
    if (!post) {
      throw new BizException('岗位不存在', 404);
    }
    return post;
  }

  private async assertUnique(
    postName: string,
    postCode: string,
    postId?: number,
  ) {
    const byName = await this.posts.findByName(postName);
    if (byName && byName.postId !== postId) {
      throw new BizException(
        `${postId == null ? '新增' : '修改'}岗位「${postName}」失败，岗位名称已存在`,
      );
    }
    const byCode = await this.posts.findByCode(postCode);
    if (byCode && byCode.postId !== postId) {
      throw new BizException(
        `${postId == null ? '新增' : '修改'}岗位「${postName}」失败，岗位编码已存在`,
      );
    }
  }
}
