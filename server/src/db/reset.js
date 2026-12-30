import '../env.js';
import { connect, db, dropAll, migrate } from './index.js';
import { seed } from './seed.js';

await connect({ fresh: true });
console.log(`Resetting ${db.name} database...`);
await dropAll();
await migrate();
await seed();
console.log('Done. Demo logins: admin@wubbo.dev / wubbo-admin, demo@wubbo.dev / wubbo-demo');
await db.close();
