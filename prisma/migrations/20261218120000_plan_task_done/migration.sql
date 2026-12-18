-- CreateTable
CREATE TABLE "PlanTaskDone" (
    "userId" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlanTaskDone_pkey" PRIMARY KEY ("userId","key")
);

-- AddForeignKey
ALTER TABLE "PlanTaskDone" ADD CONSTRAINT "PlanTaskDone_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Supabase exposes "public" through the Data API
ALTER TABLE "PlanTaskDone" ENABLE ROW LEVEL SECURITY;
