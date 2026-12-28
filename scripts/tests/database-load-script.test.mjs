// @vitest-environment node
// implements FR-4, NFR-4 of database-backup-commands
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { parseDump } from "../database/dump-file.mjs";
import { buildLoadScript } from "../database/load-script.mjs";
import { EMAIL, copyBlock, dataDump } from "./database-fixtures.mjs";

const LOCAL = { kind: "local" };
const HOSTED = { kind: "hosted", ref: "abcdefghijklmnopqrst" };
const TARGETS = [
  ["local", LOCAL],
  ["hosted", HOSTED],
];
const GOOGLE_ID = "102030405060708090";
const PHONE = "380501112233";
const NEW_PHONE = "380504445566";
const NEW_EMAIL = "new-address@real-mail.test";
const FULL_NAME = "Reader Realname";
const PASSWORD_HASH = "password-hash";
const FUTURE_VALUE = "a value of a later Supabase version";
const READER = {
  id: "user-1",
  role: "authenticated",
  email: EMAIL,
  encrypted_password: PASSWORD_HASH,
  confirmation_token: "",
  email_change: NEW_EMAIL,
  raw_app_meta_data: '{"provider": "google"}',
  raw_user_meta_data: JSON.stringify({ email: EMAIL, full_name: FULL_NAME }),
  phone: PHONE,
  phone_change: NEW_PHONE,
  is_anonymous: "f",
  added_by_supabase_later: FUTURE_VALUE,
};
const IDENTITY = {
  provider_id: GOOGLE_ID,
  user_id: "user-1",
  identity_data: JSON.stringify({ sub: GOOGLE_ID, email: EMAIL, full_name: FULL_NAME }),
  provider: "google",
  added_by_supabase_later: FUTURE_VALUE,
};
const TOKEN_COLUMNS = [
  "confirmation_token",
  "recovery_token",
  "email_change_token_new",
  "email_change_token_current",
  "phone_change_token",
  "reauthentication_token",
];

function oneRow(table, row) {
  return copyBlock(table, Object.keys(row), [Object.values(row)]);
}

const SIGN_IN_BLOCKS = [
  oneRow("auth.users", READER),
  oneRow("auth.identities", IDENTITY),
  copyBlock("auth.sessions", ["id"], [["session-1"]]),
  copyBlock("auth.refresh_tokens", ["token"], [["refresh-1"]]),
  copyBlock("auth.one_time_tokens", ["token_hash"], [["one-time-1"]]),
  copyBlock("auth.flow_state", ["id"], [["flow-1"]]),
  copyBlock("auth.mfa_factors", ["id", "secret"], [["factor-1", "totp-secret"]]),
  copyBlock("auth.mfa_recovery_codes", ["id"], [["code-1"]]),
  copyBlock("public.banned_emails", ["email_hash"], [["hash-1"]]),
  copyBlock("supabase_functions.hooks", ["id"], [["hook-1"]]),
];

function build(target, text = [dataDump(), ...SIGN_IN_BLOCKS].join("\n")) {
  const { tables } = parseDump(text);
  return buildLoadScript(target, tables);
}

/** The tables whose rows the script loads, in its order. */
function loadedTables({ text }) {
  const matches = text.matchAll(/^copy "(\w+)"\."(\w+)" /gm);
  return [...matches].map(([, schema, name]) => `${schema}.${name}`);
}

/** The only loaded row of a table, as an object. */
function loadedRow({ text }, table) {
  const [schema, name] = table.split(".");
  const [, block] = text.split(`copy "${schema}"."${name}" (`);
  const [columnList, row] = block.split("\n");
  const columns = columnList.replace(") from stdin;", "").replaceAll('"', "").split(", ");
  const fields = row.split("\t");
  const entries = columns.map((column, index) => [column, fields[index]]);
  return Object.fromEntries(entries);
}

function emptiedTables({ text }) {
  const [, list] = /^truncate (.+);$/m.exec(text);
  return list.split(", ").map((name) => name.replaceAll('"', ""));
}

describe.each(TARGETS)("the load script for a %s target", (_name, target) => {
  it("does everything inside one transaction with triggers off, and says so after the commit", () => {
    const { text } = build(target);
    const lines = text.trimEnd().split("\n");

    expect(lines.filter((line) => line === "begin;")).toHaveLength(1);
    expect(lines.slice(0, 4)).toEqual([
      "\\echo step 0",
      "set client_encoding = 'UTF8';",
      "begin;",
      "set local session_replication_role = replica;",
    ]);
    expect(lines.slice(-2)).toEqual(["commit;", "\\echo committed"]);
    expect(lines.filter((line) => line === "commit;")).toHaveLength(1);
  });

  it("empties every table it may load in one statement, before the first row", () => {
    const script = build(target);
    const emptied = emptiedTables(script);

    expect(script.text.match(/^truncate /gm)).toHaveLength(1);
    expect(script.text).not.toContain("cascade");
    expect(emptied).toEqual(expect.arrayContaining(loadedTables(script)));
    expect(emptied).toEqual(expect.arrayContaining(["auth.sessions", "auth.refresh_tokens", "auth.one_time_tokens"]));
    expect(emptied).toContain("public.banned_emails");
    expect(script.text.indexOf("truncate ")).toBeLessThan(script.text.indexOf("copy "));
  });

  it("carries the rows of a table exactly as the dump wrote them", () => {
    const { text } = build(target);

    expect(text).toContain(
      ['copy "public"."poems" ("id", "text", "illustration_path") from stdin;', "poem-1\tfirst line\\nsecond\\tline\t"].join("\n"),
    );
    expect(text).toContain("poem-2\t\\\\.\t\\N\n\\.\n");
  });

  it("loads no session, sign-in in progress or token, and leaves other schemas alone", () => {
    const script = build(target);
    const loaded = loadedTables(script);

    expect(loaded.filter((name) => /session|refresh|one_time|flow_state/.test(name))).toEqual([]);
    for (const secret of ["session-1", "refresh-1", "one-time-1", "flow-1"]) expect(script.text).not.toContain(secret);
    const schemas = [...loaded, ...emptiedTables(script)].map((name) => name.split(".")[0]);
    expect(new Set(schemas)).toEqual(new Set(["auth", "public"]));
  });

  it("empties every token column of the accounts after they are loaded, never with null", () => {
    const { text } = build(target);
    const afterRows = text.slice(text.lastIndexOf("\\.\n"));

    for (const column of TOKEN_COLUMNS) expect(afterRows).toContain(`${column} = ''`);
  });

  it("announces each step by its number, so a name from the file never reaches psql as a command", () => {
    const odd = copyBlock("public.`date`", ["id"], [["1"]]);
    const script = build(target, [dataDump(), odd].join("\n"));
    const announced = script.text.match(/^\\echo step .*$/gm);

    expect(announced).toEqual(script.steps.map((_step, index) => `\\echo step ${index}`));
    expect(script.steps).toContain("public.`date`");
  });

  it("loads a backup made before Supabase had recovery codes", () => {
    const script = build(target, dataDump());

    expect(loadedTables(script)).not.toContain("auth.mfa_recovery_codes");
  });
});

describe("the load script for the local target", () => {
  it("loads accounts and identities, and no second factor or banned address", () => {
    const script = build(LOCAL);
    const accountTables = loadedTables(script).filter((name) => name.startsWith("auth."));

    expect(accountTables).toEqual(["auth.users", "auth.identities"]);
    expect(loadedTables(script)).not.toContain("public.banned_emails");
    expect(script.text).not.toContain("totp-secret");
    expect(script.text).not.toContain("hash-1");
  });

  // The database logs a row that it refuses, so nothing of a reader may be in the text at all.
  it("sends the database nothing that identifies a reader", () => {
    const { text } = build(LOCAL);

    const personal = [EMAIL, NEW_EMAIL, PHONE, NEW_PHONE, FULL_NAME, PASSWORD_HASH];
    expect(personal.filter((value) => text.includes(value))).toEqual([]);
  });

  it("loads the kept columns of an account with a made-up address, and no column it does not know", () => {
    const script = build(LOCAL);

    expect(loadedRow(script, "auth.users")).toEqual({
      id: "user-1",
      role: "authenticated",
      raw_app_meta_data: READER.raw_app_meta_data,
      is_anonymous: "f",
      email: "user-1@example.test",
      raw_user_meta_data: "{}",
      email_change: "",
    });
  });

  it("keeps the Google account id, so an author still reaches their own profile", () => {
    const script = build(LOCAL);

    expect(loadedRow(script, "auth.identities")).toEqual({
      provider_id: GOOGLE_ID,
      user_id: "user-1",
      provider: "google",
      identity_data: JSON.stringify({ sub: GOOGLE_ID, email: "user-1@example.test" }),
    });
  });

  it("writes an account id with a backslash so that the database reads the same one", () => {
    const odd = { ...IDENTITY, provider_id: "a\\\\b" };
    const script = build(LOCAL, [dataDump(), oneRow("auth.identities", odd)].join("\n"));
    const { provider_id: providerId, identity_data: field } = loadedRow(script, "auth.identities");
    const data = JSON.parse(field.replaceAll("\\\\", "\\"));

    expect(providerId).toBe("a\\\\b");
    expect(data.sub).toBe("a\\b");
  });
});

describe("the load script for the hosted target", () => {
  it("brings second factors back and changes no address", () => {
    const script = build(HOSTED);

    expect(loadedTables(script)).toEqual(expect.arrayContaining(["auth.mfa_factors", "auth.mfa_recovery_codes"]));
    expect(loadedTables(script)).toContain("public.banned_emails");
    expect(script.text).toContain("totp-secret");
    expect(loadedRow(script, "auth.users")).toEqual(READER);
    expect(loadedRow(script, "auth.identities")).toEqual(IDENTITY);
  });
});

describe("buildLoadScript", () => {
  // A restore would leave the counter of a sequence where it was, and the next insert could reuse a restored number.
  it("has no sequence to restore, because no migration makes one", () => {
    const folder = new URL("../../supabase/migrations/", import.meta.url);
    const migrations = readdirSync(folder);
    const withSequence = migrations.filter((name) => {
      const sql = readFileSync(new URL(name, folder), "utf8");
      return /\b(?:small|big)?serial\b|\bcreate sequence\b|\bas identity\b/i.test(sql);
    });

    expect(migrations.length).toBeGreaterThan(0);
    expect(withSequence).toEqual([]);
  });

  it.each(TARGETS)("names the %s target it was built for", (_name, target) => {
    expect(build(target).target).toBe(target);
  });

  it("builds nothing for a target it does not know", () => {
    expect(() => build({ kind: "production" })).toThrow(TypeError);
  });
});
