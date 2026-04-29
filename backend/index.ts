import express, { type Response } from "express"
import cors from "cors"
import { Sequelize, type Dialect } from "sequelize"
import config from "./config.js"
import { initModels } from "./models/index.js"
import { authenticate, type AuthRequest } from "./middleware/auth.js"
import {
  RegisterSchema,
  LoginSchema,
  CreateCampaignSchema,
  UpdateCampaignSchema,
  UpdateCampaignRecipientsSchema,
  CreateRecipientSchema,
  ScheduleCampaignSchema,
  type UpdateCampaignPayload,
} from "./schemas/index.js"
import { createAuthService } from "./services/authService.js"
import { createCampaignService, type CampaignUpdateInput } from "./services/campaignService.js"
import { createRecipientService } from "./services/recipientService.js"
import type { CampaignFilterStatus } from "../types/shared.js"

const env = "development"
const db = config[env]

if (!db) {
  throw new Error(`Missing database config for environment: ${env}`)
}

const backendPort = Number(process.env.BACKEND_PORT ?? process.env.PORT ?? 3001)
const frontendOrigins = (process.env.FRONTEND_ORIGIN ?? "http://localhost:5173")
  .split(",")
  .map(origin => origin.trim())
  .filter(Boolean)

const sequelize = new Sequelize(db.database, db.username, db.password, {
  host: db.host,
  port: db.port,
  dialect: db.dialect as Dialect,
  logging: db.logging,
})

const app = express()
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || frontendOrigins.includes(origin)) {
        callback(null, true)
        return
      }

      callback(new Error(`Origin not allowed by CORS: ${origin}`))
    },
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
)
app.use(express.json())

let dbReady = false
let dbError: string | null = null

const handleError = (res: Response, error: unknown, status = 400) => {
  const message = error instanceof Error ? error.message : String(error)
  res.status(status).json({ error: message })
}

const toCampaignUpdateInput = (payload: UpdateCampaignPayload): CampaignUpdateInput => {
  const update: CampaignUpdateInput = {}

  if (payload.title !== undefined) {
    update.title = payload.title
  }

  if (payload.subject !== undefined) {
    update.subject = payload.subject
  }

  if (payload.body !== undefined) {
    update.body = payload.body
  }

  return update
}

app.get("/", (_request, response) => {
  response.json({
    message: "backend is running",
    port: backendPort,
    dbReady,
  })
})

app.get("/health", (_request, response) => {
  response.status(dbReady ? 200 : 503).json({
    status: dbReady ? "ok" : "degraded",
    dbReady,
    dbError,
  })
})

const bootstrap = async () => {
  try {
    await sequelize.authenticate()
    const models = initModels(sequelize)
    dbReady = true

    // Initialize services
    const authService = createAuthService(models.User)
    const campaignService = createCampaignService(
      models.Campaign,
      models.Recipient,
      models.CampaignRecipient,
    )
    const recipientService = createRecipientService(models.Recipient)

    // ============================================================
    // AUTH ENDPOINTS
    // ============================================================

    app.post("/auth/register", async (req, res) => {
      try {
        const payload = RegisterSchema.parse(req.body)
        const { user, token } = await authService.register(
          payload.email,
          payload.password,
          payload.name,
        )
        res.status(201).json({ user: { id: user.id, email: user.email, name: user.name }, token })
      } catch (error) {
        handleError(res, error)
      }
    })

    app.post("/auth/login", async (req, res) => {
      try {
        const payload = LoginSchema.parse(req.body)
        const { user, token } = await authService.login(payload.email, payload.password)
        res.json({ user: { id: user.id, email: user.email, name: user.name }, token })
      } catch (error) {
        handleError(res, error)
      }
    })

    // ============================================================
    // CAMPAIGN ENDPOINTS
    // ============================================================

    app.get("/campaigns", authenticate, async (req: AuthRequest, res) => {
      try {
        const pageSizeRaw = Number(req.query.page_size ?? 10)
        const pageSize = Number.isFinite(pageSizeRaw) ? pageSizeRaw : 10
        const cursor = typeof req.query.cursor === "string" ? req.query.cursor : undefined
        const statusQuery = typeof req.query.status === "string" ? req.query.status : undefined
        const status: CampaignFilterStatus | undefined =
          statusQuery &&
          (statusQuery === "all" ||
            statusQuery === "draft" ||
            statusQuery === "scheduled" ||
            statusQuery === "sending" ||
            statusQuery === "sent" ||
            statusQuery === "failed")
            ? statusQuery
            : undefined

        const paginationOptions: {
          pageSize: number
          cursor?: string
          status?: CampaignFilterStatus
        } = { pageSize }

        if (cursor) {
          paginationOptions.cursor = cursor
        }

        if (status) {
          paginationOptions.status = status
        }

        const campaigns = await campaignService.listCampaignsPaginated(
          req.userId!,
          paginationOptions,
        )
        res.json(campaigns)
      } catch (error) {
        handleError(res, error)
      }
    })

    app.post("/campaigns", authenticate, async (req: AuthRequest, res) => {
      try {
        const payload = CreateCampaignSchema.parse(req.body)
        const campaign = await campaignService.createCampaign(
          req.userId!,
          payload.title,
          payload.subject,
          payload.body,
        )
        res.status(201).json(campaign)
      } catch (error) {
        handleError(res, error)
      }
    })

    app.get("/campaigns/:id", authenticate, async (req: AuthRequest, res) => {
      try {
        const campaign = await campaignService.getCampaignById(req.params.id as string, req.userId!)
        if (!campaign) {
          res.status(404).json({ error: "Campaign not found" })
          return
        }

        const stats = await campaignService.getCampaignStats(req.params.id as string, req.userId!)

        res.json({
          ...campaign.toJSON(),
          stats,
        })
      } catch (error) {
        handleError(res, error)
      }
    })

    app.patch("/campaigns/:id", authenticate, async (req: AuthRequest, res) => {
      try {
        const payload = UpdateCampaignSchema.parse(req.body)
        const campaign = await campaignService.updateCampaign(
          req.params.id as string,
          req.userId!,
          toCampaignUpdateInput(payload),
        )
        res.json(campaign)
      } catch (error) {
        handleError(res, error)
      }
    })

    app.patch("/campaigns/:id/recipients", authenticate, async (req: AuthRequest, res) => {
      try {
        const payload = UpdateCampaignRecipientsSchema.parse(req.body)
        await campaignService.replaceCampaignRecipients(
          req.params.id as string,
          req.userId!,
          payload.emails,
        )

        const campaign = await campaignService.getCampaignById(req.params.id as string, req.userId!)
        if (!campaign) {
          res.status(404).json({ error: "Campaign not found" })
          return
        }

        res.json(campaign)
      } catch (error) {
        handleError(res, error)
      }
    })

    app.delete("/campaigns/:id", authenticate, async (req: AuthRequest, res) => {
      try {
        await campaignService.deleteCampaign(req.params.id as string, req.userId!)
        res.status(204).send()
      } catch (error) {
        handleError(res, error)
      }
    })

    app.post("/campaigns/:id/schedule", authenticate, async (req: AuthRequest, res) => {
      try {
        const payload = ScheduleCampaignSchema.parse(req.body)
        const campaign = await campaignService.scheduleCampaign(
          req.params.id as string,
          req.userId!,
          payload.scheduled_at,
        )
        res.json(campaign)
      } catch (error) {
        handleError(res, error)
      }
    })

    app.post("/campaigns/:id/send", authenticate, async (req: AuthRequest, res) => {
      try {
        const campaign = await campaignService.sendCampaign(req.params.id as string, req.userId!)
        res.json(campaign)
      } catch (error) {
        handleError(res, error)
      }
    })

    app.get("/campaigns/:id/stats", authenticate, async (req: AuthRequest, res) => {
      try {
        const stats = await campaignService.getCampaignStats(req.params.id as string, req.userId!)
        res.json(stats)
      } catch (error) {
        handleError(res, error)
      }
    })

    // ============================================================
    // RECIPIENT ENDPOINTS
    // ============================================================

    app.get("/recipients", authenticate, async (req: AuthRequest, res) => {
      try {
        const recipients = await recipientService.listRecipients()
        res.json(recipients)
      } catch (error) {
        handleError(res, error)
      }
    })

    app.post("/recipient", authenticate, async (req: AuthRequest, res) => {
      try {
        const payload = CreateRecipientSchema.parse(req.body)
        const recipient = await recipientService.createRecipient(payload.email, payload.name)
        res.status(201).json(recipient)
      } catch (error) {
        handleError(res, error)
      }
    })
  } catch (error) {
    dbError = error instanceof Error ? error.message : String(error)
    console.error(error)
  }

  app.listen(backendPort, () => {
    console.log(`Backend listening on port ${backendPort}`)
  })
}

process.on("SIGTERM", async () => {
  await sequelize.close()
  process.exit(0)
})

process.on("SIGINT", async () => {
  await sequelize.close()
  process.exit(0)
})

void bootstrap()
