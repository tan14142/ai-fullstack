import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { CampaignsPage } from "./campaigns-page"
import { api } from "../lib/api"
import { useAuthStore } from "../stores/auth-store"
import { useUiStore } from "../stores/ui-store"

vi.mock("../lib/api")
vi.mock("../stores/auth-store")
vi.mock("../stores/ui-store")

const mockedApi = vi.mocked(api)
const mockedUseAuthStore = vi.mocked(useAuthStore)
const mockedUseUiStore = vi.mocked(useUiStore)

describe("CampaignsPage", () => {
  const mockToken = "fake-token"

  beforeEach(() => {
    vi.clearAllMocks()

    mockedUseAuthStore.mockImplementation(selector =>
      selector({ token: mockToken } as Parameters<typeof selector>[0]),
    )

    mockedUseUiStore.mockImplementation(selector =>
      selector({
        statusFilter: "all",
        setStatusFilter: vi.fn(),
        mobileMenuOpen: false,
        setMobileMenuOpen: vi.fn(),
      } as Parameters<typeof selector>[0]),
    )
  })

  const setup = () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    return render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <CampaignsPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )
  }

  it("renders a list of campaigns", async () => {
    mockedApi.getCampaigns.mockResolvedValue({
      items: [
        {
          id: "1",
          title: "Newsletter #1",
          status: "sent",
          subject: "Weekly Update",
          body: "Content",
          createdAt: "2024-01-01T10:00:00Z",
          updatedAt: "2024-01-01T10:00:00Z",
          scheduled_at: null,
          sent_at: "2024-01-02T10:00:00Z",
          user_id: "user-123",
        },
      ],
      next_cursor: null,
    })

    setup()

    const campaignTitle = await screen.findAllByText("Newsletter #1")
    expect(campaignTitle.length).toBeGreaterThan(0)

    const statusBadge = await screen.findAllByText("sent")
    expect(statusBadge.length).toBeGreaterThan(0)
  })

  it("triggers the UI store filter update", async () => {
    const setStatusFilter = vi.fn()

    mockedUseUiStore.mockImplementation(selector =>
      selector({
        statusFilter: "all",
        setStatusFilter,
        mobileMenuOpen: false,
        setMobileMenuOpen: vi.fn(),
      } as Parameters<typeof selector>[0]),
    )

    mockedApi.getCampaigns.mockResolvedValue({ items: [], next_cursor: null })

    setup()

    const draftFilterBtn = screen.getByRole("button", { name: /draft/i })
    fireEvent.click(draftFilterBtn)

    expect(setStatusFilter).toHaveBeenCalledWith("draft")
  })
})
