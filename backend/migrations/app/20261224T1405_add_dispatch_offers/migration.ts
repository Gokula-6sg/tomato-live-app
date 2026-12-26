#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/82124221a69af36940d52fcb8bb45d316d9a834a5a9f89565204797b7042e39a/contract';
import endContract from '../../snapshots/82124221a69af36940d52fcb8bb45d316d9a834a5a9f89565204797b7042e39a/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/ea7cfb43f4a0c11ceff8cc6a11b398f7432eb7d0f13d2a41b9997adf0d73cb56/contract';
import startContract from '../../snapshots/ea7cfb43f4a0c11ceff8cc6a11b398f7432eb7d0f13d2a41b9997adf0d73cb56/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Restaurant',
        column: col('latitude', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Restaurant',
        column: col('longitude', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
