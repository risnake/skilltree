import { runMigrations } from './migrate.js';

function seed(): void {
  runMigrations();
  console.log('Seed complete (no seed data).');
}

seed();
