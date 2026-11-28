// The worker drains an outbox row only once its block is final, so a reorg cannot undo a transfer
// after its pins, locks and list entries were removed. Rows from before this column stay NULL and
// count as final.
module.exports = class Data1795900000000 {
  name = "Data1795900000000";

  async up(db) {
    await db.query(`ALTER TABLE "list_event_outbox" ADD COLUMN "block_number" integer`);
  }

  async down(db) {
    await db.query(`ALTER TABLE "list_event_outbox" DROP COLUMN IF EXISTS "block_number"`);
  }
};
