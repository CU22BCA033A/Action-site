import { PageSkeleton } from "@/components/ui/skeleton";

/** Inside the auction layout: the header and tabs stay, only the tab content waits. */
export default function Loading() {
  return <PageSkeleton label="Loading" rows={6} />;
}
