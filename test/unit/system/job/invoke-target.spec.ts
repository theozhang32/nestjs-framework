import {
  inspectInvokeTarget,
  parseInvokeTarget,
} from '../../../../src/modules/system/job/invoke-target.js';

const beans = new Set(['ryTask']);

describe('invoke target', () => {
  it('解析无参、字符串和若依多参写法', () => {
    expect(parseInvokeTarget('ryTask.ryNoParams')).toEqual({
      bean: 'ryTask',
      method: 'ryNoParams',
      args: [],
    });
    expect(parseInvokeTarget("ryTask.ryParams('ry')")).toEqual({
      bean: 'ryTask',
      method: 'ryParams',
      args: ['ry'],
    });
    expect(
      parseInvokeTarget(
        "ryTask.ryMultipleParams('ry', true, 2000L, 316.50D, 100)",
      ),
    ).toEqual({
      bean: 'ryTask',
      method: 'ryMultipleParams',
      args: ['ry', true, 2000, 316.5, 100],
    });
    expect(parseInvokeTarget("ryTask.ryParams('a,b')")).toEqual({
      bean: 'ryTask',
      method: 'ryParams',
      args: ['a,b'],
    });
  });

  it('按若依顺序拒绝远程调用、违规类名和未注册 bean', () => {
    expect(inspectInvokeTarget('rmi://localhost/task', beans)).toBe('rmi');
    expect(inspectInvokeTarget('ldap://localhost', beans)).toBe('ldap');
    expect(inspectInvokeTarget('https://example.com', beans)).toBe('http');
    expect(
      inspectInvokeTarget('org.springframework.util.StringUtils.foo', beans),
    ).toBe('forbidden');
    expect(
      inspectInvokeTarget('com.ruoyi.quartz.task.RyTask.ryNoParams', beans),
    ).toBe('whitelist');
    expect(inspectInvokeTarget('other.ryNoParams', beans)).toBe('whitelist');
    expect(inspectInvokeTarget('ryTask.ryNoParams', beans)).toBeNull();
  });
});
