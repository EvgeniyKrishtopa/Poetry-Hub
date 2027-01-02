"use server";

import { HOME_ENTRY_OPERATION } from "../model/home-entry.constants";
import { addHomeAuthorSchema } from "../model/home-entry.schema";
import type { HomeAddResult } from "../model/home-entry.types";

import { adminActionClient } from "./action-client";
import { runHomeWrite } from "./run-home-write";

/**
 * Chooses an author for the home page by profile id: validate the id, check the session, call `admin_add_home_author`.
 * `added` expires `HOME_FEATURED_TAG` and refreshes; `already-in-list` only refreshes, so the page learns that the
 * author is chosen; the other answers do neither (FR-8, FR-13). `limit-reached` comes with the chosen authors.
 */
export const addHomeAuthorAction = adminActionClient
  .inputSchema(addHomeAuthorSchema)
  .action(async ({ parsedInput }): Promise<HomeAddResult> => {
    return runHomeWrite({ operation: HOME_ENTRY_OPERATION.addAuthor, input: parsedInput });
  });
