import type { Session, User } from "better-auth";

export type Context = {
  session: { user: User; session: Session } | null;
};

export function createContext(session: { user: User; session: Session } | null): Context {
  return {
    session,
  };
}
