import { IMAGE_MAX_MEGABYTES } from "@/shared/lib/image-file/image-file.constants";
import type { ImageFileError } from "@/shared/lib/image-file/image-file.types";

import { TEXT_MAX_LENGTH, TITLE_MAX_LENGTH } from "./poem-management.constants";
import type { DeleteAlertFailure, IllustrationLabels, SaveAlertFailure } from "./poem-management.types";

// Every string of the proposal's UI copy table this feature shows, verbatim and in Russian.

export const POEM_MANAGEMENT_COPY = {
  listHeading: "Ваши произведения",
  addLink: "Добавить новое произведение",
  notPublic: "Чтобы добавлять произведения, укажите имя и фамилию в профиле автора.",
  profileEditorLink: "Перейти к профилю автора",
  ownPoemsUnavailable: "Не удалось загрузить произведения. Попробуйте позже.",
  addHeading: "Добавление нового произведения",
  titleLabel: "Название произведения",
  textLabel: "Текст произведения",
  genreLabel: "Выберите жанр",
  genrePlaceholder: "—",
  noGenreOption: "Без жанра",
  illustrationLabel: "Иллюстрация (необязательно)",
  illustrationButton: "Выбрать иллюстрацию",
  removeIllustration: "Убрать иллюстрацию",
  submit: "Добавить произведение",
  submitPending: "Добавление…",
  genresUnavailable: "Список жанров сейчас недоступен. Попробуйте позже.",
  created: "Поздравляем, Ваше произведение успешно добавлено.",
  // Not in the copy table: the same text as the root `loading.tsx` and the poem pages' skeleton (FR-13).
  loading: "Загрузка…",
} as const;

/** The add form's illustration buttons: the picker keeps its text after a pick (edit-poem design D6). */
export const NEW_POEM_ILLUSTRATION_LABELS: IllustrationLabels = {
  choose: POEM_MANAGEMENT_COPY.illustrationButton,
  replace: POEM_MANAGEMENT_COPY.illustrationButton,
  remove: POEM_MANAGEMENT_COPY.removeIllustration,
};

export const POEM_FIELD_ERRORS = {
  required: "Обязательное поле.",
  titleTooLong: `Не более ${TITLE_MAX_LENGTH} символов.`,
  textTooLong: `Не более ${TEXT_MAX_LENGTH} символов.`,
  genreUnavailable: "Этот жанр больше недоступен. Выберите другой.",
  illustrationTooLarge: `Файл должен быть не больше ${IMAGE_MAX_MEGABYTES} МБ.`,
  illustrationUnsupportedType: "Допустимы только изображения PNG или JPEG.",
} as const;

/** The illustration's message for each image check failure (the profile photo's rules, FR-4). */
export const ILLUSTRATION_ERROR_MESSAGES: Readonly<Record<ImageFileError, string>> = {
  "too-large": POEM_FIELD_ERRORS.illustrationTooLarge,
  "unsupported-type": POEM_FIELD_ERRORS.illustrationUnsupportedType,
};

/** The text of a write refused for a blocked or banned account, on every poem write surface (FR-14). */
const RESTRICTED_MESSAGE = "Ваш аккаунт заблокирован: изменения недоступны.";

export const CREATE_POEM_FAILURE_MESSAGES = {
  "too-many-poems": "Слишком много новых произведений. Попробуйте позже.",
  restricted: RESTRICTED_MESSAGE,
  unauthenticated: "Сессия истекла. Войдите снова.",
  unavailable: "Сохранение сейчас недоступно. Попробуйте позже.",
  unknown: "Что-то пошло не так. Попробуйте ещё раз.",
} as const;

/** The delete button, its dialog, and the notices `/account/poems` shows after a delete (delete-poem). */
export const DELETE_POEM_COPY = {
  open: "Удалить произведение",
  dialogTitle: "Удалить произведение?",
  dialogBody: (title: string) => `«${title}» будет удалено без возможности восстановления.`,
  cancel: "Отмена",
  confirm: "Удалить",
  confirmPending: "Удаление…",
  // The contact dialog's text; a copy here, since features don't share UI copy.
  close: "Закрыть",
  failure: "Не удалось удалить произведение. Попробуйте позже.",
  deleted: (title: string) => `Произведение «${title}» удалено.`,
  alreadyDeleted: "Произведение уже удалено.",
} as const;

/** The delete dialog's alert, one text per failure that keeps the owner in the dialog (FR-14). */
export const DELETE_POEM_FAILURE_MESSAGES: Readonly<Record<DeleteAlertFailure, string>> = {
  restricted: RESTRICTED_MESSAGE,
  unavailable: DELETE_POEM_COPY.failure,
  unknown: DELETE_POEM_COPY.failure,
};

/** The edit button, the edit page, its form, and the notice after a save (edit-poem). */
export const EDIT_POEM_COPY = {
  open: "Редактировать произведение",
  heading: "Редактирование произведения",
  submit: "Сохранить изменения",
  submitPending: "Сохранение…",
  discard: "Отменить изменения",
  backToPoem: "Вернуться на страницу произведения",
  replaceIllustration: "Заменить иллюстрацию",
  removeIllustration: "Удалить иллюстрацию",
  saved: "Изменения сохранены.",
} as const;

/** The edit form's illustration buttons: replace while a preview shows, delete for either file (design D6). */
export const EDIT_POEM_ILLUSTRATION_LABELS: IllustrationLabels = {
  choose: POEM_MANAGEMENT_COPY.illustrationButton,
  replace: EDIT_POEM_COPY.replaceIllustration,
  remove: EDIT_POEM_COPY.removeIllustration,
};

/** The edit form's failure alert, one text per failure that keeps the author on the page (FR-7, FR-8, FR-10). */
export const UPDATE_POEM_FAILURE_MESSAGES: Readonly<Record<SaveAlertFailure, string>> = {
  "too-many-saves": "Слишком много сохранений. Попробуйте через минуту.",
  "not-public": "Чтобы сохранять изменения, укажите имя и фамилию в профиле автора.",
  restricted: RESTRICTED_MESSAGE,
  unavailable: CREATE_POEM_FAILURE_MESSAGES.unavailable,
  unknown: CREATE_POEM_FAILURE_MESSAGES.unknown,
};

/** The dialog over the edit page while changes are unsaved: a blocked link, or the header's sign-out (edit-poem D10). */
export const LEAVE_DIALOG_COPY = {
  title: "Есть несохранённые изменения",
  linkBody: "Сначала сохраните изменения.",
  signOutBody: "Если выйти сейчас, изменения пропадут.",
  stay: "Продолжить редактирование",
  leave: "Выйти без сохранения",
  close: DELETE_POEM_COPY.close,
} as const;

/** Breadcrumb labels of the static management routes (design D10) and the edit page's last item (edit-poem D12). */
export const POEM_MANAGEMENT_TRAIL_LABELS = {
  list: "Управление произведениями",
  newPoem: "Добавление нового произведения",
  editPoem: "Редактирование",
} as const;
