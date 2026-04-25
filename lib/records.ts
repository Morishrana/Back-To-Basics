import { createHash, pbkdf2Sync, randomBytes, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { mkdir, readdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { StudyRecord } from "@/lib/types";
import { ADMIN_EMAIL } from "@/lib/admin";

type StoredUser = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  isAdmin: boolean;
  createdAt: string;
};

type Session = {
  token: string;
  userId: string;
  createdAt: string;
};

const dataDir = path.join(process.cwd(), "data");
const authDir = path.join(dataDir, "auth");
const generatedDir = path.join(dataDir, "generated");
const usersFile = path.join(authDir, "users.json");
const sessionsFile = path.join(authDir, "sessions.json");
const sessionCookie = "btb_session";

function nowIso() {
  return new Date().toISOString();
}

async function ensureDirs() {
  await mkdir(authDir, { recursive: true });
  await mkdir(generatedDir, { recursive: true });
}

async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await readFile(filePath, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJsonFile<T>(filePath: string, value: T) {
  await ensureDirs();
  await writeFile(filePath, JSON.stringify(value, null, 2), "utf8");
}

function hashPassword(password: string, salt?: string) {
  const actualSalt = salt || randomBytes(16).toString("hex");
  const digest = pbkdf2Sync(password, actualSalt, 100000, 32, "sha256").toString("hex");
  return `${actualSalt}$${digest}`;
}

function verifyPassword(password: string, stored: string) {
  const [salt, expected] = stored.split("$");
  const candidate = hashPassword(password, salt).split("$")[1];
  return timingSafeEqual(Buffer.from(candidate), Buffer.from(expected));
}

function randomId() {
  return createHash("sha256").update(randomBytes(32)).digest("hex").slice(0, 24);
}

async function getUsers() {
  return readJsonFile<StoredUser[]>(usersFile, []);
}

async function saveUsers(users: StoredUser[]) {
  await writeJsonFile(usersFile, users);
}

async function getSessions() {
  return readJsonFile<Session[]>(sessionsFile, []);
}

async function saveSessions(sessions: Session[]) {
  await writeJsonFile(sessionsFile, sessions);
}

export async function signupUser(params: {
  name?: string;
  email: string;
  password: string;
}) {
  const email = params.email.trim().toLowerCase();
  if (!email.includes("@")) {
    throw new Error("Enter a valid email address.");
  }
  if (params.password.length < 6) {
    throw new Error("Password must be at least 6 characters.");
  }

  const users = await getUsers();
  if (users.some((user) => user.email === email)) {
    throw new Error("An account with this email already exists.");
  }

  const user: StoredUser = {
    id: randomId(),
    name: (params.name || email.split("@")[0]).trim(),
    email,
    passwordHash: hashPassword(params.password),
    isAdmin: email === ADMIN_EMAIL.toLowerCase(),
    createdAt: nowIso()
  };

  users.push(user);
  await saveUsers(users);
  await createSession(user.id);

  return user;
}

export async function loginUser(email: string, password: string) {
  const normalized = email.trim().toLowerCase();
  const users = await getUsers();
  const user = users.find((item) => item.email === normalized);

  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new Error("Invalid email or password.");
  }

  await createSession(user.id);
  return user;
}

async function createSession(userId: string) {
  const sessions = await getSessions();
  const token = randomBytes(24).toString("hex");
  sessions.push({ token, userId, createdAt: nowIso() });
  await saveSessions(sessions);

  const cookieStore = await cookies();
  cookieStore.set(sessionCookie, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    maxAge: 60 * 60 * 24 * 30
  });
}

export async function logoutUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookie)?.value;
  if (token) {
    const sessions = await getSessions();
    await saveSessions(sessions.filter((session) => session.token !== token));
  }
  cookieStore.delete(sessionCookie);
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookie)?.value;
  if (!token) {
    return null;
  }

  const sessions = await getSessions();
  const session = sessions.find((item) => item.token === token);
  if (!session) {
    return null;
  }

  const users = await getUsers();
  return users.find((user) => user.id === session.userId) || null;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Login required.");
  }
  return user;
}

function recordFilePath(id: string) {
  return path.join(generatedDir, `${id}.json`);
}

type StoredRecord = StudyRecord & { userId: string };

export async function saveRecord(record: Omit<StudyRecord, "id" | "createdAt">) {
  await ensureDirs();
  const user = await requireUser();
  const stored: StoredRecord = {
    ...record,
    id: randomId(),
    createdAt: nowIso(),
    userId: user.id
  };
  await writeFile(recordFilePath(stored.id), JSON.stringify(stored, null, 2), "utf8");
  const { userId, ...clean } = stored;
  return clean;
}

export async function listRecords() {
  await ensureDirs();
  const user = await requireUser();
  const files = await readdir(generatedDir);
  const records = await Promise.all(
    files
      .filter((file) => file.endsWith(".json"))
      .map(async (file) => {
        const raw = await readFile(path.join(generatedDir, file), "utf8");
        return JSON.parse(raw) as StoredRecord;
      })
  );

  return records
    .filter((record) => record.userId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map(({ userId, ...record }) => record);
}

export async function getRecord(id: string) {
  try {
    const user = await requireUser();
    const raw = await readFile(recordFilePath(id), "utf8");
    const record = JSON.parse(raw) as StoredRecord;
    if (record.userId !== user.id) {
      return null;
    }
    const { userId, ...clean } = record;
    return clean;
  } catch {
    return null;
  }
}
