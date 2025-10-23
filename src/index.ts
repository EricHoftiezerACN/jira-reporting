import { log } from '@/log';
import 'dotenv/config';

export function main() {
  log.info('Hello TS');
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  main();
}
