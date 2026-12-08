import { Entity, Column, PrimaryColumn } from "typeorm";

// Drizzle-owned (packages/db/indexer-migrations/20261208000000_add_address_map). `id` maps onto
// `abstract_address`; the table's own `id` is a generated copy of it, there because the store's
// hot-block rollback deletes with raw `WHERE id = $1`. Insert only: an upsert's rollback would
// try to write that generated column.
@Entity()
export class AddressMap {
  constructor(props?: Partial<AddressMap>) {
    Object.assign(this, props);
  }

  @PrimaryColumn("text", { name: "abstract_address" })
  id!: string;

  @Column("text", { nullable: false })
  baseAddress!: string;

  @Column("text", { nullable: false })
  source!: "objekt" | "nickname" | "remint" | "refresh";

  @Column("timestamp with time zone", { nullable: false })
  createdAt!: Date;

  @Column("timestamp with time zone", { nullable: true })
  appliedAt!: Date | null;
}
