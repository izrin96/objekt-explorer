import { describe, expect, test } from "bun:test";

import {
  type SwapInput,
  batchRewriteSql,
  eligibleEntriesSql,
  planTableSwap,
  retargetIndex,
} from "./address-rewrite";

const SPIN = "0xd3d5f29881ad87bb10c1100e2c709c9596de345f";
const NULL = "0x0000000000000000000000000000000000000000";

const INPUT: SwapInput = {
  table: "transfer",
  columns: ["id", "from", "to", "timestamp", "token_id", "hash", "objekt_id", "collection_id"],
  indexes: [
    {
      name: "idx_transfer_from_ts_id",
      def: `CREATE INDEX idx_transfer_from_ts_id ON public.transfer USING btree ("from", "timestamp" DESC, id DESC)`,
    },
    {
      name: "idx_transfer_spin_ts",
      def: `CREATE INDEX idx_transfer_spin_ts ON public.transfer USING btree ("timestamp" DESC, id DESC) WHERE ("to" = '${SPIN}'::text)`,
    },
  ],
  constraints: [
    { name: "PK_fd9ddbdd49a17afcbe014401295", type: "p", def: "PRIMARY KEY (id)" },
    {
      name: "FK_98d4c0e33193fdd3edfc826c37f",
      type: "f",
      def: "FOREIGN KEY (objekt_id) REFERENCES objekt(id) ON UPDATE CASCADE ON DELETE CASCADE",
    },
    { name: "transfer_id_not_null", type: "n", def: "NOT NULL id" },
    { name: "transfer_from_not_null", type: "n", def: 'NOT NULL "from"' },
  ],
  copyNotNull: [
    { name: "transfer_id_not_null", type: "n", def: "NOT NULL id" },
    { name: "transfer_new_from_not_null", type: "n", def: 'NOT NULL "from"' },
  ],
  grants: [{ grantee: "readonly", privilege: "SELECT" }],
  reloptions: ["autovacuum_vacuum_scale_factor=0.01"],
};

describe("eligibleEntriesSql", () => {
  test("never lets the spin or null address through and can include applied entries", () => {
    const unapplied = eligibleEntriesSql([SPIN, NULL], true);
    expect(unapplied).toContain(`NOT IN ('${SPIN}', '${NULL}')`);
    expect(unapplied).toContain("m.applied_at IS NULL");
    expect(unapplied).toContain("k.abstract_address = m.base_address");
    expect(eligibleEntriesSql([SPIN, NULL], false)).not.toContain("applied_at");
  });

  test("refuses anything but a lowercase address as a literal", () => {
    expect(() =>
      eligibleEntriesSql(["0xD3D5F29881AD87BB10C1100E2C709C9596DE345F"], true),
    ).toThrow();
    expect(() => eligibleEntriesSql(["x'; DROP TABLE objekt; --"], true)).toThrow();
  });
});

describe("retargetIndex", () => {
  test("keeps the definition and moves it to the copy under a new name", () => {
    expect(retargetIndex(INPUT.indexes[1]!.def, "transfer", "transfer_new", "x_new")).toBe(
      `CREATE INDEX "x_new" ON "transfer_new" USING btree ("timestamp" DESC, id DESC) WHERE ("to" = '${SPIN}'::text)`,
    );
  });

  test("reads quoted names and unique indexes", () => {
    expect(
      retargetIndex(
        `CREATE UNIQUE INDEX "IDX_Ab" ON public.transfer USING btree (hash)`,
        "transfer",
        "transfer_new",
        "IDX_Ab_new",
      ),
    ).toBe(`CREATE UNIQUE INDEX "IDX_Ab_new" ON "transfer_new" USING btree (hash)`);
  });

  test("refuses an index of another table", () => {
    expect(() =>
      retargetIndex(
        "CREATE INDEX x ON public.objekt USING btree (id)",
        "transfer",
        "transfer_new",
        "x",
      ),
    ).toThrow("unexpected index definition");
  });
});

describe("planTableSwap", () => {
  const plan = planTableSwap(INPUT, ["from", "to"]);

  test("copies every column, mapping only the two address columns", () => {
    expect(plan.copy).toContain(
      `SELECT t."id", COALESCE(mf.base_address, t."from"), COALESCE(mt.base_address, t."to"), t."timestamp"`,
    );
    expect(plan.copy).toContain(`LEFT JOIN map_run mf ON mf.abstract_address = t."from"`);
    expect(plan.copy).toContain(`LEFT JOIN map_run mt ON mt.abstract_address = t."to"`);
  });

  test("builds indexes and constraints on the copy under temporary names", () => {
    expect(plan.build).toEqual([
      `CREATE INDEX "idx_transfer_from_ts_id_new" ON "transfer_new" USING btree ("from", "timestamp" DESC, id DESC)`,
      `CREATE INDEX "idx_transfer_spin_ts_new" ON "transfer_new" USING btree ("timestamp" DESC, id DESC) WHERE ("to" = '${SPIN}'::text)`,
      `ALTER TABLE "transfer_new" ADD CONSTRAINT "PK_fd9ddbdd49a17afcbe014401295_new" PRIMARY KEY (id)`,
      `ALTER TABLE "transfer_new" ADD CONSTRAINT "FK_98d4c0e33193fdd3edfc826c37f_new" FOREIGN KEY (objekt_id) REFERENCES objekt(id) ON UPDATE CASCADE ON DELETE CASCADE`,
      `GRANT SELECT ON "transfer_new" TO "readonly"`,
      `ALTER TABLE "transfer_new" SET (autovacuum_vacuum_scale_factor=0.01)`,
    ]);
  });

  test("ends with the copy holding exactly the original names", () => {
    expect(plan.swap).toEqual([
      `ALTER INDEX "idx_transfer_from_ts_id" RENAME TO "idx_transfer_from_ts_id_old"`,
      `ALTER INDEX "idx_transfer_spin_ts" RENAME TO "idx_transfer_spin_ts_old"`,
      `ALTER TABLE "transfer" RENAME CONSTRAINT "PK_fd9ddbdd49a17afcbe014401295" TO "PK_fd9ddbdd49a17afcbe014401295_old"`,
      `ALTER TABLE "transfer" RENAME CONSTRAINT "FK_98d4c0e33193fdd3edfc826c37f" TO "FK_98d4c0e33193fdd3edfc826c37f_old"`,
      `ALTER TABLE "transfer" RENAME TO "transfer_old"`,
      `ALTER TABLE "transfer_new" RENAME TO "transfer"`,
      `ALTER INDEX "idx_transfer_from_ts_id_new" RENAME TO "idx_transfer_from_ts_id"`,
      `ALTER INDEX "idx_transfer_spin_ts_new" RENAME TO "idx_transfer_spin_ts"`,
      `ALTER TABLE "transfer" RENAME CONSTRAINT "PK_fd9ddbdd49a17afcbe014401295_new" TO "PK_fd9ddbdd49a17afcbe014401295"`,
      `ALTER TABLE "transfer" RENAME CONSTRAINT "FK_98d4c0e33193fdd3edfc826c37f_new" TO "FK_98d4c0e33193fdd3edfc826c37f"`,
      `ALTER TABLE "transfer" RENAME CONSTRAINT "transfer_new_from_not_null" TO "transfer_from_not_null"`,
    ]);
  });

  test("refuses a constraint type it cannot carry over", () => {
    expect(() =>
      planTableSwap({ ...INPUT, constraints: [{ name: "t", type: "t", def: "TRIGGER" }] }, [
        "from",
        "to",
      ]),
    ).toThrow("unsupported constraint types");
  });

  test("refuses a copy that lost a not-null constraint", () => {
    expect(() => planTableSwap({ ...INPUT, copyNotNull: [] }, ["from", "to"])).toThrow(
      "the copy lacks",
    );
  });

  test("refuses a name that would pass the identifier limit", () => {
    const long = "i".repeat(61);
    expect(() =>
      planTableSwap(
        {
          ...INPUT,
          indexes: [
            { name: long, def: `CREATE INDEX ${long} ON public.transfer USING btree (id)` },
          ],
        },
        ["from", "to"],
      ),
    ).toThrow("name too long");
  });
});

describe("batchRewriteSql", () => {
  test("rewrites only rows holding a mapped address in the batch", () => {
    const text = batchRewriteSql("objekt", "id", "varchar", ["owner"]);
    expect(text).toContain(`WHERE $1::text IS NULL OR "id" > $1::varchar ORDER BY "id" LIMIT $2`);
    expect(text).toContain(
      `"owner" = COALESCE((SELECT m.base_address FROM map_run m WHERE m.abstract_address = t."owner"), t."owner")`,
    );
    expect(text).toContain(
      `AND (EXISTS (SELECT 1 FROM map_run m WHERE m.abstract_address = t."owner"))`,
    );
  });

  test("checks either column when two are rewritten", () => {
    expect(batchRewriteSql("transfer", "id", "uuid", ["from", "to"])).toContain(
      `EXISTS (SELECT 1 FROM map_run m WHERE m.abstract_address = t."from") OR EXISTS (SELECT 1 FROM map_run m WHERE m.abstract_address = t."to")`,
    );
  });
});
