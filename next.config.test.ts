import { expect, test } from "vitest";
import config from "./next.config";

test("old month links on / go to the Why screen", async () => {
  expect(await config.redirects?.()).toEqual([
    { source: "/", has: [{ type: "query", key: "month" }], destination: "/why", permanent: false },
  ]);
});
