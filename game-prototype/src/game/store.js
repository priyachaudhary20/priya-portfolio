import { create } from 'zustand'

export const useGame = create((set) => ({
  panelOpen: false,
  nearEntrance: false,
  hasMoved: false,
  openPanel: () => set({ panelOpen: true }),
  closePanel: () => set({ panelOpen: false }),
  setNear: (nearEntrance) => set({ nearEntrance }),
  setMoved: () => set({ hasMoved: true }),
}))
