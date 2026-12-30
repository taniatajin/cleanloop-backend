import { env } from "../src/config/env.js";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { getAuth } from "../src/config/better-auth.js";
import { AppUserModel } from "../src/modules/users/users.model.js";
import { ROLES } from "../src/shared/constants/roles.js";

async function seedAdmin() {
  await connectDatabase();
  const email = env.SEED_ADMIN_EMAIL.toLowerCase();

  let authUserId: string | undefined;
  try {
    const result = await getAuth().api.signUpEmail({
      body: {
        name: env.SEED_ADMIN_NAME,
        email,
        password: env.SEED_ADMIN_PASSWORD,
      },
    });
    authUserId = result.user.id;
    console.log(`Better Auth admin account created: ${email}`);
  } catch (error) {
    console.log("Better Auth sign-up skipped:", error instanceof Error ? error.message : error);
  }

  const existing = await AppUserModel.findOne({ email });

  if (existing) {
    existing.role = ROLES.ADMIN;
    existing.isActive = true;
    if (authUserId) existing.authUserId = authUserId;
    await existing.save();
    console.log(`app_users profile promoted to ADMIN: ${email}`);
  } else if (authUserId) {
    await AppUserModel.create({
      authUserId,
      name: env.SEED_ADMIN_NAME,
      email,
      role: ROLES.ADMIN,
      isActive: true,
    });
    console.log(`app_users admin profile created: ${email}`);
  } else {
    throw new Error(
      "Could not create admin. Sign up the email first, or delete the existing auth user and retry."
    );
  }

  await disconnectDatabase();
}

seedAdmin().catch(async (error) => {
  console.error("Admin seed failed:", error);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
