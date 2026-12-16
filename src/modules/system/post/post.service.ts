import { Injectable, StreamableFile } from '@nestjs/common';
import { excelFile, writeExcel } from '../../../common/excel/excel.js';
import { BizException } from '../../../common/errors/biz.exception.js';
import { SystemErrorCodes } from '../error-codes.js';
import { postExportColumns } from './post.excel.js';
import { toPostView, PostView } from './post.mapper.js';
import { PostRepository } from './post.repository.js';
import { CreatePost, PostListQuery, UpdatePost } from './post.schemas.js';

const EXPORT_PAGE_SIZE = 10_000;

@Injectable()
export class PostService {
  constructor(private readonly posts: PostRepository) {}

  /** 按条件分页查询岗位。 */
  async list(query: PostListQuery) {
    const [rows, total] = await this.posts.findPage(query);
    return { rows: rows.map(toPostView), total };
  }

  /** 按当前筛选导出岗位 Excel。 */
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

  /** 查询全部岗位，供下拉使用。 */
  async options(): Promise<PostView[]> {
    const rows = await this.posts.listAll();
    return rows.map(toPostView);
  }

  /** 查询岗位详情。 */
  async findOne(postId: number): Promise<PostView> {
    return toPostView(await this.require(postId));
  }

  /** 新增岗位。 */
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

  /** 修改岗位。 */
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

  /** 删除岗位。 */
  async remove(postIds: number[]): Promise<void> {
    for (const postId of postIds) {
      const post = await this.require(postId);
      const used = await this.posts.countUsers(postId);
      if (used > 0) {
        throw new BizException(SystemErrorCodes.POST_ALREADY_ASSIGNED, post.postName);
      }
    }
    await this.posts.deleteByIds(postIds);
  }

  private async require(postId: number) {
    const post = await this.posts.findById(postId);
    if (!post) {
      throw new BizException(SystemErrorCodes.POST_NOT_EXISTS);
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
        SystemErrorCodes.POST_NAME_DUPLICATE,
        postId == null ? '新增' : '修改',
        postName,
      );
    }
    const byCode = await this.posts.findByCode(postCode);
    if (byCode && byCode.postId !== postId) {
      throw new BizException(
        SystemErrorCodes.POST_CODE_DUPLICATE,
        postId == null ? '新增' : '修改',
        postName,
      );
    }
  }
}
