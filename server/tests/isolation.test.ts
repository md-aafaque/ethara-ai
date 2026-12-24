// server/tests/isolation.test.ts
import { addMember, api, as, cleanUp, createProject, createTask, createTeam, PASSWORD, signUp, TestUser } from './helpers.js';

const ids = (items: { id: string }[]) => items.map((item) => item.id);

// The outsider is an ADMIN of their own team: a role in one team must not count in another.
describe('Data Access Isolation', () => {
  let admin: TestUser;
  let outsider: TestUser;
  let teamId: string;
  let projectId: string;
  let taskId: string;
  let otherTeamId: string;
  let otherProjectId: string;
  let otherTaskId: string;

  const listTasks = (user: TestUser, team: string) => api.get(`/api/tasks?teamId=${team}`).set(as(user));

  beforeAll(async () => {
    [admin, outsider] = await Promise.all([signUp('Admin'), signUp('Outsider')]);

    teamId = await createTeam(admin, 'Team');
    projectId = await createProject(admin, teamId, 'Project');
    taskId = await createTask(admin, { title: 'Team task', projectId, teamId });

    otherTeamId = await createTeam(outsider, 'Other team');
    otherProjectId = await createProject(outsider, otherTeamId, 'Other project');
    otherTaskId = await createTask(outsider, { title: 'Other task', projectId: otherProjectId, teamId: otherTeamId });
  });

  afterAll(cleanUp);

  it('should prevent user from accessing tasks in a team they do not belong to', async () => {
    const res = await listTasks(outsider, teamId);
    expect(res.status).toBe(403);
  });

  it('should list only the checked team\'s tasks when the body and the query name different teams', async () => {
    const res = await listTasks(outsider, teamId).send({ teamId: otherTeamId });
    expect(ids(res.body)).toEqual([otherTaskId]);
  });

  it('should list only the checked team\'s tasks when the query names no team', async () => {
    const res = await api.get('/api/tasks').set(as(outsider)).send({ teamId: otherTeamId });
    expect(ids(res.body)).toEqual([otherTaskId]);
  });

  it('should list only the checked team\'s projects when the body and the query name different teams', async () => {
    const res = await api.get(`/api/projects?teamId=${teamId}`).set(as(outsider)).send({ teamId: otherTeamId });
    expect(ids(res.body)).toEqual([otherProjectId]);
  });

  it('should prevent user from reading another team\'s project', async () => {
    const res = await api.get(`/api/projects/projects/${projectId}?teamId=${otherTeamId}`).set(as(outsider));
    expect(res.status).toBe(404);
  });

  it('should prevent user from adding a task to another team\'s project', async () => {
    const res = await api.post('/api/tasks').set(as(outsider)).send({ title: 'Planted task', projectId, teamId: otherTeamId });
    expect(res.status).toBe(400);
    expect(ids((await listTasks(admin, teamId)).body)).toEqual([taskId]);
  });

  it('should prevent user from moving a task into another team\'s project', async () => {
    await api.patch(`/api/tasks/${otherTaskId}`).set(as(outsider)).send({ title: 'Other task', projectId });
    expect(ids((await listTasks(admin, teamId)).body)).toEqual([taskId]);
  });

  it('should prevent user from deleting another team\'s task', async () => {
    const res = await api.delete(`/api/tasks/${taskId}?teamId=${otherTeamId}`).set(as(outsider));
    expect(res.status).toBe(404);
    expect(ids((await listTasks(admin, teamId)).body)).toEqual([taskId]);
  });

  it('should prevent user from assigning a task to someone outside the team', async () => {
    const taskInTeam = await createTask(outsider, { title: 'Unassigned task', projectId: otherProjectId, teamId: otherTeamId });
    const res = await api.patch(`/api/tasks/${taskInTeam}`).set(as(outsider)).send({ assigneeId: admin.id });
    expect(res.status).toBe(400);
  });

  it('should prevent user from changing the assignee\'s account through a task update', async () => {
    const victim = await signUp('Victim');
    const team = await createTeam(outsider, 'Trap team');
    const project = await createProject(outsider, team, 'Trap project');
    await addMember(outsider, team, victim);
    const task = await createTask(outsider, { title: 'Trap task', projectId: project, teamId: team, assigneeId: victim.id });

    await api.patch(`/api/tasks/${task}`).set(as(outsider)).send({ assignee: { update: { password: 'not-a-hash' } } });

    const login = await api.post('/api/auth/login').send({ email: victim.email, password: PASSWORD });
    expect(login.status).toBe(200);
  });

  it('should hide a team\'s tasks from a member who was removed', async () => {
    const leaver = await signUp('Leaver');
    const team = await createTeam(admin, 'Former team');
    const project = await createProject(admin, team, 'Former project');
    await createTeam(leaver, 'Own team');
    await addMember(admin, team, leaver);
    await createTask(admin, { title: 'Old task', projectId: project, teamId: team, assigneeId: leaver.id });

    const removal = await api.delete(`/api/teams/${team}/members/${leaver.id}`).set(as(admin));
    expect(removal.status).toBe(204);

    const dashboard = await api.get('/api/dashboard').set(as(leaver));
    expect(dashboard.body.myTasks).toEqual([]);
  });
});
