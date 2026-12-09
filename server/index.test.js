import request from "supertest";
import app from "./index.js";

test("Register API - valid and invalid requests", async () => {
  const created = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Test User",
      email: "newuser@college.edu",
      password: "password123",
      workspaceName: "Test Workspace",
    });
  expect(created.status).toBe(201);
  expect(created.body.token).toBeDefined();
  expect(created.body.user.email).toBe("newuser@college.edu");
  expect(created.body.user.role).toBe("Admin");

  const invalid = await request(app)
    .post("/api/auth/register")
    .send({ name: "A", email: "bad-email", password: "123" });
  expect(invalid.status).toBe(400);

  const duplicate = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Duplicate User",
      email: "demo@college.edu",
      password: "password123",
    });
  expect(duplicate.status).toBe(409);
});

test("Login API - admin username and invalid requests", async () => {
  const adminLogin = await request(app)
    .post("/api/auth/login")
    .send({ email: "admin", password: "admin123" });
  expect(adminLogin.status).toBe(200);
  expect(adminLogin.body.token).toBeDefined();
  expect(adminLogin.body.user.role).toBe("Admin");

  const invalid = await request(app)
    .post("/api/auth/login")
    .send({ email: "admin", password: "wrongpassword" });
  expect(invalid.status).toBe(401);
});

test("Dashboard API - valid and invalid requests", async () => {
  const unauth = await request(app).get("/api/tasks");
  expect(unauth.status).toBe(401);

  const login = await request(app)
    .post("/api/auth/login")
    .send({ email: "admin", password: "admin123" });
  const token = login.body.token;

  const tasks = await request(app)
    .get("/api/tasks")
    .set("Authorization", `Bearer ${token}`);
  expect(tasks.status).toBe(200);
  expect(tasks.body.tasks.length).toBe(6);

  const invalidTask = await request(app)
    .post("/api/tasks")
    .set("Authorization", `Bearer ${token}`)
    .send({ title: "ab" });
  expect(invalidTask.status).toBe(400);
});

test("Analytics API - valid and invalid requests", async () => {
  const unauth = await request(app).get("/api/analytics");
  expect(unauth.status).toBe(401);

  const login = await request(app)
    .post("/api/auth/login")
    .send({ email: "admin", password: "admin123" });
  const token = login.body.token;

  const analytics = await request(app)
    .get("/api/analytics")
    .set("Authorization", `Bearer ${token}`);
  expect(analytics.status).toBe(200);
  expect(analytics.body).toEqual({
    totalTasks: 6,
    tasksByStatus: { "To do": 2, Doing: 2, Done: 2 },
    inProgress: 2,
    highPriority: 2,
    completionRate: 33,
  });
});

test("RBAC enforcement - Admin vs Member permissions", async () => {
  const memberLogin = await request(app)
    .post("/api/auth/login")
    .send({ email: "arjun@college.edu", password: "pulseworks123" });
  const memberToken = memberLogin.body.token;

  const memberDelete = await request(app)
    .delete("/api/tasks/task-2")
    .set("Authorization", `Bearer ${memberToken}`);
  expect(memberDelete.status).toBe(403);

  const memberSettings = await request(app)
    .patch("/api/workspace")
    .set("Authorization", `Bearer ${memberToken}`)
    .send({ name: "Blocked" });
  expect(memberSettings.status).toBe(403);

  const adminLogin = await request(app)
    .post("/api/auth/login")
    .send({ email: "admin", password: "admin123" });
  const adminToken = adminLogin.body.token;

  const adminSettings = await request(app)
    .patch("/api/workspace")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ name: "PulseWorks AI Updated" });
  expect(adminSettings.status).toBe(200);
});
