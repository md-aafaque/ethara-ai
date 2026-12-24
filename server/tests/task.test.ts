// server/tests/task.test.ts
import { addMember, api, as, cleanUp, createProject, createTask, createTeam, signUp, TestUser } from './helpers.js';

describe('Task Lifecycle Rules', () => {
  let admin: TestUser;
  let member: TestUser;
  let teamId: string;
  let projectId: string;

  beforeAll(async () => {
    [admin, member] = await Promise.all([signUp('Admin'), signUp('Member')]);
    teamId = await createTeam(admin, 'Team');
    await addMember(admin, teamId, member);
    projectId = await createProject(admin, teamId, 'Project');
  });

  afterAll(cleanUp);

  it('should reject task creation with a past due date', async () => {
    const task = { title: 'Late task', projectId, teamId, dueDate: '2020-01-01T00:00:00.000Z' };
    const res = await api.post('/api/tasks').set(as(admin)).send(task);
    expect(res.status).toBe(400);
  });

  it('should reject a title that is too short', async () => {
    const res = await api.post('/api/tasks').set(as(admin)).send({ title: 'ab', projectId, teamId });
    expect(res.status).toBe(400);
  });

  it('should restrict Members to status-only updates on assigned tasks', async () => {
    const taskId = await createTask(admin, { title: 'Assigned task', projectId, teamId, assigneeId: member.id });

    const rename = await api.patch(`/api/tasks/${taskId}`).set(as(member)).send({ title: 'New Title' });
    expect(rename.status).toBe(403);

    const finish = await api.patch(`/api/tasks/${taskId}`).set(as(member)).send({ status: 'DONE' });
    expect(finish.status).toBe(200);
    expect(finish.body).toMatchObject({ title: 'Assigned task', status: 'DONE' });
  });
});
