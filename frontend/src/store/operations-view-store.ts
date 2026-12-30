import { create } from "zustand";

export type OperationsRole = "command" | "hospitality" | "transport";

type OperationsViewState = {
  activeRole: OperationsRole;
  setActiveRole: (role: OperationsRole) => void;
};

export const useOperationsViewStore = create<OperationsViewState>((set) => ({
  activeRole: "command",
  setActiveRole: (activeRole) => set({ activeRole }),
}));
