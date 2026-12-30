import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import { env } from "./env.js";
import { getNativeClient, getNativeDb } from "./database.js";
import { AppUserModel } from "../modules/users/users.model.js";
import { ROLES } from "../shared/constants/roles.js";

export type AuthInstance = ReturnType<typeof createAuth>;

function createAuth() {
  const trustedOrigins = env.BETTER_AUTH_TRUSTED_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  return betterAuth({
    appName: env.APP_NAME,
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    basePath: env.BETTER_AUTH_BASE_PATH,
    trustedOrigins,
    database: mongodbAdapter(getNativeDb(), { client: getNativeClient() }),
    emailAndPassword: { enabled: true, minPasswordLength: 8 },
    socialProviders:
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: env.GOOGLE_CLIENT_ID,
              clientSecret: env.GOOGLE_CLIENT_SECRET,
            },
          }
        : {},
    plugins: [jwt()],
    advanced: {
      // Frontend and backend are on different Vercel subdomains (cross-site),
      // so the session cookie must be sent on cross-origin fetch requests.
      defaultCookieAttributes:
        env.NODE_ENV === "production" ? { sameSite: "none", secure: true } : {},
    },
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            const existing = await AppUserModel.findOne({ authUserId: user.id });
            if (existing) return;
            await AppUserModel.create({
              authUserId: user.id,
              name: user.name || user.email,
              email: String(user.email).toLowerCase(),
              role: ROLES.CUSTOMER,
              isActive: true,
            });
          },
        },
      },
    },
  });
}

let instance: AuthInstance | null = null;

export function getAuth(): AuthInstance {
  if (!instance) instance = createAuth();
  return instance;
}
