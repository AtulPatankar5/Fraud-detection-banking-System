import { create } from 'zustand'

interface UIState {
  adminSidebarCollapsed: boolean
  customerSidebarCollapsed: boolean
  mobileNavOpen: boolean
  setAdminSidebarCollapsed: (collapsed: boolean) => void
  toggleAdminSidebarCollapsed: () => void
  setCustomerSidebarCollapsed: (collapsed: boolean) => void
  toggleCustomerSidebarCollapsed: () => void
  setMobileNavOpen: (open: boolean) => void
  toggleMobileNavOpen: () => void
}

export const useUIStore = create<UIState>()((set) => ({
  adminSidebarCollapsed: false,
  customerSidebarCollapsed: false,
  mobileNavOpen: false,
  setAdminSidebarCollapsed: (adminSidebarCollapsed) => set({ adminSidebarCollapsed }),
  toggleAdminSidebarCollapsed: () =>
    set((state) => ({ adminSidebarCollapsed: !state.adminSidebarCollapsed })),
  setCustomerSidebarCollapsed: (customerSidebarCollapsed) =>
    set({ customerSidebarCollapsed }),
  toggleCustomerSidebarCollapsed: () =>
    set((state) => ({ customerSidebarCollapsed: !state.customerSidebarCollapsed })),
  setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
  toggleMobileNavOpen: () => set((state) => ({ mobileNavOpen: !state.mobileNavOpen })),
}))
