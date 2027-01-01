import { expect, test } from "vitest";
import entries from "../content/seed/entries.json";
import radar from "../content/seed/radar-entries.json";
import { entrySeoTitle, type SeoEntry } from "@/lib/seo-entry";

test("o título de busca nunca repete GTA 6", () => {
  const todas = [...entries, ...radar] as unknown as (SeoEntry & { category_id: string })[];
  const ruins = todas.map((e) => entrySeoTitle({ ...e, category_slug: e.category_id.replace("gta6-", "") })).filter((t) => (t.match(/GTA\s*6/gi) ?? []).length > 1);
  expect(ruins).toEqual([]);
});
