import { create } from "zustand"
import type { StatusFilter } from "../lib/campaign"

type UiState = {
  statusFilter: StatusFilter
  mobileMenuOpen: boolean
  setStatusFilter: (status: StatusFilter) => void
  setMobileMenuOpen: (open: boolean) => void
}

export const useUiStore = create<UiState>(set => ({
  statusFilter: "all",
  mobileMenuOpen: false,
  setStatusFilter: status => set({ statusFilter: status }),
  setMobileMenuOpen: open => set({ mobileMenuOpen: open }),
}))
