// @vitest-environment node
// implements FR-4, NFR-4 of database-backup-commands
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
const TOKEN_COLUMNS = [
  "confirmation_token",
  "recovery_token",
  "email_change_token_new",
  "email_change_token_current",
  "phone_change_token",
  "reauthentication_token",
];

const SIGN_IN_BLOCKS = [
  copyBlock("auth.identities", ["provider_id", "user_id"], [[GOOGLE_ID, "user-1"]]),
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

  it("replaces what identifies a reader, in the same transaction", () => {
    const { text } = build(LOCAL);
    const cleanUp = text.slice(text.lastIndexOf("\\.\n"), text.indexOf("commit;"));

    expect(cleanUp).toContain("email = concat(id, '@example.test')");
    expect(cleanUp).toContain("email_change = ''");
    expect(cleanUp).toContain("raw_user_meta_data = '{}'");
    expect(cleanUp).toContain("phone = null");
    expect(cleanUp).toContain("encrypted_password = null");
    expect(cleanUp).toMatch(/update auth\.identities set\s+identity_data = jsonb_build_object\(/);
  });

  it("keeps the Google account id, so an author still reaches their own profile", () => {
    const { text } = build(LOCAL);

    expect(text).toContain(`${GOOGLE_ID}\tuser-1`);
    expect(text).toContain("'sub', provider_id");
    expect(text).not.toContain("provider_id =");
  });
});

describe("the load script for the hosted target", () => {
  it("brings second factors back and changes no address", () => {
    const script = build(HOSTED);

    expect(loadedTables(script)).toEqual(expect.arrayContaining(["auth.mfa_factors", "auth.mfa_recovery_codes"]));
    expect(loadedTables(script)).toContain("public.banned_emails");
    expect(script.text).toContain("totp-secret");
    expect(script.text).toContain(EMAIL);
    expect(script.text).not.toContain("example.test'");
  });
});

describe("buildLoadScript", () => {
  it("builds nothing for a target it does not know", () => {
    expect(() => build({ kind: "production" })).toThrow(TypeError);
  });
});
