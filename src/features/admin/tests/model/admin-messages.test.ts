import { describe, expect, it } from "vitest";

import { ADD_TO_HOME_COPY, ADMIN_HOME_PAGE_COPY, REPLACE_HOME_ENTRY_COPY } from "../../model/admin-messages";

describe("admin messages", () => {
  // implements NFR-6 of collapsible-collections-and-polish
  it("match the proposal's copy table for the replacement dialog verbatim", () => {
    expect(REPLACE_HOME_ENTRY_COPY).toEqual({
      title: { poem: "Заменить произведение на главной", author: "Заменить автора на главной" },
      description: {
        poem: "На главной уже 4 произведения. Выберите, какое убрать: новое встанет на его место.",
        author: "На главной уже 4 автора. Выберите, кого убрать: новый автор встанет на его место.",
      },
      groupLabel: { poem: "Произведения на главной", author: "Авторы на главной" },
      noName: "Автор без имени",
      close: "Закрыть",
      cancel: "Отмена",
      confirm: "Заменить",
    });
  });

  // implements FR-8 of collapsible-collections-and-polish
  it("keep the existing texts a replacement answers with", () => {
    expect(ADD_TO_HOME_COPY.added).toBe("Показано на главной.");
    expect(ADD_TO_HOME_COPY.alreadyInList).toBe("Уже показано на главной.");
    expect(ADD_TO_HOME_COPY.failed).toBe("Не удалось сохранить. Попробуйте ещё раз.");
    expect(ADMIN_HOME_PAGE_COPY.stale).toBe("Список изменился в другой вкладке. Мы обновили его — попробуйте ещё раз.");
    expect(ADMIN_HOME_PAGE_COPY.notShown).toBe("не показывается на главной");
  });
});
