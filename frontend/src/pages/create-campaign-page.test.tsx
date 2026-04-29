import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { CreateCampaignPage } from "./create-campaign-page"
import { api } from "../lib/api"
import { useAuthStore } from "../stores/auth-store"
import { Campaign, Recipient } from "../../../types/shared"

vi.mock("../lib/api")
vi.mock("../stores/auth-store")

const mockedApi = vi.mocked(api)
const mockedUseAuthStore = vi.mocked(useAuthStore)

describe("CreateCampaignPage", () => {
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
        <MemoryRouter>
          <CreateCampaignPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )
  }

  it("renders the form with all required fields", () => {
    setup()

    expect(screen.getByText(/New Campaign/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Campaign Name/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Email Subject/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Message Body/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/user@example.com/i)).toBeInTheDocument()
  })

  it("updates the recipient count based on comma-separated input", () => {
    setup()

    const recipientInput = screen.getByPlaceholderText(/user@example.com/i)
    fireEvent.change(recipientInput, { target: { value: "test1@a.com, test2@a.com, test3@a.com" } })

    expect(screen.getByText("test1@a.com, test2@a.com, test3@a.com")).toBeInTheDocument()
  })

  it("handles a successful 'Save as Draft' flow", async () => {
    mockedApi.createCampaign.mockResolvedValue({} as unknown as Campaign)
    mockedApi.createRecipient.mockResolvedValue({} as unknown as Recipient)

    setup()

    // Fill required fields
    fireEvent.change(screen.getByLabelText(/Campaign Name/i), { target: { value: "Draft Title" } })
    fireEvent.change(screen.getByLabelText(/Email Subject/i), {
      target: { value: "Draft Subject" },
    })
    fireEvent.change(screen.getByLabelText(/Message Body/i), { target: { value: "Draft Body" } })
    fireEvent.change(screen.getByPlaceholderText(/user@example.com/i), {
      target: { value: "user@test.com" },
    })

    const saveButton = screen.getByRole("button", { name: /save as draft/i })
    fireEvent.click(saveButton)

    await waitFor(() => {
      // 1. Campaign created
      expect(mockedApi.createCampaign).toHaveBeenCalledWith(mockToken, {
        title: "Draft Title",
        subject: "Draft Subject",
        body: "Draft Body",
      })
      // 2. Recipient created
      expect(mockedApi.createRecipient).toHaveBeenCalledWith(mockToken, {
        email: "user@test.com",
      })
      // 3. Ensure send/schedule NOT called for draft
      expect(mockedApi.sendCampaign).not.toHaveBeenCalled()
    })
  })
})
