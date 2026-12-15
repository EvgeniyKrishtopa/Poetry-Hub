import { describe, expect, it } from "vitest";

import { getHeldBoxStyle } from "../../model/illustration-box";

describe("getHeldBoxStyle", () => {
  // implements FR-3 of web-vitals-and-search-visibility
  it("takes the stored ratio and caps the width at the viewport share's width, never at the file's pixel width", () => {
    expect(getHeldBoxStyle({ width: 1024, height: 1536 })).toEqual({
      aspectRatio: "1024 / 1536",
      width: "min(100%, calc(80vh * 1024 / 1536))",
    });
  });

  // implements FR-3 of web-vitals-and-search-visibility
  it("scales a small landscape picture to the column the same way: the pixel width is not in the width", () => {
    const style = getHeldBoxStyle({ width: 320, height: 180 });

    expect(style.width).toBe("min(100%, calc(80vh * 320 / 180))");
    expect(style.width).not.toMatch(/\d+px/);
  });
});
