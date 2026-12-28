import pg from 'pg'
import {readFile} from 'node:fs/promises'
import {connection} from './connection.mjs'

const client = new pg.Client(connection('sweety'))
await client.connect()
try {
  const result = await client.query("SELECT 1 FROM pg_database WHERE datname='sweety_test'")
  if (!result.rowCount) await client.query(await readFile('db/init.sql','utf8'))
  console.log('Development and test databases ready')
} finally {
  await client.end()
}
