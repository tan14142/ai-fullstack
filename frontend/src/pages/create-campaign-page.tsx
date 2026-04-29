import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ChevronLeft } from "lucide-react"
import { api } from "../lib/api"
import { useAuthStore } from "../stores/auth-store"
import { Button } from "../components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"
import { Textarea } from "../components/ui/textarea"
import { localDateTimeInputToIsoInstant } from "../lib/utils"

function parseEmails(value: string): string[] {
  return value
    .split(",")
    .map(entry => entry.trim())
    .filter(Boolean)
}

export function CreateCampaignPage() {
  const navigate = useNavigate()
  const token = useAuthStore(state => state.token)
  const queryClient = useQueryClient()

  const [title, setTitle] = useState("")
  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const [recipientEmails, setRecipientEmails] = useState("")
  const [scheduledAt, setScheduledAt] = useState("")
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const emailCount = useMemo(() => parseEmails(recipientEmails).length, [recipientEmails])

  const createMutation = useMutation({
    mutationFn: async (action: "draft" | "schedule" | "send") => {
      if (!token) {
        throw new Error("Missing auth token")
      }

      const campaign = await api.createCampaign(token, { title, subject, body })
      const emails = parseEmails(recipientEmails)

      await Promise.all(
        emails.map(email =>
          api.createRecipient(token, {
            email,
          }),
        ),
      )

      if (action === "schedule") {
        if (!scheduledAt) {
          throw new Error("Choose a schedule timestamp")
        }

        await api.scheduleCampaign(token, campaign.id, localDateTimeInputToIsoInstant(scheduledAt))
      }

      if (action === "send") {
        await api.sendCampaign(token, campaign.id)
      }

      return campaign.id
    },
    onSuccess: async campaignId => {
      await queryClient.invalidateQueries({ queryKey: ["campaigns"] })
      navigate(`/campaigns/${campaignId}`)
    },
    onError: error => {
      setErrorMessage(error.message)
    },
  })

  const getLocalISOString = (date: Date = new Date()) => {
    const offset = date.getTimezoneOffset() * 60000
    return new Date(date.getTime() - offset).toISOString().slice(0, 16)
  }

  const minDate = useMemo(() => getLocalISOString(), [])

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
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
          <h1 className="text-4xl font-bold text-primary">New Campaign</h1>
        </div>
        <p className="text-muted-foreground">Define your campaign details and messaging below.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader>
            <CardTitle>Campaign Content</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="campaign-title">Campaign Name</Label>
              <Input
                id="campaign-title"
                value={title}
                onChange={event => setTitle(event.target.value)}
                placeholder="e.g., Summer Product Launch 2024"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="campaign-subject">Email Subject</Label>
              <Input
                id="campaign-subject"
                value={subject}
                onChange={event => setSubject(event.target.value)}
                placeholder="What will your audience see?"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="campaign-body">Message Body</Label>
              <Textarea
                id="campaign-body"
                value={body}
                onChange={event => setBody(event.target.value)}
                placeholder="Craft your message here..."
                className="min-h-56"
                required
              />
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recipients</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Textarea
                value={recipientEmails}
                onChange={event => setRecipientEmails(event.target.value)}
                placeholder="user@example.com, team@office.com"
                className="min-h-24"
              />
              <p className="text-xs text-muted-foreground">
                Separate multiple addresses with commas.
              </p>
              <p className="text-sm font-medium">{emailCount} selected</p>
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
        </div>
      </div>

      {errorMessage ? (
        <p role="alert" className="text-sm text-red-600">
          {errorMessage}
        </p>
      ) : null}

      <div className="fixed bottom-0 left-0 right-0 border-t bg-white p-4 lg:static lg:border-0 lg:bg-transparent lg:p-0">
        <div className="mx-auto flex max-w-6xl gap-3 lg:justify-end">
          <Button
            variant="outline"
            onClick={() => createMutation.mutate("draft")}
            disabled={createMutation.isPending || !title || !subject || !body}>
            Save as Draft
          </Button>
          <Button
            variant="secondary"
            onClick={() => createMutation.mutate("schedule")}
            disabled={createMutation.isPending || !title || !subject || !body}>
            Schedule
          </Button>
          <Button
            onClick={() => createMutation.mutate("send")}
            disabled={createMutation.isPending || !title || !subject || !body}>
            Send Now
          </Button>
        </div>
      </div>
    </div>
  )
}
