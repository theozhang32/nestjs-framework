/** 与若依 CacheConstants 对齐，便于后续切 Redis 时键一致 */
export const SYS_CONFIG_KEY = 'sys_config:';
export const SYS_DICT_KEY = 'sys_dict:';
export const PWD_ERR_CNT_KEY = 'pwd_err_cnt:';
export const CAPTCHA_CODE_KEY = 'captcha_codes:';

/** 内存 store 无 KEYS 扫描，用索引键维护前缀下的成员 */
export const SYS_CONFIG_INDEX = `${SYS_CONFIG_KEY}__keys__`;
export const SYS_DICT_INDEX = `${SYS_DICT_KEY}__keys__`;
