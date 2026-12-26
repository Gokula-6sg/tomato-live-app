#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/82124221a69af36940d52fcb8bb45d316d9a834a5a9f89565204797b7042e39a/contract';
import startContract from '../../snapshots/82124221a69af36940d52fcb8bb45d316d9a834a5a9f89565204797b7042e39a/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/8ec67481d207d5101310eed0fcca3af6167fde04ce8d38f2fcfd8a91ecc3630f/contract';
import endContract from '../../snapshots/8ec67481d207d5101310eed0fcca3af6167fde04ce8d38f2fcfd8a91ecc3630f/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Payment',
        column: col('providerEventId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'Payment',
        constraint: 'Payment_providerEventId_key',
        columns: ['providerEventId'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
