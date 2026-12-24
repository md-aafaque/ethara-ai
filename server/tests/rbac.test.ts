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

  it('should tell users their own role in each of their teams', async () => {
    const ownTeamId = await createTeam(member, 'Own team');
    const roles = async (user: TestUser) => {
      const res = await api.get('/api/teams').set(as(user));
      return Object.fromEntries(res.body.map((team: { id: string; role: string }) => [team.id, team.role]));
    };

    expect(await roles(admin)).toEqual({ [teamId]: 'ADMIN' });
    expect(await roles(member)).toEqual({ [teamId]: 'MEMBER', [ownTeamId]: 'ADMIN' });
  });
});
