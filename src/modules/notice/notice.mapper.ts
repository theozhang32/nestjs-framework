import { formatDateTime } from '../../common/datetime.js';
import { Notice } from './notice.entity.js';

export type NoticeView = {
  noticeId: number;
  noticeTitle: string;
  noticeType: string;
  noticeContent: string | null;
  status: string;
  createBy: string;
  createTime: string | null;
  updateBy: string;
  updateTime: string | null;
  remark: string | null;
};

export type NoticeTopView = {
  noticeId: number;
  noticeTitle: string;
  noticeType: string;
  status: string;
  createBy: string;
  createTime: string | null;
  isRead: boolean;
};

export type NoticeReadUserView = {
  userId: number;
  userName: string;
  nickName: string;
  deptName: string | null;
  phonenumber: string;
  readTime: string | null;
};

export function toNoticeView(notice: Notice): NoticeView {
  return {
    noticeId: notice.noticeId,
    noticeTitle: notice.noticeTitle,
    noticeType: notice.noticeType,
    noticeContent: notice.noticeContent ?? null,
    status: notice.status,
    createBy: notice.createBy,
    createTime: formatDateTime(notice.createTime),
    updateBy: notice.updateBy,
    updateTime: formatDateTime(notice.updateTime),
    remark: notice.remark ?? null,
  };
}

export function toNoticeTopView(
  notice: Notice,
  isRead: boolean,
): NoticeTopView {
  return {
    noticeId: notice.noticeId,
    noticeTitle: notice.noticeTitle,
    noticeType: notice.noticeType,
    status: notice.status,
    createBy: notice.createBy,
    createTime: formatDateTime(notice.createTime),
    isRead,
  };
}
