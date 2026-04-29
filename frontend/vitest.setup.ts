import { expect, afterEach, vi } from "vitest"
import { cleanup } from "@testing-library/react"
import * as matchers from "@testing-library/jest-dom/matchers"
import "@testing-library/jest-dom"

// Extends Vitest's expect with methods like toBeInTheDocument()
expect.extend(matchers)

// Runs a cleanup after each test case (e.g. clearing jsdom)
afterEach(() => {
  cleanup()
})

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false, // Default to desktop/wide view
    media: query,
    onchange: null,
    addListener: vi.fn(), // Deprecated but still used by some libs
    removeListener: vi.fn(), // Deprecated but still used by some libs
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})
