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

test("Login API - valid and invalid requests", async () => {
  const login = await request(app)
    .post("/api/auth/login")
    .send({ email: "demo@college.edu", password: "pulseworks123" });
  expect(login.status).toBe(200);
  expect(login.body.token).toBeDefined();

  const invalid = await request(app)
    .post("/api/auth/login")
    .send({ email: "demo@college.edu", password: "wrongpassword" });
  expect(invalid.status).toBe(401);
});

test("Dashboard API - valid and invalid requests", async () => {
  const unauth = await request(app).get("/api/tasks");
  expect(unauth.status).toBe(401);

  const login = await request(app)
    .post("/api/auth/login")
    .send({ email: "demo@college.edu", password: "pulseworks123" });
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
    .send({ email: "demo@college.edu", password: "pulseworks123" });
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
