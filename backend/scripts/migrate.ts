import { config } from '../src/config.ts';
import { openDb, migrate } from '../src/db.ts';
openDb(config.dbPath);
console.log('applied:', migrate());
