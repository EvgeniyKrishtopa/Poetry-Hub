// The encrypted disk image that holds the backups. macOS asks for its password itself; it never passes through here.
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

import { describeError, fail } from "./result.mjs";

export const BACKUP_IMAGE = join(homedir(), "Documents", "PoetryHubBackups.sparsebundle");
const VOLUME_NAME = "PoetryHubBackups";
// The image takes only the space its content needs and grows up to this.
const MAXIMUM_SIZE = "2g";
const CREATE_OPTIONS = [
  "-size",
  MAXIMUM_SIZE,
  "-type",
  "SPARSEBUNDLE",
  "-fs",
  "APFS",
  "-encryption",
  "AES-256",
  "-volname",
  VOLUME_NAME,
  "-attach",
];

/**
 * Where macOS has this very image open, or undefined. A folder in `/Volumes` with the disk's name proves nothing: it can be
 * a plain, unencrypted one.
 */
function findMountPoint({ spawn }, image) {
  const info = spawn("hdiutil", ["info", "-plist"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  if (info.status !== 0) throw new Error("hdiutil info failed");
  const conversion = { input: info.stdout, encoding: "utf8", stdio: ["pipe", "pipe", "ignore"] };
  const converted = spawn("plutil", ["-convert", "json", "-o", "-", "-"], conversion);
  if (converted.status !== 0) throw new Error("plutil failed");

  const { images } = JSON.parse(converted.stdout);
  const attached = images.find((entry) => entry["image-path"] === image);
  if (attached === undefined) return undefined;
  const mountPoints = attached["system-entities"].map((entity) => entity["mount-point"]);
  return mountPoints.find((mountPoint) => mountPoint !== undefined);
}

function openDisk(io, image) {
  const openMountPoint = findMountPoint(io, image);
  if (openMountPoint !== undefined) return { ok: true, mountPoint: openMountPoint, wasOpen: true };

  const openArguments = existsSync(image) ? ["attach", image] : ["create", ...CREATE_OPTIONS, image];
  // The terminal is handed over, because hdiutil asks for the password there.
  const opened = io.spawn("hdiutil", openArguments, { stdio: "inherit" });
  const mountPoint = opened.status === 0 ? findMountPoint(io, image) : undefined;
  if (mountPoint === undefined) return fail("the backup disk was not opened: check its password and run the command again");
  return { ok: true, mountPoint, wasOpen: false };
}

function closeDisk({ spawn }, mountPoint) {
  const closed = spawn("hdiutil", ["detach", mountPoint], { stdio: "ignore" });
  return closed.status === 0;
}

async function runWork(work, mountPoint) {
  try {
    return await work(mountPoint);
  } catch (error) {
    // Caught here and not by the caller, because the disk has to be closed whatever went wrong.
    const line = describeError(error);
    return fail(line);
  }
}

export function diskExists(image) {
  return existsSync(image);
}

/** Opens the disk (creating it on the first run), runs `work(mountPoint)`, and leaves the disk as it was found. */
export async function withDisk(io, image, work) {
  const disk = openDisk(io, image);
  if (!disk.ok) return disk;

  const result = await runWork(work, disk.mountPoint);
  const byHand = `hdiutil detach "${disk.mountPoint}"`;
  if (disk.wasOpen) {
    const note = `the backup disk was open before and stays open; to close it: ${byHand}`;
    return { ...result, lines: [...result.lines, note] };
  }
  if (closeDisk(io, disk.mountPoint)) return result;
  // A disk that stays open can be read by anyone at this computer, so the run is not a success.
  const warning = `the backup disk is still open: close the programs that use it, then run ${byHand}`;
  return fail(...result.lines, warning);
}
