"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setPlanTaskDone } from "@/app/actions/plan";

/** "Done" checkbox of one study-plan task. */
export function PlanCheck({
  taskKey,
  done,
  label,
}: {
  taskKey: string;
  done: boolean;
  label: string;
}) {
  const [optimistic, setOptimistic] = useOptimistic(done);
  const [, startTransition] = useTransition();
  const [error, setError] = useState(false);

  function toggle() {
    const next = !optimistic;
    setError(false);
    startTransition(async () => {
      setOptimistic(next);
      try {
        await setPlanTaskDone(taskKey, next);
      } catch {
        setError(true);
      }
    });
  }

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={optimistic}
      aria-label={`בוצע: ${label}`}
      title={
        error ? "השמירה נכשלה, נסה שוב" : optimistic ? "בוצע" : "סמן כבוצע"
      }
      onClick={toggle}
      className={`flex size-7 shrink-0 items-center justify-center rounded-md border-2 text-base font-bold transition-colors ${
        optimistic
          ? "border-green-600 bg-green-600 text-white"
          : error
            ? "border-red-500"
            : "border-neutral-400 hover:border-neutral-700 dark:border-neutral-600 dark:hover:border-neutral-300"
      }`}
    >
      {optimistic ? "✓" : error ? "!" : ""}
    </button>
  );
}
