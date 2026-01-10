#!/usr/bin/env node

/**
 * Script to switch Prisma schema to Postgres for production
 * Usage: node scripts/use-postgres-schema.js
 */

const fs = require('fs');
const path = require('path');

const schemaPath = path.join(__dirname, '../prisma/schema.prisma');
const postgresSchemaPath = path.join(__dirname, '../prisma/schema.postgresql.prisma');

if (!fs.existsSync(postgresSchemaPath)) {
  console.error('Error: schema.postgresql.prisma not found');
  process.exit(1);
}

// Backup current schema
const backupPath = path.join(__dirname, '../prisma/schema.prisma.backup');
if (fs.existsSync(schemaPath)) {
  fs.copyFileSync(schemaPath, backupPath);
  console.log('Backed up schema.prisma to schema.prisma.backup');
}

// Copy Postgres schema
fs.copyFileSync(postgresSchemaPath, schemaPath);
console.log('Switched to Postgres schema for production');
console.log('Run: npm run db:generate');

