export const roles = ["buyer", "partner", "admin"] as const;
export type DemoRole = (typeof roles)[number];
export type DemoSession = { version: 1; activeRole: DemoRole | null };

export function isRole(value: unknown): value is DemoRole {
  return roles.some((role) => role === value);
}
