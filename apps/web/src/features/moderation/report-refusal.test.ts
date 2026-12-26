import { test } from "bun:test";

import { ORPCError } from "@orpc/client";

import { check } from "@/test/check";

import { reportRefusal } from "./report-refusal";

test("a trade that can't be reported names both windows", () => {
  const error = new ORPCError("CONFLICT", { data: { reason: "not_reportable" } });
  check(reportRefusal(error)).toBe(
    "You can report a problem with a trade that failed, that has been in progress for 3 days, or that had money in it and was cancelled in the last 14 days.",
  );
});
