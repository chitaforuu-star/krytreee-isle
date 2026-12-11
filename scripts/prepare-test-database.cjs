/* eslint-disable @typescript-eslint/no-require-imports -- Prepare SQL offline; never connects to a database. */
const fs=require('node:fs');
const files=['supabase/schema.sql','supabase/migrations/20261209_01_payment_expand.sql','supabase/migrations/20261209_02_payment_rpcs.sql'];
fs.writeFileSync('docs/test-database-migration.sql','-- TEST PROJECT ONLY. Empty test database, manually verify project identity first.\n-- Offline bundle; this script made no database connection. Run once, not together with source files.\n'+files.map(f=>'\n-- SOURCE '+f+'\n'+fs.readFileSync(f,'utf8')).join('\n'));
console.log('Prepared test SQL bundle offline. No database migration executed.');
