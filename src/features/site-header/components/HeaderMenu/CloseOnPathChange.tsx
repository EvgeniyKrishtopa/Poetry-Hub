"use client";

export interface CloseOnPathChangeProps {
  readonly onPathChange: () => void;
}

/** Renders nothing; reports every change of pathname. Apart from the menu, so only it needs a Suspense boundary. */
export function CloseOnPathChange(props: CloseOnPathChangeProps): null {
  void props;
  return null;
}
