"use server";

import { HOME_ENTRY_OPERATION } from "../model/home-entry.constants";
import { addHomePoemSchema } from "../model/home-entry.schema";
import type { HomeAddResult } from "../model/home-entry.types";

import { adminActionClient } from "./action-client";
import { runHomeWrite } from "./run-home-write";

/**
 * Chooses a poem for the home page: validate the id, check the session, call `admin_add_home_poem`. `added` expires
 * `HOME_FEATURED_TAG` and refreshes; `already-in-list` only refreshes, so the page learns that the poem is chosen; the
 * other answers do neither (FR-8, FR-13). `limit-reached` comes with the chosen poems.
 */
export const addHomePoemAction = adminActionClient
  .inputSchema(addHomePoemSchema)
  .action(async ({ parsedInput }): Promise<HomeAddResult> => {
    return runHomeWrite({ operation: HOME_ENTRY_OPERATION.addPoem, input: parsedInput });
  });
