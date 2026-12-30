import type { Role } from "../constants/roles.js";

export type AuthUser = {
  userId: string;
  role: Role;
  profile: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    avatar?: { url: string; publicId: string };
  };
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
