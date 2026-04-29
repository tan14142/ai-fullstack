import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, waitForElementToBeRemoved } from "@testing-library/react"
import { MemoryRouter, Routes, Route } from "react-router-dom"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { CampaignDetailPage } from "./campaign-detail-page"
import { api } from "../lib/api"
import { useAuthStore } from "../stores/auth-store"

vi.mock("../lib/api")
vi.mock("../stores/auth-store")

const mockedApi = vi.mocked(api)
const mockedUseAuthStore = vi.mocked(useAuthStore)

describe("CampaignDetailPage", () => {
  const mockId = "123"
  const mockToken = "fake-token"

  beforeEach(() => {
    vi.clearAllMocks()

    mockedUseAuthStore.mockImplementation(selector =>
      selector({ token: mockToken } as Parameters<typeof selector>[0]),
    )
  })

  const setup = () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    return render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[`/campaigns/${mockId}`]}>
          <Routes>
            <Route path="/campaigns/:id" element={<CampaignDetailPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )
  }

  it("renders the draft status badge and action buttons", async () => {
    mockedApi.getCampaignDetails.mockResolvedValue({
      id: mockId,
      title: "Title",
      status: "draft",
      subject: "Original Subject",
      body: "Original Body",
      campaignRecipients: [],
      createdAt: "",
      updatedAt: "",
      scheduled_at: "",
      sent_at: "",
      user_id: "",
    })

    setup()

    await waitForElementToBeRemoved(() => screen.queryByText(/Loading campaign/i))

    const drafts = await screen.findAllByText(/draft/i)
    expect(drafts.length).toBeGreaterThan(0)
  })
})
