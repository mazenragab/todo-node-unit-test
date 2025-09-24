const supertest = require("supertest");
const app = require("..");
const { clearDatabase } = require("../db.connection");
const api = supertest(app);

describe("lab testing:", () => {
  let token, todoId;
  const user = { email: "mazen@test.com", password: "1234", name: "Mazen" };

  beforeAll(async () => {
    await api.post("/user/signup").send(user);
    const resLogin = await api.post("/user/login").send(user);
    token = resLogin.body.data;

    const resTodo = await api
      .post("/todo")
      .set("authorization", token)
      .send({ title: "my first todo" });
    todoId = resTodo.body.data._id;
  });

  // ========== USERS ROUTES ==========
  describe("users routes:", () => {
    it("GET /user/search should respond with the correct user with the name requested", async () => {
      const res = await api.get("/user/search").query({ name: "Mazen" });

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe("Mazen");
      expect(res.body.data.email).toBe(user.email);
    });

    it("GET /user/search with invalid name should respond with status 404 and the message", async () => {
      const res = await api.get("/user/search").query({ name: "mohamed" });

      expect(res.status).toBe(404);
      expect(res.body.message).toMatch(/user not found/i);
    });
  });

  // ========== TODOS ROUTES ==========
  describe("todos routes:", () => {
    it("PATCH /todo/ with id only should respond with res status 400 and a message", async () => {
      const res = await api
        .patch(`/todo/${todoId}`)
        .set("authorization", token)
        .send({}); 

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/title is required/i);
    });

    it("PATCH /todo/ with id and title should respond with status 200 and the new todo", async () => {
      const res = await api
        .patch(`/todo/${todoId}`)
        .set("authorization", token)
        .send({ title: "updated todo" });

      expect(res.status).toBe(200);
      expect(res.body.data.title).toBe("updated todo");
    });

    it("GET /todo/user should respond with the user's all todos", async () => {
      const res = await api.get("/todo/user").set("authorization", token);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBeTrue();
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it("GET /todo/user for a user hasn't any todo, should respond with status 200 and a message", async () => {
      const testUser = { email: "test@test.com", password: "5678", name: "ahmed" };
      await api.post("/user/signup").send(testUser);
      const resLogin = await api.post("/user/login").send(testUser);
      const newToken = resLogin.body.data;

      const res = await api.get("/todo/user").set("authorization", newToken);

      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/no todos found/i);
    });
  });

  afterAll(async () => {
    await clearDatabase();
  });
});
