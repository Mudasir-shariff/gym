import { RedListView } from "@/app/components/redlist/redlist-view"

export default async function StaffRedlistPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const params = await searchParams
  return <RedListView searchParams={params} />
}
