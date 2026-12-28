import express from 'express'
import type {Pool} from 'pg'

export function createApp(db: Pool) {
  const app = express()
  app.use(express.json())
  app.get('/api/health', async (_req, res) => {
    try {
      await db.query('SELECT 1')
      res.json({status:'ready'})
    } catch {
      res.status(503).json({status:'unavailable'})
    }
  })
  return app
}
