import { connect, db, dropAll, migrate } from './index.js';
import { seed } from './seed.js';

await connect();
console.log(`Resetting ${db.name} database...`);
await dropAll();
await migrate();
await seed();
console.log('Done. Demo logins: admin@wubbo.dev / wubbo-admin, demo@wubbo.dev / wubbo-demo');
await db.close();
