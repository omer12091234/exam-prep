import { db } from "@/lib/db";
import { PLAN_TASK_KEYS } from "@/lib/planSchedule";

/** Marks a study-plan task as done or not done. False when the key is not in the plan. */
export async function setPlanTask(userId: string, key: string, done: boolean) {
  if (!PLAN_TASK_KEYS.has(key)) return false;
  if (done) {
    await db.planTaskDone.upsert({
      where: { userId_key: { userId, key } },
      update: {},
      create: { userId, key },
    });
  } else {
    await db.planTaskDone.deleteMany({ where: { userId, key } });
  }
  return true;
}
