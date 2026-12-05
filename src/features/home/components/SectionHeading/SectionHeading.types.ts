export interface SectionHeadingProps {
  /** `large` is the closing invitation's heading, one step above the other sections'. */
  readonly size?: "regular" | "large";
  /** Plain text: the heading's wave draws it letter by letter. */
  readonly children: string;
}
