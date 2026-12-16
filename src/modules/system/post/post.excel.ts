import type { ExcelColumn } from '../../../common/excel/excel.types.js';
import type { PostView } from './post.mapper.js';

export const postExportColumns: ExcelColumn<PostView>[] = [
  { header: '岗位序号', key: 'postId', width: 12 },
  { header: '岗位编码', key: 'postCode', width: 16 },
  { header: '岗位名称', key: 'postName', width: 16 },
  { header: '岗位排序', key: 'postSort', width: 10 },
  {
    header: '状态',
    key: 'status',
    width: 10,
    converter: '0=正常,1=停用',
  },
];
