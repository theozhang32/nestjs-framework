import {
  nextFireTime,
  toStandardCron,
} from '../../../../src/modules/system/job/quartz-cron.js';

describe('quartz cron', () => {
  it('把若依种子表达式译成带秒的标准 cron', () => {
    expect(toStandardCron('0/10 * * * * ?')).toBe('*/10 * * * * *');
    expect(toStandardCron('0/15 * * * * ?')).toBe('*/15 * * * * *');
    expect(toStandardCron('0 0/5 14 * * ?')).toBe('0 */5 14 * * *');
    expect(toStandardCron('0 15 10 ? * MON-FRI')).toBe('0 15 10 * * MON-FRI');
    expect(toStandardCron('0 15 10 ? * 2-6')).toBe('0 15 10 * * 1-5');
    expect(toStandardCron('0 5/10 * * * ?')).toBe('0 5-59/10 * * * *');
    expect(toStandardCron('0 0 12 * * ? *')).toBe('0 0 12 * * *');
  });

  it('拒绝 Quartz 特殊符、双约束日周和具体年份', () => {
    expect(toStandardCron('0 0 12 L * ?')).toBeNull();
    expect(toStandardCron('0 0 12 15W * ?')).toBeNull();
    expect(toStandardCron('0 0 12 ? * 6#3')).toBeNull();
    expect(toStandardCron('0 0 12 1 * MON')).toBeNull();
    expect(toStandardCron('0 0 12 * * ? 2020')).toBeNull();
    expect(toStandardCron('not a cron')).toBeNull();
  });

  it('种子表达式能算出下一次触发', () => {
    const from = new Date(2026, 0, 1, 0, 0, 3);
    const next = nextFireTime('0/10 * * * * ?', from);
    expect(next).not.toBeNull();
    expect(next!.getTime()).toBeGreaterThan(from.getTime());
    expect(next!.getSeconds() % 10).toBe(0);
  });
});
