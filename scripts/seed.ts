import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import { createAdminClient } from '../lib/supabase/admin';
import { seedDatabase } from './seed-logic';

async function main() {
  try {
    const supabase = createAdminClient();
    await seedDatabase(supabase);
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

main();
