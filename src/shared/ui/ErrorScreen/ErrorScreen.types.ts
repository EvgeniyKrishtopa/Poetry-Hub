export interface ErrorScreenProps {
  /** The reference Next gives a server error; shown so a reader can quote it. */
  readonly digest?: string;
  readonly isPending: boolean;
  readonly onRetry: () => void;
}
