import { env } from './env/index.js';

const config = {
  env: env,
};

export default config;
export { env };
export type ConfigType = typeof config;
export type { EnvironmentVariablesType } from './env/index.js';
