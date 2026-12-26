import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { hashPassword } from '../src/services/authService.js';

async function upsertAccount({ name, email, password, role }) {
  if (!email || !password) return null;
  const normalizedEmail = email.trim().toLowerCase();
  const passwordHash = await hashPassword(password);

  const user = await User.findOneAndUpdate(
    { email: normalizedEmail },
    {
      $set: { name: name.trim(), passwordHash, role },
      $setOnInsert: { email: normalizedEmail },
    },
    { upsert: true, new: true },
  );
  return user;
}

async function seed() {
  await connectDatabase();

  if (env.adminEmail && env.adminPassword) {
    const admin = await upsertAccount({
      name: env.adminName,
      email: env.adminEmail,
      password: env.adminPassword,
      role: 'admin',
    });
    console.log(`[seed] Admin account ready: ${admin.email} (${admin.role})`);
  } else {
    console.log('[seed] Skipped admin seed (set ADMIN_EMAIL and ADMIN_PASSWORD in .env)');
  }

  if (env.demoFanEmail && env.demoFanPassword) {
    const fan = await upsertAccount({
      name: env.demoFanName,
      email: env.demoFanEmail,
      password: env.demoFanPassword,
      role: 'fan',
    });
    console.log(`[seed] Demo fan account ready: ${fan.email} (${fan.role})`);
  }

  await disconnectDatabase();
}

seed().catch(async (err) => {
  console.error('[seed] Failed:', err.message);
  await disconnectDatabase();
  process.exit(1);
});
