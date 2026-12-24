// server/tests/helpers.ts
// The tests call the API against a real PostgreSQL database (DATABASE_URL) with the migrations applied.
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

export interface TestUser {
  id: string;
  email: string;
  token: string;
}

export const PASSWORD = 'test-password';
export const api = request(app);
export const as = (user: TestUser) => ({ Authorization: `Bearer ${user.token}` });

const userIds: string[] = [];
const teamIds: string[] = [];

export async function signUp(name: string): Promise<TestUser> {
  const email = `${name.toLowerCase()}-${randomUUID()}@example.com`;
  const res = await api.post('/api/auth/signup').send({ name, email, password: PASSWORD });
  expect(res.status).toBe(201);
  userIds.push(res.body.user.id);
  return { id: res.body.user.id, email, token: res.body.token };
}

export async function createTeam(admin: TestUser, name: string): Promise<string> {
  const res = await api.post('/api/teams').set(as(admin)).send({ name });
  expect(res.status).toBe(201);
  teamIds.push(res.body.id);
  return res.body.id;
}

export async function addMember(admin: TestUser, teamId: string, user: TestUser): Promise<void> {
  const res = await api.post(`/api/teams/${teamId}/members`).set(as(admin)).send({ email: user.email, role: 'MEMBER' });
  expect(res.status).toBe(201);
}

export async function createProject(admin: TestUser, teamId: string, name: string): Promise<string> {
  const res = await api.post('/api/projects').set(as(admin)).send({ name, teamId });
  expect(res.status).toBe(201);
  return res.body.id;
}

export async function createTask(
  admin: TestUser,
  task: { title: string; projectId: string; teamId: string; assigneeId?: string },
): Promise<string> {
  const res = await api.post('/api/tasks').set(as(admin)).send(task);
  expect(res.status).toBe(201);
  return res.body.id;
}

// Removes only what the tests created. Deleting a team also deletes its projects and tasks.
export async function cleanUp(): Promise<void> {
  await prisma.team.deleteMany({ where: { id: { in: teamIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.$disconnect();
}
