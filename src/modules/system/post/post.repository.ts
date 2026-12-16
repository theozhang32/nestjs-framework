import { FilterQuery } from '@mikro-orm/core';
import { EntityRepository } from '@mikro-orm/mysql';
import { likeContains } from '../../../common/orm/like.js';
import { resolveOrder } from '../../../common/orm/order.js';
import { UserPost } from '../user/user-post.entity.js';
import { Post } from './post.entity.js';
import { PostListQuery } from './post.schemas.js';

const POST_ORDER = [
  'postId',
  'postCode',
  'postName',
  'postSort',
  'createTime',
  'status',
] as const;

export type PostWrite = {
  postCode: string;
  postName: string;
  postSort: number;
  status: string;
  remark: string | null;
  operatorName: string;
};

export class PostRepository extends EntityRepository<Post> {
  findPage(query: PostListQuery): Promise<[Post[], number]> {
    const where: FilterQuery<Post> = {
      ...(query.postCode
        ? { postCode: { $like: likeContains(query.postCode) } }
        : {}),
      ...(query.postName
        ? { postName: { $like: likeContains(query.postName) } }
        : {}),
      ...(query.status ? { status: query.status } : {}),
    };
    return this.findAndCount(where, {
      limit: query.pageSize,
      offset: (query.pageNum - 1) * query.pageSize,
      orderBy: resolveOrder(query.orderByColumn, query.isAsc, POST_ORDER, {
        postSort: 'asc',
        postId: 'asc',
      }),
    });
  }

  listAll(): Promise<Post[]> {
    return this.findAll({ orderBy: { postSort: 'asc', postId: 'asc' } });
  }

  findById(postId: number): Promise<Post | null> {
    return this.findOne({ postId });
  }

  findByIds(postIds: number[]): Promise<Post[]> {
    if (postIds.length === 0) {
      return Promise.resolve([]);
    }
    return this.find({ postId: { $in: postIds } });
  }

  findByName(postName: string): Promise<Post | null> {
    return this.findOne({ postName });
  }

  findByCode(postCode: string): Promise<Post | null> {
    return this.findOne({ postCode });
  }

  countUsers(postId: number): Promise<number> {
    return this.em.count(UserPost, { post: postId });
  }

  async add(input: PostWrite): Promise<Post> {
    const post = this.create({
      postCode: input.postCode,
      postName: input.postName,
      postSort: input.postSort,
      status: input.status,
      createBy: input.operatorName,
      createTime: new Date(),
      updateBy: '',
      remark: input.remark,
    });
    await this.em.flush();
    return post;
  }

  async update(postId: number, input: PostWrite): Promise<boolean> {
    const post = await this.findById(postId);
    if (!post) {
      return false;
    }
    post.postCode = input.postCode;
    post.postName = input.postName;
    post.postSort = input.postSort;
    post.status = input.status;
    post.remark = input.remark;
    post.updateBy = input.operatorName;
    post.updateTime = new Date();
    await this.em.flush();
    return true;
  }

  deleteByIds(postIds: number[]): Promise<number> {
    if (postIds.length === 0) {
      return Promise.resolve(0);
    }
    return this.nativeDelete({ postId: { $in: postIds } });
  }
}
