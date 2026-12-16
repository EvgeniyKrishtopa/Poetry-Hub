## MODIFIED Requirements

### Requirement: Failure notices above the form (FR-8)
Every failure of the new-password step SHALL show one `Alert` of tone `danger` above the form, chosen by failure kind: a missing or ended session («Ссылка для восстановления устарела. Запросите новое письмо.», with a link «Перейти ко входу» to `/login?error=recovery-failed` (so a signed-in reader, whom `/login` would send home, still reaches the offer of a new letter; guest-only-auth-pages FR-1), and no form: there is nothing left to save), the limit (FR-9, «Слишком много попыток. Попробуйте через несколько минут.»), a missing config or an unreachable service («Восстановление пароля сейчас недоступно.»), and any other failure («Что-то пошло не так. Попробуйте ещё раз.»). Field problems (FR-5) show under the field, not in the alert. The form SHALL keep no password after a failed submit.

#### Scenario: Session ended while the form was open
- **GIVEN** the session is gone when the action runs
- **WHEN** the reader presses «Сохранить пароль»
- **THEN** the alert above the form reads «Ссылка для восстановления устарела. Запросите новое письмо.» with a link «Перейти ко входу» whose `href` is `/login?error=recovery-failed`, and no form is shown
- **AND** no allowance is consumed and `updateUser` has not been called

#### Scenario: Any other failure
- **GIVEN** `updateUser` returns any other error, or the action result carries `serverError`
- **WHEN** the reader presses «Сохранить пароль»
- **THEN** the alert above the form reads «Что-то пошло не так. Попробуйте ещё раз.»

#### Scenario: Password is not kept
- **GIVEN** any failed submit
- **WHEN** the form re-renders
- **THEN** the password field is empty
