import Link from "next/link";
import { EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <EmptyState title="We couldn't find that page">
      It may have been deleted. <Link href="/" className="underline">Back to the dashboard</Link>
    </EmptyState>
  );
}
