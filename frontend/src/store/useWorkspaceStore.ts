import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface WorkspaceState {
  knownAccountNumbers: Record<string, string[]>
  knownReportIds: Record<string, string[]>
  activeAccountNumber: string | null
  addKnownAccountNumber: (userKey: string, accountNumber: string) => void
  removeKnownAccountNumber: (userKey: string, accountNumber: string) => void
  setActiveAccountNumber: (accountNumber: string | null) => void
  addKnownReportId: (userKey: string, reportId: string) => void
}

/**
 * Tracks user-created/queried account numbers and report IDs across the UI
 * because AccountController currently exposes GET /accounts/{accountNumber}
 * rather than a global list endpoint.
 */
export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set) => ({
      knownAccountNumbers: {},
      knownReportIds: {},
      activeAccountNumber: null,

      addKnownAccountNumber: (userKey, accountNumber) =>
        set((state) => {
          const existing = state.knownAccountNumbers[userKey] ?? []
          if (existing.includes(accountNumber)) {
            return {
              activeAccountNumber: state.activeAccountNumber ?? accountNumber,
            }
          }
          return {
            knownAccountNumbers: {
              ...state.knownAccountNumbers,
              [userKey]: [accountNumber, ...existing],
            },
            activeAccountNumber: state.activeAccountNumber ?? accountNumber,
          }
        }),

      removeKnownAccountNumber: (userKey, accountNumber) =>
        set((state) => {
          const filtered = (state.knownAccountNumbers[userKey] ?? []).filter(
            (n) => n !== accountNumber,
          )
          return {
            knownAccountNumbers: {
              ...state.knownAccountNumbers,
              [userKey]: filtered,
            },
            activeAccountNumber:
              state.activeAccountNumber === accountNumber
                ? (filtered[0] ?? null)
                : state.activeAccountNumber,
          }
        }),

      setActiveAccountNumber: (activeAccountNumber) =>
        set({ activeAccountNumber }),

      addKnownReportId: (userKey, reportId) =>
        set((state) => {
          const existing = state.knownReportIds[userKey] ?? []
          if (existing.includes(reportId)) return state
          return {
            knownReportIds: {
              ...state.knownReportIds,
              [userKey]: [reportId, ...existing],
            },
          }
        }),
    }),
    {
      name: 'aegis-workspace-refs',
    },
  ),
)
