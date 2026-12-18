"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PLAN_TASK_KEYS } from "@/lib/planSchedule";

/** Marks a study-plan task as done or not done for the current user. */
export async function setPlanTaskDone(key: string, done: boolean) {
  if (!PLAN_TASK_KEYS.has(key)) throw new Error("unknown task");
  const user = await requireUser();
  if (done) {
    await db.planTaskDone.upsert({
      where: { userId_key: { userId: user.id, key } },
      update: {},
      create: { userId: user.id, key },
    });
  } else {
    await db.planTaskDone.deleteMany({ where: { userId: user.id, key } });
  }
  refresh();
}
