import { test } from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import request from "supertest";
import { connection } from "../db/connection.mjs";
import { createApp } from "./app";

test("health check uses the separate test database", async (t) => {
  const db = new pg.Pool(connection("sweety_test"));
  t.after(() => db.end());
  const result = await db.query("SELECT current_database() AS name");
  assert.equal(result.rows[0].name, "sweety_test");
  await request(createApp(db))
    .get("/api/health")
    .expect(200, { status: "ready" });
});

test("Sweety integration", async (t) => {
  const db = new pg.Pool(connection("sweety_test"));
  const app = createApp(db);
  const a = request.agent(app),
    b = request.agent(app);
  const email = crypto.randomUUID() + "@example.com";
  const user = { email, name: "Sam", password: "Test-only123" };
  const date = "2024-10-15";
  const daily = "/api/reports?type=daily&date=" + date;
  const path = "/api/readings";
  const add = (slot: number, value: number, d = date) =>
    a.post(path).send({ date: d, slot, value });
  t.after(async () => {
    await db.query("DELETE FROM users WHERE email IN ($1,$2)", [
      email,
      "b" + email,
    ]);
    await db.end();
  });
  await t.test("authentication and logout", async () => {
    await a.get(daily).expect(401);
    await a.get(path).expect(401);
    await a.post("/api/auth/register").send(user).expect(200);
    const stored = await db.query(
      "SELECT password_hash FROM users WHERE email=$1",
      [email],
    );
    assert.match(stored.rows[0].password_hash, /^\$2[aby]\$/);
    await a
      .post(path)
      .set("Sec-Fetch-Site", "cross-site")
      .send({ date, slot: 1, value: 80 })
      .expect(403);
    await a.post("/api/auth/logout").send({}).expect(200);
    await a.get("/api/auth/me").expect(401);
    await a
      .post("/api/auth/register")
      .send({ ...user, email: email.toUpperCase() })
      .expect(409);
    await a
      .post("/api/auth/login")
      .send({ ...user, password: "wrong" })
      .expect(401);
    await a.post("/api/auth/login").send(user).expect(200);
    await b
      .post("/api/auth/register")
      .send({ ...user, email: "b" + email })
      .expect(200);
  });
  await t.test("invalid inputs and inclusive limits", async () => {
    for (const value of [null, "", 39, 601, 100.5])
      await a.post(path).send({ date, slot: 1, value }).expect(400);
    await add(4, 90).expect(400);
    for (const d of ["2023-02-29", "2999-01-01"])
      await add(0, 90, d).expect(400);
    await add(0, 40, "2024-09-01").expect(201);
    await add(1, 600, "2024-09-30").expect(201);
  });
  const key = path + "/" + (await add(0, 80).expect(201)).body.id;
  await t.test("ownership, duplicates and updates", async () => {
    await b.get(path + "?date=" + date).expect(200, []);
    assert.equal((await b.get(daily)).body.avg, null);
    await b
      .patch(key)
      .send({ date, slot: 1, value: 79, user_id: 1 })
      .expect(404);
    await b.delete(key).send({}).expect(404);
    assert.match((await add(0, 90).expect(409)).body.error, /Morning/);
    await add(3, 130);
    await add(1, 100);
    await add(2, 120);
    assert.match((await add(0, 90).expect(409)).body.error, /4 readings/);
    await a.patch(key).send({ date, slot: 1, value: 80 }).expect(409);
  });
  await t.test("history pagination and ownership", async () => {
    const first = (await a.get(path + "?page=1&limit=4").expect(200)).body;
    assert.equal(first.total, 6);
    assert.deepEqual(
      first.items.map((i: any) => i.slot),
      [0, 1, 2, 3],
    );
    const second = (await a.get(path + "?page=2&limit=4").expect(200)).body;
    assert.deepEqual(
      second.items.map((i: any) => i.value),
      [600, 40],
    );
    assert.deepEqual((await b.get(path + "?page=1&limit=20")).body.items, []);
    assert.equal((await a.get(path + "?page=4&limit=5")).body.total, 6);
    for (const q of ["limit=101", "page=0", "page=1.5", "limit=-1"])
      await a.get(path + "?" + q).expect(400);
  });
  await t.test("reports and calendar boundaries", async () => {
    const r = (await a.get(daily)).body;
    assert.deepEqual([r.count, r.min, r.max, r.avg], [4, 80, 130, 107.5]);
    assert.deepEqual(
      r.items.map((i: any) => i.slot),
      [0, 1, 2, 3],
    );
    await add(0, 90, "2024-10-01");
    await add(0, 90, "2024-10-16");
    assert.equal((await a.get(daily.replace("daily", "mtd"))).body.count, 5);
    const monthly = daily.replace("daily", "monthly");
    assert.equal((await a.get(monthly)).body.count, 2);
    for (const [d, end] of [
      ["2024-03-15", "2024-02-29"],
      ["2024-01-01", "2023-12-31"],
    ])
      assert.equal((await a.get(monthly.replace(date, d))).body.end, end);
    await a.patch(key).send({ date, slot: 0, value: 60 }).expect(200);
    assert.equal((await a.get(daily)).body.min, 60);
    await a.delete(key).send({}).expect(200);
    assert.equal((await a.get(daily)).body.count, 3);
  });
});
