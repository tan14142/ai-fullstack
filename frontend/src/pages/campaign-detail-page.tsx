import { useEffect, useMemo, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ChevronLeft } from "lucide-react"
import { api } from "../lib/api"
import { useAuthStore } from "../stores/auth-store"
import { getCampaignActionsVisibility, normalizeStatus } from "../lib/campaign"
import { dateTimeDisplay, initials, localDateTimeInputToIsoInstant, toPercent } from "../lib/utils"
import { StatusBadge } from "../components/status-badge"
import { Button } from "../components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card"
import { Input } from "../components/ui/input"
import { Progress } from "../components/ui/progress"
import { Spinner } from "../components/ui/spinner"
import { Textarea } from "../components/ui/textarea"

function parseEmails(value: string): string[] {
  return Array.from(
    new Set(
      value
        .split(/[\n,]/)
        .map(entry => entry.trim().toLowerCase())
        .filter(Boolean),
    ),
  )
}

export function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const token = useAuthStore(state => state.token)
  const [scheduledAt, setScheduledAt] = useState("")
  const [title, setTitle] = useState("")
  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const [recipientEmails, setRecipientEmails] = useState("")

  const getLocalISOString = (date: Date = new Date()) => {
    const offset = date.getTimezoneOffset() * 60000
    return new Date(date.getTime() - offset).toISOString().slice(0, 16)
  }

  const minDate = useMemo(() => getLocalISOString(), [])

  const detailQuery = useQuery({
    queryKey: ["campaign", id],
    queryFn: () => api.getCampaignDetails(token ?? "", id ?? ""),
    enabled: Boolean(token && id),
  })

  const statsQuery = useQuery({
    queryKey: ["campaign", id, "stats"],
    queryFn: () => api.getCampaignStats(token ?? "", id ?? ""),
    enabled: Boolean(token && id),
  })

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!token || !id) {
        throw new Error("Missing campaign context")
      }
      await api.deleteCampaign(token, id)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["campaigns"] })
      navigate("/campaigns")
    },
  })

  const sendMutation = useMutation({
    mutationFn: async () => {
      if (!token || !id) {
        throw new Error("Missing campaign context")
      }
      await api.sendCampaign(token, id)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["campaign", id] })
      await queryClient.invalidateQueries({ queryKey: ["campaign", id, "stats"] })
      await queryClient.invalidateQueries({ queryKey: ["campaigns"] })
    },
  })

  const scheduleMutation = useMutation({
    mutationFn: async () => {
      if (!token || !id || !scheduledAt) {
        throw new Error("Missing schedule input")
      }
      await api.scheduleCampaign(token, id, localDateTimeInputToIsoInstant(scheduledAt))
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["campaign", id] })
      await queryClient.invalidateQueries({ queryKey: ["campaigns"] })
    },
  })

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!token || !id) {
        throw new Error("Missing campaign context")
      }

      const nextTitle = title.trim()
      const nextSubject = subject.trim()
      const nextBody = body.trim()
      const nextRecipientEmails = parseEmails(recipientEmails)

      if (!nextTitle || !nextSubject || !nextBody) {
        throw new Error("Title, subject, and body are required")
      }

      await Promise.all([
        api.updateCampaign(token, id, {
          title: nextTitle,
          subject: nextSubject,
          body: nextBody,
        }),
        api.replaceCampaignRecipients(token, id, nextRecipientEmails),
      ])
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["campaign", id] })
      await queryClient.invalidateQueries({ queryKey: ["campaigns"] })
    },
  })

  useEffect(() => {
    const campaign = detailQuery.data
    if (!campaign) {
      return
    }

    setTitle(campaign.title ?? "")
    setSubject(campaign.subject ?? "")
    setBody(campaign.body ?? "")
    setScheduledAt(campaign.scheduled_at ? campaign.scheduled_at.slice(0, 16) : "")
    setRecipientEmails(
      (campaign.campaignRecipients ?? [])
        .map(row => row.recipient?.email)
        .filter((email): email is string => Boolean(email))
        .join(", "),
    )
  }, [detailQuery.data])

  if (detailQuery.isLoading || statsQuery.isLoading) {
    return <Spinner label="Loading campaign..." />
  }

  if (detailQuery.error) {
    return (
      <p role="alert" className="text-sm text-red-600">
        {detailQuery.error.message}
      </p>
    )
  }

  const campaign = detailQuery.data
  if (!campaign) {
    return <div>Campaign not found.</div>
  }

  const stats = statsQuery.data ??
    campaign.stats ?? {
      total: 0,
      sent: 0,
      failed: 0,
      opened: 0,
      send_rate: 0,
      open_rate: 0,
    }

  const normalized = normalizeStatus(campaign.status)
  const isDraft = normalized === "draft"
  const isFutureScheduled =
    normalized === "scheduled" &&
    Boolean(campaign.scheduled_at) &&
    new Date(campaign.scheduled_at as string) > new Date()

  const canSaveAsDraft = isDraft || isFutureScheduled
  const visibility = getCampaignActionsVisibility(normalized)
  const originalTitle = campaign.title ?? ""
  const originalSubject = campaign.subject ?? ""
  const originalBody = campaign.body ?? ""
  const originalRecipientEmails = (campaign.campaignRecipients ?? [])
    .map(row => row.recipient?.email)
    .filter((email): email is string => Boolean(email))
    .map(email => email.toLowerCase())
    .sort()
    .join(",")
  const nextRecipientEmails = parseEmails(recipientEmails).sort().join(",")
  const isDirty =
    title !== originalTitle ||
    subject !== originalSubject ||
    body !== originalBody ||
    nextRecipientEmails !== originalRecipientEmails
  const hasBlankDraftFields = !title.trim() || !subject.trim() || !body.trim()

  return (
    <div className="space-y-6 pb-1 lg:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="lg"
              className="px-2"
              onClick={() => navigate("/campaigns")}
              aria-label="Back to campaigns">
              <ChevronLeft className="h-6 w-6" />
            </Button>
            <h1 className="text-3xl font-bold text-primary">{campaign.title}</h1>
          </div>
          <StatusBadge status={campaign.status} />
        </div>

        <div className="flex flex-wrap gap-2">
          {visibility.canDelete ? (
            <Button variant="destructive" onClick={() => deleteMutation.mutate()}>
              Delete
            </Button>
          ) : null}
          {visibility.canSchedule ? (
            <Button
              variant="secondary"
              onClick={() => scheduleMutation.mutate()}
              disabled={!scheduledAt}>
              Schedule
            </Button>
          ) : null}
          {canSaveAsDraft ? (
            <Button
              variant="outline"
              onClick={() => updateMutation.mutate()}
              disabled={updateMutation.isPending || !isDirty || hasBlankDraftFields}>
              {updateMutation.isPending ? "Saving..." : "Save as Draft"}
            </Button>
          ) : null}
          {visibility.canSend ? <Button onClick={() => sendMutation.mutate()}>Send</Button> : null}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Campaign Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="mb-1 text-sm font-medium text-muted-foreground">Title</p>
              {canSaveAsDraft ? (
                <Input value={title} onChange={event => setTitle(event.target.value)} />
              ) : (
                <p className="text-sm">{campaign.title || "-"}</p>
              )}
            </div>
            <div>
              <p className="mb-1 text-sm font-medium text-muted-foreground">Subject</p>
              {canSaveAsDraft ? (
                <Input value={subject} onChange={event => setSubject(event.target.value)} />
              ) : (
                <p className="text-sm">{campaign.subject || "-"}</p>
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Created At</p>
              <p className="text-sm">{dateTimeDisplay(campaign.createdAt)}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Updated At</p>
              <p className="text-sm">{dateTimeDisplay(campaign.updatedAt)}</p>
            </div>
          </div>
          <div>
            <p className="mb-1 text-sm font-medium text-muted-foreground">Body</p>
            {canSaveAsDraft ? (
              <Textarea
                value={body}
                onChange={event => setBody(event.target.value)}
                className="min-h-40"
              />
            ) : (
              <p className="whitespace-pre-wrap text-sm">{campaign.body || "-"}</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Schedule Campaign</CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            type="datetime-local"
            value={scheduledAt}
            min={minDate}
            onChange={event => setScheduledAt(event.target.value)}
          />
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Sent</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-3xl font-bold">{stats.sent}</div>
            <Progress value={stats.send_rate} />
            <p className="text-sm text-muted-foreground">Send Rate: {toPercent(stats.send_rate)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Opened</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-3xl font-bold text-green-700">{stats.opened}</div>
            <Progress value={stats.open_rate} indicatorClassName="bg-green-600" />
            <p className="text-sm text-muted-foreground">Open Rate: {toPercent(stats.open_rate)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Failed</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-3xl font-bold text-red-600">{stats.failed}</div>
            <Progress
              value={stats.total > 0 ? (stats.failed / stats.total) * 100 : 0}
              indicatorClassName="bg-red-500"
            />
            <p className="text-sm text-muted-foreground">Total recipients: {stats.total}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recipients</CardTitle>
        </CardHeader>
        <CardContent>
          {canSaveAsDraft ? (
            <div className="mb-4 space-y-2">
              <Textarea
                value={recipientEmails}
                onChange={event => setRecipientEmails(event.target.value)}
                placeholder="user@example.com, team@office.com"
                className="min-h-24"
              />
              <p className="text-xs text-muted-foreground">
                Separate emails with commas or new lines.
              </p>
              <p className="text-sm font-medium">
                {parseEmails(recipientEmails).length} recipients
              </p>
            </div>
          ) : null}

          <div className="overflow-hidden rounded-lg border bg-white">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="px-4 py-3">Recipient</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {(campaign.campaignRecipients ?? []).map(row => (
                  <tr key={row.id} className="border-t">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                          {initials(row.recipient?.email ?? "")}
                        </div>
                        <div>{row.recipient?.email ?? "Unknown"}</div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {row.sent_at ?? row.opened_at ?? "-"}
                    </td>
                  </tr>
                ))}
                {(campaign.campaignRecipients ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-center text-muted-foreground">
                      No recipients attached yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {deleteMutation.error ||
      sendMutation.error ||
      scheduleMutation.error ||
      updateMutation.error ? (
        <p role="alert" className="text-sm text-red-600">
          {
            (
              deleteMutation.error ??
              sendMutation.error ??
              scheduleMutation.error ??
              updateMutation.error
            )?.message
          }
        </p>
      ) : null}
    </div>
  )
}
