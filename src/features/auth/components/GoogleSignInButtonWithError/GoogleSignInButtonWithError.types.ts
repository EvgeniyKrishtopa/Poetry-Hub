import type { GoogleSignInButtonProps } from "../GoogleSignInButton/GoogleSignInButton.types";
import type { GoogleSignInPanelProps } from "../GoogleSignInPanel/GoogleSignInPanel.types";

export type GoogleSignInButtonWithErrorProps = GoogleSignInPanelProps & Pick<GoogleSignInButtonProps, "isPrimary">;
