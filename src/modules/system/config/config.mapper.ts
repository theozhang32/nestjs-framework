import { formatDateTime } from '../../../common/datetime.js';
import { Config } from './config.entity.js';

export type ConfigView = {
  configId: number;
  configName: string;
  configKey: string;
  configValue: string;
  configType: string;
  createBy: string;
  createTime: string | null;
  updateBy: string;
  updateTime: string | null;
  remark: string | null;
};

export function toConfigView(config: Config): ConfigView {
  return {
    configId: config.configId,
    configName: config.configName,
    configKey: config.configKey,
    configValue: config.configValue,
    configType: config.configType,
    createBy: config.createBy,
    createTime: formatDateTime(config.createTime),
    updateBy: config.updateBy,
    updateTime: formatDateTime(config.updateTime),
    remark: config.remark ?? null,
  };
}
