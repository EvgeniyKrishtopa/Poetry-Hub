import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installFakeTurnstile } from "@/shared/ui/tests/fake-turnstile";
import motionStyles from "@/shared/ui/TextField/TextField.module.css";
import { TURNSTILE_GROUP_LABEL } from "@/shared/ui/ui-messages";

import { sendContactMessageAction } from "../../actions/contact.actions";
import { ContactForm } from "../../components/ContactForm/ContactForm";
import { HONEYPOT_FIELD, MESSAGE_MAX_LENGTH, NAME_MAX_LENGTH } from "../../model/contact.constants";
import { CONTACT_COPY, CONTACT_FIELD_ERRORS } from "../../model/contact-messages";

vi.mock("../../actions/contact.actions", () => ({
  sendContactMessageAction: vi.fn(),
}));

const turnstile = installFakeTurnstile();

type ActionResult = Awaited<ReturnType<typeof sendContactMessageAction>>;

const NAME = "Анна";
const EMAIL = "anna@example.com";
const MESSAGE = "Здравствуйте!";
const SECRET_IN_ERROR = "anna@example.com leaked";
const HONEYPOT_VALUE = "http://spam.example";

const nameInput = () => screen.getByLabelText(CONTACT_COPY.nameLabel);
const emailInput = () => screen.getByLabelText(CONTACT_COPY.emailLabel);
const messageInput = () => screen.getByLabelText(CONTACT_COPY.messageLabel);
const submitButton = () => screen.getByRole("button", { name: CONTACT_COPY.submit });

async function fill(user: UserEvent, values: { name?: string; email?: string; message?: string }) {
  if (values.name) await user.type(nameInput(), values.name);
  if (values.email) await user.type(emailInput(), values.email);
  if (values.message) await user.type(messageInput(), values.message);
}

/** Presses «Отправить» once the check has passed; before that the button is disabled. */
async function submit(user: UserEvent) {
  await waitFor(() => expect(submitButton()).toBeEnabled());
  await user.click(submitButton());
}

/** An action call that stays pending until the returned `resolve` is called. */
function holdAction() {
  let resolve: (result: ActionResult) => void = () => {};
  vi.mocked(sendContactMessageAction).mockReturnValue(new Promise((done) => (resolve = done)));
  return (result: ActionResult) => resolve(result);
}

function renderForm() {
  const onClose = vi.fn();
  const onSent = vi.fn();
  render(<ContactForm isDialogOpen onClose={onClose} onSent={onSent} />);
  return { onClose, onSent, user: userEvent.setup() };
}

describe("ContactForm", () => {
  let consoleError: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.clearAllMocks();
    consoleError.mockRestore();
  });

  // implements FR-3 of add-contact-form
  it("renders the labelled fields in order, a submit button, and no alert", async () => {
    renderForm();

    expect(nameInput()).toHaveAttribute("type", "text");
    expect(nameInput()).toHaveAttribute("autocomplete", "name");
    expect(emailInput()).toHaveAttribute("type", "email");
    expect(emailInput()).toHaveAttribute("autocomplete", "email");
    expect(messageInput().tagName).toBe("TEXTAREA");
    expect(nameInput().closest("form")).toHaveAttribute("novalidate");
    await waitFor(() => expect(submitButton()).toBeEnabled());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  // implements FR-1 of responsive-header-and-layout-polish: jsdom keeps the module's class names, not its motion
  it("keeps the moving classes on all three fields a submit marks invalid", async () => {
    const { user } = renderForm();
    await user.click(messageInput());
    await user.paste("б".repeat(MESSAGE_MAX_LENGTH + 1));

    await submit(user);

    await waitFor(() => expect(messageInput()).toHaveAttribute("aria-invalid", "true"));
    for (const field of [nameInput(), emailInput(), messageInput()]) {
      expect(field).toHaveAttribute("aria-invalid", "true");
      expect(field).toHaveClass(motionStyles.control);
      expect(field.previousElementSibling).toHaveClass(motionStyles.label);
    }
  });

  // implements FR-6 of pre-deploy-security-hardening
  it("disables «Отправить» until the check passes, and loads no check while the dialog is closed", () => {
    render(<ContactForm isDialogOpen={false} onClose={vi.fn()} onSent={vi.fn()} />);

    expect(submitButton()).toBeDisabled();
    expect(screen.queryByRole("group", { name: TURNSTILE_GROUP_LABEL })).not.toBeInTheDocument();
    expect(turnstile.render).not.toHaveBeenCalled();
  });

  // implements FR-6 of pre-deploy-security-hardening
  it("resets the check after a failed send and sends a new token next time, keeping the typed values", async () => {
    vi.mocked(sendContactMessageAction).mockResolvedValue({ data: { status: "failed" } });
    const { user } = renderForm();
    await fill(user, { name: NAME, email: EMAIL });

    await submit(user);
    await screen.findByRole("alert");
    await submit(user);

    await waitFor(() => expect(sendContactMessageAction).toHaveBeenCalledTimes(2));
    expect(sendContactMessageAction).toHaveBeenNthCalledWith(1, expect.objectContaining({ captchaToken: "token-1" }));
    expect(sendContactMessageAction).toHaveBeenNthCalledWith(2, expect.objectContaining({ captchaToken: "token-2" }));
    expect(nameInput()).toHaveValue(NAME);
  });

  // implements FR-5 of add-contact-form
  it("shows the name and email errors in the browser, calls no action, and focuses «Имя»", async () => {
    const { user } = renderForm();

    await fill(user, { name: "   ", email: "not-an-email" });
    await submit(user);

    // The errors appear once the form's action resolves, which `click` does not wait for.
    await waitFor(() => expect(nameInput()).toHaveAccessibleDescription(CONTACT_FIELD_ERRORS.nameRequired));
    expect(emailInput()).toHaveAccessibleDescription(CONTACT_FIELD_ERRORS.emailInvalid);
    expect(messageInput()).not.toHaveAttribute("aria-invalid");
    expect(sendContactMessageAction).not.toHaveBeenCalled();
    await waitFor(() => expect(nameInput()).toHaveFocus());
  });

  // implements FR-5 of add-contact-form
  it("focuses the first invalid field in form order", async () => {
    const { user } = renderForm();

    await fill(user, { name: NAME });
    await submit(user);

    await waitFor(() => expect(emailInput()).toHaveFocus());
  });

  // implements FR-5 of add-contact-form
  it("focuses «Ваше сообщение» when only the message is invalid", async () => {
    const { user } = renderForm();

    await fill(user, { name: NAME, email: EMAIL });
    await user.click(messageInput());
    await user.paste("б".repeat(MESSAGE_MAX_LENGTH + 1));
    await submit(user);

    await waitFor(() => expect(messageInput()).toHaveFocus());
    expect(sendContactMessageAction).not.toHaveBeenCalled();
  });

  // implements FR-5 of add-contact-form
  it("shows the length-limit errors under their fields", async () => {
    const { user } = renderForm();

    await fill(user, { name: "а".repeat(NAME_MAX_LENGTH + 1), email: EMAIL });
    await user.click(messageInput());
    await user.paste("б".repeat(MESSAGE_MAX_LENGTH + 1));
    await submit(user);

    await waitFor(() => expect(nameInput()).toHaveAccessibleDescription(CONTACT_FIELD_ERRORS.nameTooLong));
    expect(messageInput()).toHaveAttribute("aria-invalid", "true");
    expect(messageInput()).toHaveAccessibleDescription(CONTACT_FIELD_ERRORS.messageTooLong);
    expect(sendContactMessageAction).not.toHaveBeenCalled();
  });

  // implements FR-5 of add-contact-form
  it("sends a valid form with an empty message", async () => {
    vi.mocked(sendContactMessageAction).mockResolvedValue({ data: { status: "sent" } });
    const { user } = renderForm();

    await fill(user, { name: NAME, email: EMAIL });
    await submit(user);

    expect(sendContactMessageAction).toHaveBeenCalledWith({
      name: NAME,
      email: EMAIL,
      message: "",
      [HONEYPOT_FIELD]: "",
      captchaToken: "token-1",
    });
  });

  it("shows the action's own field errors", async () => {
    vi.mocked(sendContactMessageAction).mockResolvedValue({
      validationErrors: { formErrors: [], fieldErrors: { email: [CONTACT_FIELD_ERRORS.emailInvalid] } },
    });
    const { user } = renderForm();

    await fill(user, { name: NAME, email: EMAIL });
    await submit(user);

    expect(await screen.findByText(CONTACT_FIELD_ERRORS.emailInvalid)).toBeInTheDocument();
    await waitFor(() => expect(emailInput()).toHaveFocus());
  });

  // implements FR-7 of add-contact-form
  it("while pending, shows the sending label, disables everything, sends once, and hides the last result", async () => {
    vi.mocked(sendContactMessageAction).mockResolvedValueOnce({ data: { status: "failed" } });
    const { user } = renderForm();
    await fill(user, { name: NAME, email: EMAIL, message: MESSAGE });
    await submit(user);
    expect(await screen.findByRole("alert")).toBeInTheDocument();

    const resolve = holdAction();
    await submit(user);

    const pendingButton = await screen.findByRole("button", { name: CONTACT_COPY.submitting });
    expect(pendingButton).toBeDisabled();
    expect(nameInput()).toBeDisabled();
    expect(emailInput()).toBeDisabled();
    expect(messageInput()).toBeDisabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    for (const input of [nameInput(), emailInput(), messageInput()]) expect(input).not.toHaveAttribute("aria-invalid");
    await user.click(pendingButton);
    expect(sendContactMessageAction).toHaveBeenCalledTimes(2);

    resolve({ data: { status: "failed" } });
    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });

  // implements FR-5, FR-7 of add-contact-form
  it("hides the previous field errors from the moment of submit", async () => {
    const resolve = holdAction();
    const { user } = renderForm();

    await fill(user, { email: EMAIL });
    await submit(user);
    // The errors arrive with the form action's state, which may commit after the click has returned.
    expect(await screen.findByText(CONTACT_FIELD_ERRORS.nameRequired)).toBeInTheDocument();

    await fill(user, { name: NAME });
    await submit(user);

    await screen.findByRole("button", { name: CONTACT_COPY.submitting });
    expect(screen.queryByText(CONTACT_FIELD_ERRORS.nameRequired)).not.toBeInTheDocument();
    resolve({ data: { status: "sent" } });
    expect(await screen.findByRole("status")).toBeInTheDocument();
  });

  // implements FR-8 of add-contact-form
  it("replaces the form with the thank-you view, tells the dialog once, and closes from it", async () => {
    vi.mocked(sendContactMessageAction).mockResolvedValue({ data: { status: "sent" } });
    const { user, onSent, onClose } = renderForm();

    await fill(user, { name: NAME, email: EMAIL });
    await submit(user);

    expect(await screen.findByRole("status")).toHaveTextContent(CONTACT_COPY.sent);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    // Called from an effect, which may run after the thank-you view is on screen.
    await waitFor(() => expect(onSent).toHaveBeenCalledTimes(1));

    const close = screen.getByRole("button", { name: CONTACT_COPY.close });
    await waitFor(() => expect(close).toHaveFocus());
    await user.click(close);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // implements FR-9 of add-contact-form
  it("shows the failure alert, keeps the values, focuses «Отправить», and hides the alert on the next submit", async () => {
    vi.mocked(sendContactMessageAction).mockResolvedValue({ data: { status: "failed" } });
    const { user } = renderForm();

    await fill(user, { name: NAME, email: EMAIL, message: MESSAGE });
    await submit(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(CONTACT_COPY.sendFailed);
    expect(nameInput()).toHaveValue(NAME);
    expect(emailInput()).toHaveValue(EMAIL);
    expect(messageInput()).toHaveValue(MESSAGE);
    await waitFor(() => expect(submitButton()).toHaveFocus());

    const resolve = holdAction();
    await submit(user);
    await screen.findByRole("button", { name: CONTACT_COPY.submitting });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    resolve({ data: { status: "sent" } });
    expect(await screen.findByRole("status")).toBeInTheDocument();
  });

  it("shows the failure alert for a serverError", async () => {
    vi.mocked(sendContactMessageAction).mockResolvedValue({ serverError: "generic" });
    const { user } = renderForm();

    await fill(user, { name: NAME, email: EMAIL });
    await submit(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(CONTACT_COPY.sendFailed);
  });

  // implements FR-9 of add-contact-form
  // implements NFR-2 of add-contact-form
  it("turns a rejected action call into the failure alert, keeps the values, and logs only the error's name", async () => {
    vi.mocked(sendContactMessageAction).mockRejectedValue(new TypeError(SECRET_IN_ERROR));
    const { user } = renderForm();

    await fill(user, { name: NAME, email: EMAIL, message: MESSAGE });
    // jsdom is always online: the flag is set to false so the log is seen to read it (edit-poem CR-08).
    const onLine = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    await submit(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(CONTACT_COPY.sendFailed);
    onLine.mockRestore();
    expect(nameInput()).toHaveValue(NAME);
    expect(messageInput()).toHaveValue(MESSAGE);
    expect(consoleError).toHaveBeenCalledTimes(1);
    const logged = consoleError.mock.calls.flat().join(" ");
    expect(logged).toContain("TypeError");
    expect(logged).toContain("online: false");
    for (const value of [SECRET_IN_ERROR, NAME, EMAIL, MESSAGE]) expect(logged).not.toContain(value);
  });

  // implements FR-9 of add-contact-form
  // implements NFR-2 of add-contact-form
  it("logs only the type of a rejection that is not an Error", async () => {
    vi.mocked(sendContactMessageAction).mockRejectedValue(SECRET_IN_ERROR);
    const { user } = renderForm();

    await fill(user, { name: NAME, email: EMAIL });
    await submit(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(CONTACT_COPY.sendFailed);
    const logged = consoleError.mock.calls.flat().join(" ");
    expect(logged).toContain("rejected: string");
    expect(logged).not.toContain(SECRET_IN_ERROR);
  });

  // implements FR-10 of add-contact-form
  it("hides the honeypot from people and assistive tech", () => {
    const { container } = render(<ContactForm isDialogOpen onClose={vi.fn()} onSent={vi.fn()} />);

    const honeypot = container.querySelector(`input[name="${HONEYPOT_FIELD}"]`);
    expect(honeypot).toHaveAttribute("tabindex", "-1");
    expect(honeypot).toHaveAttribute("autocomplete", "off");
    expect(honeypot?.parentElement).toHaveAttribute("aria-hidden", "true");
    expect(honeypot?.parentElement).toHaveClass("sr-only");
  });

  // implements FR-10 of add-contact-form
  it("sends a filled honeypot to the action, so the action can drop the message", async () => {
    vi.mocked(sendContactMessageAction).mockResolvedValue({ data: { status: "sent" } });
    const { user } = renderForm();
    const honeypot = nameInput().closest("form")?.querySelector(`input[name="${HONEYPOT_FIELD}"]`);
    if (!(honeypot instanceof HTMLInputElement)) throw new Error("honeypot input not rendered");

    fireEvent.change(honeypot, { target: { value: HONEYPOT_VALUE } });
    await fill(user, { name: NAME, email: EMAIL });
    await submit(user);

    expect(sendContactMessageAction).toHaveBeenCalledWith({
      name: NAME,
      email: EMAIL,
      message: "",
      [HONEYPOT_FIELD]: HONEYPOT_VALUE,
      captchaToken: "token-1",
    });
  });
});
