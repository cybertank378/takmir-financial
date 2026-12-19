"use client";

import {
  CreateJournalView,
  type CreateJournalViewProps,
} from "@/sections/journals/organisms/CreateJournalView";

export function CreateJournalSection(props: CreateJournalViewProps) {
  return <CreateJournalView {...props} />;
}
