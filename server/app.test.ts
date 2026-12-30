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
  const date = "2026-10-15";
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
    await add(0, 40, "2026-09-01").expect(201);
    await add(1, 600, "2026-09-30").expect(201);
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
    await add(0, 90, "2026-10-01");
    await add(0, 90, "2026-10-16");
    const mtd = (await a.get(daily.replace("daily", "mtd")).expect(200)).body;
    assert.deepEqual(
      [mtd.start, mtd.end, mtd.count, mtd.avg],
      ["2026-10-01", date, 5, 104],
    );
    const monthly = daily.replace("daily", "monthly");
    const prev = (await a.get(monthly).expect(200)).body;
    assert.deepEqual(
      [prev.start, prev.end, prev.count, prev.min, prev.max, prev.avg],
      ["2026-09-01", "2026-09-30", 2, 40, 600, 320],
    );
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
  await t.test(
    "concurrent writes allow one reading and a different owner can use the same slot",
    async () => {
      const raceDay = "2026-08-03";
      const results = await Promise.all([
        add(0, 89, raceDay),
        add(0, 89, raceDay),
      ]);
      assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
      const owner = (
        await db.query("SELECT id FROM users WHERE email=$1", [email])
      ).rows[0].id;
      await b
        .post(path)
        .send({ user_id: owner, date: raceDay, slot: 0, value: 148 })
        .expect(201);
      const report = daily.replace(date, raceDay);
      assert.equal((await a.get(report)).body.avg, 89);
      assert.equal((await b.get(report)).body.avg, 148);
    },
  );
  await t.test("empty reports, invalid ranges and rounding", async () => {
    for (const type of ["daily", "mtd", "monthly"]) {
      const r = (await b.get(daily.replace("daily", type)).expect(200)).body;
      assert.deepEqual(
        [r.count, r.avg, r.min, r.max, r.items],
        [0, null, null, null, []],
      );
    }
    await a.get(daily.replace("daily", "weekly")).expect(400);
    await a.get(daily.replace(date, "2026-02-29")).expect(400);
    assert.equal((await a.get(daily)).body.avg, 116.7);
  });
});

test("December demo preserves an existing reading and account across repeat runs", async (t) => {
  const { fillDecember } = await import("../db/december.mjs");
  const db = new pg.Pool(connection("sweety_test"));
  const email = crypto.randomUUID() + "@example.test";
  const a = request.agent(createApp(db));
  t.after(async () => {
    await db.query("DELETE FROM users WHERE email=$1", [email]);
    await db.end();
  });
  await a
    .post("/api/auth/register")
    .send({ name: "Fixture", email, password: "LocalDemo42!" })
    .expect(200);
  const existing = (
    await a
      .post("/api/readings")
      .send({ date: "2026-12-15", slot: 0, value: 150 })
      .expect(201)
  ).body;
  await assert.rejects(fillDecember(db, "unknown-" + email), /not found/);
  assert.equal(await fillDecember(db, email.toUpperCase()), 63);
  assert.equal(await fillDecember(db, email), 0);
  const report = (
    await a.get("/api/reports?type=mtd&date=2026-12-30").expect(200)
  ).body;
  assert.equal(report.count, 64);
  assert.deepEqual(report.items[0], existing);
  assert.equal(new Set(report.items.map((r: any) => r.date)).size, 16);
  assert.equal(
    (await a.get("/api/reports?type=monthly&date=2026-12-30")).body.count,
    0,
  );
});
