import {test} from 'node:test'
import assert from 'node:assert/strict'
import pg from 'pg'
import request from 'supertest'
import {connection} from '../db/connection.mjs'
import {createApp} from './app'

test('health check uses the separate test database', async t => {
  const db = new pg.Pool(connection('sweety_test'))
  t.after(() => db.end())
  const result = await db.query('SELECT current_database() AS name')
  assert.equal(result.rows[0].name, 'sweety_test')
  await request(createApp(db)).get('/api/health').expect(200, {status:'ready'})
})
