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
});
