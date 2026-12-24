// server/tests/rbac.test.ts
import { addMember, api, as, cleanUp, createTeam, signUp, TestUser } from './helpers.js';

describe('RBAC Enforcement', () => {
  let admin: TestUser;
  let member: TestUser;
  let teamId: string;

  beforeAll(async () => {
    [admin, member] = await Promise.all([signUp('Admin'), signUp('Member')]);
    teamId = await createTeam(admin, 'Team');
    await addMember(admin, teamId, member);
  });

  afterAll(cleanUp);

  it('should prevent a MEMBER from creating a project', async () => {
    const res = await api.post('/api/projects').set(as(member)).send({ name: 'Member Project', teamId });
    expect(res.status).toBe(403);
  });

  it('should allow an ADMIN to create a project', async () => {
    const res = await api.post('/api/projects').set(as(admin)).send({ name: 'Admin Project', teamId });
    expect(res.status).toBe(201);
  });
});
