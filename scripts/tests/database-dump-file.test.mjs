// @vitest-environment node
// implements FR-1, FR-2, FR-4 of database-backup-commands
import { describe, expect, it } from "vitest";

import { countNumbers, countRows, listPictures, parseDump } from "../database/dump-file.mjs";
import { FILES, ILLUSTRATION, LEFTOVER, PHOTO, copyBlock, dataDump } from "./database-fixtures.mjs";

function tablesOf(text) {
  const dump = parseDump(text);
  expect(dump.ok).toBe(true);
  return dump.tables;
}

describe("parseDump", () => {
  it("counts the rows of every table, an empty one included", () => {
    const tables = tablesOf(dataDump());

    expect(countRows(tables)).toEqual({
      "auth.users": 1,
      "public.author_profiles": 2,
      "public.poems": 2,
      "public.violation_cases": 0,
      "storage.objects": FILES.length,
    });
  });

  it("ends a table at a line with only the end mark, not at a value that looks like one", () => {
    const tables = tablesOf(dataDump());
    const poems = tables.get("public.poems");

    // The second poem's text is `\.`, which a dump writes with a doubled backslash.
    expect(poems.rows[1]).toBe("poem-2\t\\\\.\t\\N");
  });

  it("keeps an escaped tab inside its value", () => {
    const tables = tablesOf(dataDump());

    // A tab taken for a separator would shift the illustration's path out of its column.
    expect(countNumbers(tables).pictures).toBe(2);
  });

  it("refuses a file that stops inside a table", () => {
    const text = dataDump();
    const cut = text.slice(0, text.indexOf("poem-2"));

    expect(parseDump(cut)).toEqual({ ok: false });
  });

  it.each([
    ["ends the table for psql only", "\\.\r"],
    ["ends an ordinary row", "poem-9\ttext\t\\N\r"],
  ])("refuses a file with a raw carriage return that %s", (_case, row) => {
    const damaged = copyBlock("public.poems", ["id", "text", "illustration_path"], [[row]]);

    expect(parseDump([dataDump(), damaged].join("\n"))).toEqual({ ok: false });
  });

  it("reads names without quotes too", () => {
    const tables = tablesOf("COPY public.poems (id, text) FROM stdin;\n1\tone\n\\.\n");

    expect(countRows(tables)).toEqual({ "public.poems": 1 });
  });
});

describe("countNumbers", () => {
  it("counts what the site shows: no draft profile and no leftover file", () => {
    const tables = tablesOf(dataDump());

    expect(countNumbers(tables)).toEqual({ poems: 2, authors: 1, pictures: 2 });
  });

  it("counts nothing in a project with empty tables", () => {
    const tables = tablesOf("");

    expect(countNumbers(tables)).toEqual({ poems: 0, authors: 0, pictures: 0 });
  });
});

describe("listPictures", () => {
  it("lists every file of the two buckets with its recorded size, type and cache time", () => {
    const tables = tablesOf(dataDump());
    const pictures = listPictures(tables);

    expect(pictures.map((picture) => picture.path)).toEqual([PHOTO.path, ILLUSTRATION.path, LEFTOVER.path]);
    expect(pictures[0]).toEqual({
      bucket: PHOTO.bucket,
      path: PHOTO.path,
      size: PHOTO.content.length,
      type: PHOTO.type,
      cacheControl: PHOTO.cacheControl,
    });
  });

  it("leaves out the files of any other bucket", () => {
    const other = { bucket: "avatars", path: "one.png", content: "x" };
    const tables = tablesOf(dataDump({ files: [other, PHOTO] }));
    const pictures = listPictures(tables);

    expect(pictures.map((picture) => picture.path)).toEqual([PHOTO.path]);
  });

  it("lists a file with no metadata as one of unknown size", () => {
    const text = 'COPY "storage"."objects" ("bucket_id", "name", "metadata") FROM stdin;\nauthor-photos\ta/b.png\t\\N\n\\.\n';
    const [picture] = listPictures(tablesOf(text));

    expect(picture.path).toBe("a/b.png");
    expect(picture.size).toBeUndefined();
  });
});
