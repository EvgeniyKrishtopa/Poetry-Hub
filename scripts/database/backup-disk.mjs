// The encrypted disk image that holds the backups. macOS asks for its password itself; it never passes through here.
import { existsSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

import { describeError, fail } from "./result.mjs";

export const BACKUP_IMAGE = join(homedir(), "Documents", "PoetryHubBackups.sparsebundle");
const VOLUME_NAME = "PoetryHubBackups";
// The image takes only the space its content needs and grows up to this.
const MAXIMUM_SIZE = "2g";
const CLOSE_ATTEMPTS = 3;
const CLOSE_PAUSE_MS = 1000;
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

function readOpenImages({ spawn }) {
  const info = spawn("hdiutil", ["info", "-plist"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  if (info.status !== 0) throw new Error("hdiutil info failed");
  const conversion = { input: info.stdout, encoding: "utf8", stdio: ["pipe", "pipe", "ignore"] };
  const converted = spawn("plutil", ["-convert", "json", "-o", "-", "-"], conversion);
  if (converted.status !== 0) throw new Error("plutil failed");
  const { images } = JSON.parse(converted.stdout);
  return images;
}

// macOS reports the path an image was opened by, and that path can lead through a link.
function isSameImage(path, image) {
  if (!existsSync(path)) return false;
  const openedFile = realpathSync(path);
  const imageFile = realpathSync(image);
  return openedFile === imageFile;
}

/**
 * Where macOS has this very image open, or undefined. A folder in `/Volumes` with the disk's name proves nothing: it can be
 * a plain, unencrypted one.
 */
function findOpenDisk(io, image) {
  if (!existsSync(image)) return undefined;
  const images = readOpenImages(io);
  const attached = images.find((entry) => isSameImage(entry["image-path"], image));
  if (attached === undefined) return undefined;
  const mountPoints = attached["system-entities"].map((entity) => entity["mount-point"]);
  const mountPoint = mountPoints.find((candidate) => candidate !== undefined);
  if (mountPoint === undefined) return undefined;
  return { mountPoint, isEncrypted: attached["image-encrypted"] === true };
}

function findDiskJustOpened(io, image) {
  try {
    return findOpenDisk(io, image);
  } catch {
    // The caller has to say that the disk is open now, which an error passed on would hide.
    return undefined;
  }
}

function openDisk(io, image) {
  const openBefore = findOpenDisk(io, image);
  if (openBefore !== undefined) return { ok: true, ...openBefore, wasOpen: true };

  const openArguments = existsSync(image) ? ["attach", image] : ["create", ...CREATE_OPTIONS, image];
  // The terminal is handed over, because hdiutil asks for the password there.
  const opened = io.spawn("hdiutil", openArguments, { stdio: "inherit" });
  if (opened.status !== 0) {
    return fail("the backup disk was not opened: check its password and run the command again");
  }
  const disk = findDiskJustOpened(io, image);
  if (disk === undefined) {
    return fail(`the backup disk is open, but its folder was not found: eject ${VOLUME_NAME} in Finder and run again`);
  }
  return { ok: true, ...disk, wasOpen: false };
}

function refuseUnencrypted() {
  return fail("the backup disk is not encrypted, so it is not used: move it away and run `npm run db:backup` for a new one");
}

function detachDisk({ spawn }, mountPoint) {
  const closed = spawn("hdiutil", ["detach", mountPoint], { stdio: "ignore" });
  return closed.status === 0;
}

// macOS itself can hold a disk for a moment after files were written to it.
async function closeDisk(io, mountPoint) {
  for (let attempt = 1; attempt < CLOSE_ATTEMPTS; attempt += 1) {
    if (detachDisk(io, mountPoint)) return true;
    await io.wait(CLOSE_PAUSE_MS);
  }
  return detachDisk(io, mountPoint);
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

  const allowedWork = disk.isEncrypted ? work : refuseUnencrypted;
  const result = await runWork(allowedWork, disk.mountPoint);
  const byHand = `hdiutil detach "${disk.mountPoint}"`;
  if (disk.wasOpen) {
    const note = `the backup disk was open before and stays open; to close it: ${byHand}`;
    return { ...result, lines: [...result.lines, note] };
  }
  const isClosed = await closeDisk(io, disk.mountPoint);
  if (isClosed) return result;
  // A disk that stays open can be read by anyone at this computer, so the run is not a success.
  const warning = `the backup disk is still open: close the programs that use it, then run ${byHand}`;
  return fail(...result.lines, warning);
}
