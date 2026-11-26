import { config, validateConfig } from './config.ts';
import { openDb, migrate } from './db.ts';
import { createApp } from './http.ts';
import { registerRoutes } from './routes.ts';
import { startJobs } from './jobs.ts';

validateConfig();
import { unapprovedRules } from './config.ts';
if (unapprovedRules().length) console.warn(JSON.stringify({ level: 'warn', msg: 'unapproved_business_rules_in_use', rules: unapprovedRules() }));
openDb(config.dbPath);
const ran = migrate();
if (ran.length) console.log(JSON.stringify({ level: 'info', msg: 'migrations_applied', ran }));
registerRoutes();
startJobs();

const server = createApp();
server.listen(config.port, () => console.log(JSON.stringify({ level: 'info', msg: 'listening', port: config.port, env: config.env, sms: config.sms.driver, mpesa: config.mpesa.driver })));
for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, () => server.close(() => process.exit(0)));
