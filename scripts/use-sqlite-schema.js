#!/usr/bin/env node

/**
 * Script to switch Prisma schema to SQLite for local development
 * Usage: node scripts/use-sqlite-schema.js
 */

const fs = require('fs');
const path = require('path');

const schemaPath = path.join(__dirname, '../prisma/schema.prisma');
const sqliteSchemaPath = path.join(__dirname, '../prisma/schema.sqlite.prisma');

if (!fs.existsSync(sqliteSchemaPath)) {
  console.error('Error: schema.sqlite.prisma not found');
  process.exit(1);
}

// Backup current schema
const backupPath = path.join(__dirname, '../prisma/schema.prisma.backup');
if (fs.existsSync(schemaPath)) {
  fs.copyFileSync(schemaPath, backupPath);
  console.log('Backed up schema.prisma to schema.prisma.backup');
}

// Copy SQLite schema
fs.copyFileSync(sqliteSchemaPath, schemaPath);
console.log('Switched to SQLite schema for local development');
console.log('Run: npm run db:generate');

