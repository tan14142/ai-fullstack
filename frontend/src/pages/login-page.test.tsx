import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { LoginPage } from "./login-page"
import { api } from "../lib/api"
import { useAuthStore } from "../stores/auth-store"

vi.mock("../lib/api")
vi.mock("../stores/auth-store")

const mockedApi = vi.mocked(api)
const mockedUseAuthStore = vi.mocked(useAuthStore)

describe("LoginPage", () => {
  const mockToken = "fake-token"

  beforeEach(() => {
    vi.clearAllMocks()

    mockedUseAuthStore.mockImplementation(selector =>
      selector({ token: mockToken } as Parameters<typeof selector>[0]),
    )
  })

  const setup = () => {
    const queryClient = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    })
    return render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )
  }

  it("renders the login form correctly", () => {
    setup()
    expect(screen.getByRole("heading", { name: /sign in/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /sign in/i })).toBeInTheDocument()
  })

  it("shows an error message on failed login", async () => {
    mockedApi.login.mockRejectedValue(new Error("Invalid credentials"))

    setup()

    const submitButton = screen.getByRole("button", { name: /sign in/i })
    fireEvent.click(submitButton)

    const errorMessage = await screen.findByRole("alert")
    expect(errorMessage).toHaveTextContent("Invalid credentials")
  })
})
