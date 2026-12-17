"use client";

import { createContext, useContext } from "react";

export type Role = "owner" | "admin" | "editor" | "reporter";

export const RoleContext = createContext<Role>("editor");
export const useRole = () => useContext(RoleContext);

// What each role is allowed to open
export const CAN = {
  matches: (r: Role) => r !== "editor",
  news: (r: Role) => r !== "reporter",
  manage: (r: Role) => r === "owner" || r === "admin", // clubs, players, competitions
  team: (r: Role) => r === "owner",
};

export const ROLE_INFO: Record<Role, string> = {
  owner: "Everything, including adding and removing people",
  admin: "Everything except managing people",
  editor: "Write and publish news",
  reporter: "Live scores and match events",
};

export function NoAccess() {
  return <p className="rounded-lg border border-line bg-surface p-6 text-ink-soft">Your role doesn&apos;t have access to this page. Ask the owner if you need it.</p>;
}
