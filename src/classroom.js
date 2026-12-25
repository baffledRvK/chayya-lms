export const attachmentLimit = 512 * 1024;
export const attachmentTypes = ".pdf,.txt,.png,.jpg,.jpeg";
export const rubricLimit = 4;

export async function readAttachment(file) {
  if (!file?.size) return;
  if (file.size > attachmentLimit)
    throw Error("Choose a file up to 512 KB or paste a link to a larger file.");
  if (!/\.(pdf|txt|png|jpe?g)$/i.test(file.name) || file.name.length > 120)
    throw Error("Choose a PDF, text, PNG or JPEG file with a short file name.");
  return { name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) };
}

export function releaseTime(value, now = Date.now()) {
  if (!value) return null;
  const time = new Date(value).getTime();
  if (!Number.isFinite(time) || time < now + 60000)
    throw Error("Choose a release time at least one minute from now.");
  return time;
}

export function readRubric(fields, max) {
  const rubric = [];
  for (let i = 0; i < rubricLimit; i++) {
    const title = (fields["criterion" + i] || "").trim();
    const points = Number(fields["points" + i]);
    if (!title && !fields["points" + i]) continue;
    if (!title || title.length > 100 || !Number.isInteger(points) || points < 1)
      throw Error(
        "Give each rubric criterion a name and positive whole-number marks.",
      );
    rubric.push({ title, points });
  }
  if (rubric.length && rubric.reduce((total, r) => total + r.points, 0) !== max)
    throw Error("The rubric marks must add up to the assignment maximum.");
  return rubric;
}
