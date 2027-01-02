import type { HomeEntry } from "../../model/home-entry.types";

function poem(position: number, label: string, authorName: string): HomeEntry {
  return {
    kind: "poem",
    id: `30000000-0000-4000-8000-00000000000${position}`,
    position,
    shown: true,
    label,
    authorName,
  };
}

function author(position: number, label: string): HomeEntry {
  return {
    kind: "author",
    id: `10000000-0000-4000-8000-00000000000${position}`,
    position,
    shown: true,
    label,
    authorName: null,
  };
}

/** A full poem list, in the order the home page has it. */
export const chosenPoems = [
  poem(1, "Осенний сад", "Ольга Северина"),
  poem(2, "Ночной вокзал", "Ольга Северина"),
  poem(3, "Зимний мост", "Анна Лис"),
  poem(4, "Утренний двор", "Анна Лис"),
] as const;

/** A full author list. */
export const chosenAuthors = [
  author(1, "Ольга Северина"),
  author(2, "Анна Лис"),
  author(3, "Пётр Ветров"),
  author(4, "Вера Полевая"),
] as const;
