// server/tests/auth.test.ts
import jwt from 'jsonwebtoken';
import { prisma } from '../src/lib/prisma.js';
import { api, as, cleanUp, signUp, TestUser } from './helpers.js';

describe('Sign-up and Sessions', () => {
  let user: TestUser;

  beforeAll(async () => {
    user = await signUp('User');
  });

  afterAll(cleanUp);

  const statusOfMe = async (token: string) => (await api.get('/api/auth/me').set(as({ ...user, token }))).status;

  it('should reject an expired token with 401', async () => {
    const expired = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET!, { expiresIn: -10 });
    expect(await statusOfMe(expired)).toBe(401);
    expect(await statusOfMe(user.token)).toBe(200);
  });

  it('should reject the token of a deleted account with 401', async () => {
    const leaver = await signUp('Leaver');
    await prisma.user.delete({ where: { id: leaver.id } });
    expect(await statusOfMe(leaver.token)).toBe(401);
  });

  it('should say what is wrong with each field of an invalid sign-up', async () => {
    const res = await api.post('/api/auth/signup').send({ name: 'A', email: 'a@example', password: 'abc' });
    expect(res.status).toBe(400);
    expect(res.body.details).toEqual([
      { path: 'email', message: 'Enter a valid email address' },
      { path: 'password', message: 'Password must have at least 6 characters' },
      { path: 'name', message: 'Name must have at least 2 characters' },
    ]);
  });
});
