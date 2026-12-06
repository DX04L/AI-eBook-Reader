import { defineCloudflareConfig } from '@opennextjs/cloudflare';

// No upstream R2/KV bindings, cron, or hosted voice services.
const config = defineCloudflareConfig();
config.dangerous = { ...config.dangerous, disableIncrementalCache: true };
export default config;
