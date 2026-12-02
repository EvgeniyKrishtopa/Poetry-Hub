// @vitest-environment node
// implements FR-14 of pre-deploy-security-hardening
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import {
  HOOK_URI,
  MIN_PASSWORD_LENGTH as GATE_MIN_PASSWORD_LENGTH,
  PASSWORD_CHARACTER_SETS,
  REDIRECT_PATHS,
} from "../../../../../scripts/hosted-config/compare.mjs";
import {
  GOOGLE_FLOW,
  GOOGLE_FLOW_PARAM,
  MIN_PASSWORD_LENGTH,
  PASSWORD_REQUIRED_CHARACTER_SETS,
} from "../../model/auth.constants";

const FIRST_PRINTABLE_CODE = 33;
const LAST_PRINTABLE_CODE = 126;
const CALLBACK_PATH_DECLARATION = /const GOOGLE_CALLBACK_PATH = "([^"]+)"/;

function readRepositoryFile(path: string): string {
  const absolutePath = resolve(process.cwd(), path);
  return readFileSync(absolutePath, "utf8");
}

describe("the hosted config check expects what the app uses", () => {
  it("has the app's minimum password length", () => {
    expect(GATE_MIN_PASSWORD_LENGTH).toBe(MIN_PASSWORD_LENGTH);
  });

  it("has the app's password character sets", () => {
    // The symbols come last and hold `:` themselves, so they are everything after the third separator.
    const [lower, upper, digits, ...symbolParts] = PASSWORD_CHARACTER_SETS.split(":");
    const symbols = symbolParts.join(":");
    const gateSets = [lower, upper, digits, symbols];
    const length = LAST_PRINTABLE_CODE - FIRST_PRINTABLE_CODE + 1;
    const characters = Array.from({ length }, (_item, index) => String.fromCharCode(FIRST_PRINTABLE_CODE + index));

    expect(PASSWORD_REQUIRED_CHARACTER_SETS).toHaveLength(gateSets.length);
    PASSWORD_REQUIRED_CHARACTER_SETS.forEach((appSet, index) => {
      const accepted = characters.filter((character) => appSet.test(character));
      const expected = characters.filter((character) => gateSets[index].includes(character));
      expect(accepted).toEqual(expected);
    });
  });

  it("has the two addresses a Google sign-in returns to", () => {
    const actions = readRepositoryFile("src/features/auth/actions/auth.actions.ts");
    const callbackPath = CALLBACK_PATH_DECLARATION.exec(actions)?.[1];
    const flows = Object.values(GOOGLE_FLOW);
    const appPaths = flows.map((flow) => `${callbackPath}?${GOOGLE_FLOW_PARAM}=${flow}`);

    expect(REDIRECT_PATHS).toEqual(appPaths);
  });

  it("has the sign-up hook registered for the local stack", () => {
    const config = readRepositoryFile("supabase/config.toml");

    expect(config).toContain(`uri = "${HOOK_URI}"`);
  });
});
