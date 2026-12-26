#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/752b593af25b4676ecaf2067fd5e88e095a57c984f652dc6ee0576fec20d0b7c/contract';
import startContract from '../../snapshots/752b593af25b4676ecaf2067fd5e88e095a57c984f652dc6ee0576fec20d0b7c/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/ea7cfb43f4a0c11ceff8cc6a11b398f7432eb7d0f13d2a41b9997adf0d73cb56/contract';
import endContract from '../../snapshots/ea7cfb43f4a0c11ceff8cc6a11b398f7432eb7d0f13d2a41b9997adf0d73cb56/contract.json' with { type: 'json' };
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
        table: 'DispatchOffer',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('expiresAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('orderId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('respondedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('riderId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DispatchOffer',
        index: 'DispatchOffer_orderId_idx_d284871b',
        columns: ['orderId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DispatchOffer',
        index: 'DispatchOffer_orderId_status_expiresAt_idx_f1a0d802',
        columns: ['orderId', 'status', 'expiresAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DispatchOffer',
        index: 'DispatchOffer_riderId_idx_966752c5',
        columns: ['riderId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DispatchOffer',
        index: 'DispatchOffer_riderId_status_expiresAt_idx_44724456',
        columns: ['riderId', 'status', 'expiresAt'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DispatchOffer',
        foreignKey: {
          name: 'DispatchOffer_orderId_fkey',
          columns: ['orderId'],
          references: { schema: 'public', table: 'Order', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DispatchOffer',
        foreignKey: {
          name: 'DispatchOffer_riderId_fkey',
          columns: ['riderId'],
          references: { schema: 'public', table: 'Rider', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
