import type { UserRole } from "@datagurukul/contracts";

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  organizationId: string | null;
  sessionId: string;
}
