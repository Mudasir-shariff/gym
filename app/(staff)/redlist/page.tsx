import { RedListView } from "@/app/components/redlist/redlist-view"

export default function StaffRedlistPage({ searchParams }: { searchParams: { filter?: string } }) {
  return <RedListView searchParams={searchParams} />
}
