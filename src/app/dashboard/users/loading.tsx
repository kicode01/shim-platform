import { TablePageSkeleton } from "@/components/ui/Skeleton";

export default function UsersLoading() {
  return <TablePageSkeleton pillCount={4} rows={7} withBanner />;
}
