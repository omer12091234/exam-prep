"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth";
import { setPlanTask } from "@/lib/planTasks";

/** Marks a study-plan task as done or not done for the current user. */
export async function setPlanTaskDone(key: string, done: boolean) {
  const user = await requireUser();
  if (!(await setPlanTask(user.id, key, done))) throw new Error("unknown task");
  refresh();
}
