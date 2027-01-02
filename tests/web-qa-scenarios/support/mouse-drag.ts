import type { Locator, Page } from "@playwright/test";

/** Past the distance a mouse must travel before the drag starts. */
const LIFT_OFFSET_PX = 12;
const LIFT_STEPS = 4;
const CARRY_STEPS = 12;

async function centreOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (box === null) throw new Error("the element to drag or its target is not on screen");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Carries an item by its handle with a real mouse to the middle of `target` and holds it. Both must be on screen. */
export async function carryWithMouse(page: Page, handle: Locator, target: Locator): Promise<void> {
  const start = await centreOf(handle);
  const end = await centreOf(target);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + LIFT_OFFSET_PX, start.y + LIFT_OFFSET_PX, { steps: LIFT_STEPS });
  await page.mouse.move(end.x, end.y, { steps: CARRY_STEPS });
}

/** Carries an item as above and drops it there. */
export async function dragWithMouse(page: Page, handle: Locator, target: Locator): Promise<void> {
  await carryWithMouse(page, handle, target);
  await page.mouse.up();
}
