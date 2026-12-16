/**
 * 业务异常错误码区间（只声明号段，不参与运行）。
 *
 * 一共 10 位，分成四段：
 * - 第 1 段 1 位：类型，`1` = 业务异常
 * - 第 2 段 3 位：系统，如 `002` = system
 * - 第 3 段 3 位：模块
 * - 第 4 段 3 位：模块内自增
 *
 * - infra  [1_001_000_000, 1_002_000_000)
 * - system [1_002_000_000, 1_003_000_000)
 */
export const ServiceErrorCodeRange = {
  // auth        1_002_000_xxx
  // route       1_002_001_xxx
  // role        1_002_002_xxx
  // user        1_002_003_xxx
  // dept        1_002_004_xxx
  // post        1_002_005_xxx
  // dict-type   1_002_006_xxx
  // dict-data   1_002_007_xxx
  // notice      1_002_008_xxx
  // config      1_002_009_xxx
  // permission  1_002_010_xxx
  // job         1_002_030_xxx
  // job-log     1_002_031_xxx
  // file        1_001_000_xxx
} as const;
