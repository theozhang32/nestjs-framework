import { formatDisplayName } from '../../../src/common/string-format.js';

describe('formatDisplayName', () => {
  it('把 kebab-case 转成首字母大写的展示名', () => {
    expect(formatDisplayName('nestjs-framework')).toBe('Nestjs Framework');
  });

  it('兼容下划线和多余分隔符', () => {
    expect(formatDisplayName('nestjs_framework')).toBe('Nestjs Framework');
    expect(formatDisplayName('  nestjs--framework  ')).toBe('Nestjs Framework');
  });
});
