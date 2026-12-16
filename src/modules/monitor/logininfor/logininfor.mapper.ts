import { formatDateTime } from '../../../common/datetime.js';
import { Logininfor } from './logininfor.entity.js';

export type LogininforView = {
  infoId: number;
  userName: string;
  ipaddr: string;
  loginLocation: string;
  browser: string;
  os: string;
  status: string;
  msg: string;
  loginTime: string | null;
};

export function toLogininforView(row: Logininfor): LogininforView {
  return {
    infoId: row.infoId,
    userName: row.userName,
    ipaddr: row.ipaddr,
    loginLocation: row.loginLocation,
    browser: row.browser,
    os: row.os,
    status: row.status,
    msg: row.msg,
    loginTime: formatDateTime(row.loginTime),
  };
}
