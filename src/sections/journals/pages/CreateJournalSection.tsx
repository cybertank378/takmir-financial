"use client";

import { Suspense } from "react";
import { CreateJournalView } from "@/sections/journals/organisms/CreateJournalView";
import { Card } from "@/shared-ui/components/Card";
import Skeleton from "@/shared-ui/components/Skeleton";

export function CreateJournalSection() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <Suspense
        fallback={
          <Card className="space-y-4 p-6">
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={44} />
          </Card>
        }
      >
        <CreateJournalView />
      </Suspense>
    </div>
  );
}
