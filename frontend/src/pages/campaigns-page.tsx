import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { Plus } from "lucide-react"
import { api } from "../lib/api"
import { useAuthStore } from "../stores/auth-store"
import { useUiStore } from "../stores/ui-store"
import { dateTimeDisplay } from "../lib/utils"
import { StatusBadge } from "../components/status-badge"
import { Button } from "../components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card"
import { Progress } from "../components/ui/progress"
import { Skeleton } from "../components/ui/skeleton"

const filters = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "scheduled", label: "Scheduled" },
  { value: "sent", label: "Sent" },
] as const

export function CampaignsPage() {
  const token = useAuthStore(state => state.token)
  const statusFilter = useUiStore(state => state.statusFilter)
  const setStatusFilter = useUiStore(state => state.setStatusFilter)
  const [page, setPage] = useState(1)
  const [cursor, setCursor] = useState<string | undefined>(undefined)
  const cursorHistoryRef = useRef<Array<string | undefined>>([])
  const [pageSize, setPageSize] = useState(10)

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)")
    const apply = () => setPageSize(mq.matches ? 5 : 10)
    apply()

    mq.addEventListener("change", apply)
    return () => mq.removeEventListener("change", apply)
  }, [])

  useEffect(() => {
    setPage(1)
    setCursor(undefined)
    cursorHistoryRef.current = []
  }, [statusFilter, pageSize])

  const campaignsQuery = useQuery({
    queryKey: ["campaigns", statusFilter, pageSize, cursor],
    queryFn: () => {
      const qwe = api.getCampaigns(token ?? "", {
        pageSize,
        cursor,
        status: statusFilter,
      })
      return qwe
    },
    enabled: Boolean(token),
  })

  const campaigns = campaignsQuery.data?.items ?? []
  const hasNext = Boolean(campaignsQuery.data?.next_cursor)
  const hasPrevious = page > 1
  const activeCount = campaigns.filter(c => c.status === "sent" || c.status === "scheduled").length

  return (
    <div className="space-y-6 pb-2 lg:pb-0">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-primary">Campaigns</h1>
          <p className="text-muted-foreground">Manage and monitor your marketing outreach</p>
        </div>

        <Link to="/campaigns/new">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            New Campaign
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Active Campaigns</CardDescription>
            <CardTitle>{activeCount}</CardTitle>
          </CardHeader>
          <CardContent>
            <Progress value={campaigns.length ? (activeCount / campaigns.length) * 100 : 0} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Total Campaigns</CardDescription>
            <CardTitle>{campaigns.length}</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Draft Campaigns</CardDescription>
            <CardTitle>{campaigns.filter(c => c.status === "draft").length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map(filter => (
          <Button
            key={filter.value}
            variant={statusFilter === filter.value ? "default" : "outline"}
            size="sm"
            onClick={() => setStatusFilter(filter.value)}>
            {filter.label}
          </Button>
        ))}
      </div>

      {campaignsQuery.isLoading ? (
        <div className="space-y-3" aria-label="loading-campaigns">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : null}
      {campaignsQuery.error ? (
        <p role="alert" className="text-sm text-red-600">
          {campaignsQuery.error.message}
        </p>
      ) : null}

      <div className="hidden overflow-hidden rounded-xl border bg-white lg:block">
        <table className="w-full border-collapse text-left">
          <thead className="bg-muted">
            <tr>
              <th className="px-6 py-4">Name</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Subject</th>
              <th className="px-6 py-4">Date Created</th>
              <th className="px-6 py-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {campaigns.map(campaign => (
              <tr key={campaign.id} className="border-t">
                <td className="px-6 py-4 font-semibold">{campaign.title}</td>
                <td className="px-6 py-4">
                  <StatusBadge status={campaign.status} />
                </td>
                <td className="px-6 py-4 text-muted-foreground">{campaign.subject}</td>
                <td className="px-6 py-4 text-muted-foreground">
                  {dateTimeDisplay(campaign.createdAt)}
                </td>
                <td className="px-6 py-4">
                  <Link className="text-secondary hover:underline" to={`/campaigns/${campaign.id}`}>
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-4 lg:hidden">
        {campaigns.map(campaign => (
          <Card key={campaign.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <StatusBadge status={campaign.status} />
                <Link
                  className="text-sm font-medium text-secondary"
                  to={`/campaigns/${campaign.id}`}>
                  View
                </Link>
              </div>
              <CardTitle>{campaign.title}</CardTitle>
              <CardDescription>{campaign.subject}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-muted-foreground">
                Created: {dateTimeDisplay(campaign.createdAt)}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex items-center justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            if (!hasPrevious) {
              return
            }
            cursorHistoryRef.current = cursorHistoryRef.current.slice(0, -1)
            const previousCursor = cursorHistoryRef.current[cursorHistoryRef.current.length - 1]
            setCursor(previousCursor)
            setPage(p => Math.max(1, p - 1))
          }}
          disabled={!hasPrevious}>
          Previous
        </Button>
        <span className="text-sm text-muted-foreground">Page {page}</span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            const nextCursor = campaignsQuery.data?.next_cursor
            if (!nextCursor) {
              return
            }

            cursorHistoryRef.current = [...cursorHistoryRef.current, cursor]
            setCursor(nextCursor)
            setPage(p => p + 1)
          }}
          disabled={!hasNext}>
          Next
        </Button>
      </div>
    </div>
  )
}
