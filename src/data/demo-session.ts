import { isRole, type DemoRole } from "../domain/demo.ts";
import { initialSession } from "./seed.ts";

export const sessionKey = "rewear.demo.session";
type StoragePort = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type SessionSnapshot = DemoRole | null | "unavailable" | "invalid";

export function createDemoRepository(storage: () => StoragePort) {
  function read(): SessionSnapshot {
    let raw;
    try {
      raw = storage().getItem(sessionKey);
    } catch {
      return "unavailable";
    }
    if (raw === null) return initialSession.activeRole;
    try {
      const data: unknown = JSON.parse(raw);
      if (
        data &&
        typeof data === "object" &&
        "version" in data &&
        data.version === initialSession.version &&
        "activeRole" in data &&
        (data.activeRole === null || isRole(data.activeRole))
      )
        return data.activeRole;
    } catch {
      /* Treat malformed JSON like an unknown schema. */
    }
    return "invalid";
  }
  function save(role: DemoRole | null) {
    try {
      if (role === null) storage().removeItem(sessionKey);
      else
        storage().setItem(
          sessionKey,
          JSON.stringify({ ...initialSession, activeRole: role }),
        );
      return true;
    } catch {
      return false;
    }
  }
  return { read, save };
}

// Resolve storage lazily so that server rendering and restricted browsers are safe.
export const demoRepository = createDemoRepository(() => window.localStorage);
