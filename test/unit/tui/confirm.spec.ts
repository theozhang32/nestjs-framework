import { describe, expect, it } from 'vitest';
import { isConfirmLine } from '../../../tui/confirm.js';

describe('isConfirmLine', () => {
  it.each(['确认', '确认发送', '确认全部', '发送', '发送全部', '发送暂存', 'CONFIRM', 'Yes', ' 确认发送 '])(
    '接受 %s',
    (line) => {
      expect(isConfirmLine(line)).toBe(true);
    },
  );

  it.each(['确认一下有没有', '查询权限', '清空', '退出', '', '确认吗'])(
    '拒绝 %s',
    (line) => {
      expect(isConfirmLine(line)).toBe(false);
    },
  );
});
