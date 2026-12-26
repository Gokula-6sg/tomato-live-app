#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/1dd8a47ffae8414bd7eab85dc209ffbb901c2a92b75784679412d00fb2333d89/contract';
import startContract from '../../snapshots/1dd8a47ffae8414bd7eab85dc209ffbb901c2a92b75784679412d00fb2333d89/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/752b593af25b4676ecaf2067fd5e88e095a57c984f652dc6ee0576fec20d0b7c/contract';
import endContract from '../../snapshots/752b593af25b4676ecaf2067fd5e88e095a57c984f652dc6ee0576fec20d0b7c/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'MenuItem',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isAvailable', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('price', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('restaurantId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'OrderItem',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('itemName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('lineTotal', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('menuItemId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('orderId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('quantity', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('unitPrice', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumnWithTemporaryDefault({
        schema: 'public',
        table: 'IdempotencyKey',
        column: 'requestHash',
        type: 'text',
        temporaryDefault: sql`''`,
      }),
      this.createIndex({
        schema: 'public',
        table: 'IdempotencyKey',
        index: 'IdempotencyKey_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuItem',
        index: 'MenuItem_restaurantId_idx_cf3ee7d0',
        columns: ['restaurantId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuItem',
        index: 'MenuItem_restaurantId_isAvailable_idx_e0d983ec',
        columns: ['restaurantId', 'isAvailable'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'OrderItem',
        index: 'OrderItem_menuItemId_idx_715cce4c',
        columns: ['menuItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'OrderItem',
        index: 'OrderItem_orderId_idx_d284871b',
        columns: ['orderId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'IdempotencyKey',
        foreignKey: {
          name: 'IdempotencyKey_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MenuItem',
        foreignKey: {
          name: 'MenuItem_restaurantId_fkey',
          columns: ['restaurantId'],
          references: { schema: 'public', table: 'Restaurant', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'OrderItem',
        foreignKey: {
          name: 'OrderItem_menuItemId_fkey',
          columns: ['menuItemId'],
          references: { schema: 'public', table: 'MenuItem', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'OrderItem',
        foreignKey: {
          name: 'OrderItem_orderId_fkey',
          columns: ['orderId'],
          references: { schema: 'public', table: 'Order', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
