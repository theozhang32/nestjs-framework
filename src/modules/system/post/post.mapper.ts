import { formatDateTime } from '../../../common/datetime.js';
import { Post } from './post.entity.js';

export type PostView = {
  postId: number;
  postCode: string;
  postName: string;
  postSort: number;
  status: string;
  createBy: string;
  createTime: string | null;
  updateBy: string;
  updateTime: string | null;
  remark: string | null;
};

export function toPostView(post: Post): PostView {
  return {
    postId: post.postId,
    postCode: post.postCode,
    postName: post.postName,
    postSort: post.postSort,
    status: post.status,
    createBy: post.createBy,
    createTime: formatDateTime(post.createTime),
    updateBy: post.updateBy,
    updateTime: formatDateTime(post.updateTime),
    remark: post.remark ?? null,
  };
}
