import { requireOwner } from "@/lib/auth";
import { clampToday, isAllowedLogDate } from "@/lib/dates";
import { error, json, readJson } from "@/lib/http";
import {
  deleteMilestone,
  deleteMilestonePhoto,
  loadState,
  saveMilestone,
} from "@/lib/store";
import { asDate, asInt, asPhotoJpeg, asScore, asString } from "@/lib/validate";

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;

  try {
    const body = (await readJson(request, 400_000)) as Record<string, unknown>;
    const today = clampToday(typeof body.today === "string" ? body.today : null);
    const action = asString(body.action, 40) || "save";

    if (action === "delete") {
      const id = asString(body.id, 80);
      if (!id) return error("Missing milestone");
      await deleteMilestone(owner.ownerKey, id);
    } else if (action === "delete-photo") {
      const id = asString(body.id, 80);
      if (!id) return error("Missing milestone");
      await deleteMilestonePhoto(owner.ownerKey, id);
    } else if (action === "save") {
      const date = asDate(body.date) ?? today;
      const pelvicControl = asScore(body.pelvicControl);
      if (!isAllowedLogDate(date, today) || !pelvicControl) {
        return error("Use a date that is not in the future and a 1–5 pelvic control score");
      }
      const photoProvided = Object.prototype.hasOwnProperty.call(body, "photoJpeg");
      const photoJpeg = photoProvided ? asPhotoJpeg(body.photoJpeg) : undefined;
      if (photoProvided && body.photoJpeg && !photoJpeg) {
        return error("Photo must be a compressed JPEG");
      }
      await saveMilestone(owner.ownerKey, {
        id: asString(body.id, 80) || undefined,
        date,
        balanceLeft: asInt(body.balanceLeft, 0, 180, 0),
        balanceRight: asInt(body.balanceRight, 0, 180, 0),
        pelvicControl,
        note: asString(body.note, 400),
        photoJpeg,
      });
    } else {
      return error("Unknown milestone action");
    }

    const state = await loadState(owner.ownerKey, today, {
      name: owner.identity.name,
      simulated: owner.identity.simulated,
    });
    return json(state);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not save milestone";
    return error(message, message.includes("not found") ? 404 : 400);
  }
}
