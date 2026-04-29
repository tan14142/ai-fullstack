import { describe, it, expect, beforeAll, afterAll } from "vitest"
import { Sequelize } from "sequelize"
import { initModels, type AppModels } from "../models/index.js"
import User from "../models/user.js"
import { createCampaignService } from "../services/campaignService.js"
import { createAuthService } from "../services/authService.js"
import { createRecipientService } from "../services/recipientService.js"

// In-memory SQLite for testing
const sequelize = new Sequelize({
  dialect: "sqlite",
  storage: ":memory:",
  logging: false,
})

let models: AppModels
let campaignService: ReturnType<typeof createCampaignService>
let authService: ReturnType<typeof createAuthService>
let recipientService: ReturnType<typeof createRecipientService>
let testUser: User

const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message
  }

  return String(error)
}

beforeAll(async () => {
  models = initModels(sequelize)
  await sequelize.sync({ force: true })

  campaignService = createCampaignService(
    models.Campaign,
    models.Recipient,
    models.CampaignRecipient,
  )
  authService = createAuthService(models.User)
  recipientService = createRecipientService(models.Recipient)

  // Create a test user
  const { user } = await authService.register("test@test.com", "password123", "Test User")
  testUser = user
})

afterAll(async () => {
  await sequelize.close()
})

describe("Business Rules: Campaign Draft-Only Edits", () => {
  it("should allow editing a campaign in draft status", async () => {
    const campaign = await campaignService.createCampaign(
      testUser.id,
      "Original Title",
      "Subject",
      "Body",
    )
    expect(campaign.status).toBe("draft")

    const updated = await campaignService.updateCampaign(campaign.id, testUser.id, {
      title: "Updated Title",
    })
    expect(updated.title).toBe("Updated Title")
  })

  it("should prevent editing a campaign not in draft status", async () => {
    const campaign = await campaignService.createCampaign(testUser.id, "Title", "Subject", "Body")

    // Manually change status to scheduled (simulating scheduled campaign)
    await campaign.update({ status: "scheduled" })

    try {
      await campaignService.updateCampaign(campaign.id, testUser.id, { title: "New Title" })
      expect.fail("Should have thrown an error")
    } catch (error: unknown) {
      expect(getErrorMessage(error)).toContain("Can only edit campaigns in draft status")
    }
  })

  it("should prevent deleting a campaign not in draft status", async () => {
    const campaign = await campaignService.createCampaign(testUser.id, "Title", "Subject", "Body")
    await campaign.update({ status: "sent" })

    try {
      await campaignService.deleteCampaign(campaign.id, testUser.id)
      expect.fail("Should have thrown an error")
    } catch (error: unknown) {
      expect(getErrorMessage(error)).toContain("Can only delete campaigns in draft status")
    }
  })

  it("should allow deleting a draft campaign", async () => {
    const campaign = await campaignService.createCampaign(testUser.id, "Title", "Subject", "Body")
    expect(campaign.status).toBe("draft")

    await campaignService.deleteCampaign(campaign.id, testUser.id)

    const fetched = await campaignService.getCampaignById(campaign.id, testUser.id)
    expect(fetched).toBeNull()
  })
})

describe("Business Rules: Future scheduled_at Validation", () => {
  it("should allow scheduling a campaign with a future timestamp", async () => {
    const campaign = await campaignService.createCampaign(testUser.id, "Title", "Subject", "Body")
    const futureDate = new Date(Date.now() + 1000 * 60 * 60 * 24) // 24 hours from now

    const scheduled = await campaignService.scheduleCampaign(
      campaign.id,
      testUser.id,
      futureDate.toISOString(),
    )
    expect(scheduled.status).toBe("scheduled")
    expect(scheduled.scheduled_at).toBeDefined()
  })

  it("should prevent scheduling a campaign with a past timestamp", async () => {
    const campaign = await campaignService.createCampaign(testUser.id, "Title", "Subject", "Body")
    const pastDate = new Date(Date.now() - 1000 * 60 * 60 * 24) // 24 hours ago

    try {
      await campaignService.scheduleCampaign(campaign.id, testUser.id, pastDate.toISOString())
      expect.fail("Should have thrown an error")
    } catch (error: unknown) {
      expect(getErrorMessage(error)).toContain("must be a future timestamp")
    }
  })

  it("should prevent scheduling a campaign with current timestamp", async () => {
    const campaign = await campaignService.createCampaign(testUser.id, "Title", "Subject", "Body")
    const now = new Date().toISOString()

    try {
      await campaignService.scheduleCampaign(campaign.id, testUser.id, now)
      expect.fail("Should have thrown an error")
    } catch (error: unknown) {
      expect(getErrorMessage(error)).toContain("must be a future timestamp")
    }
  })
})

describe("Business Logic: Campaign Stats Calculation", () => {
  it("should calculate correct stats with mixed recipient statuses", async () => {
    const campaign = await campaignService.createCampaign(testUser.id, "Title", "Subject", "Body")
    const recipient1 = await recipientService.createRecipient("user1@test.com", "User 1")
    const recipient2 = await recipientService.createRecipient("user2@test.com", "User 2")
    const recipient3 = await recipientService.createRecipient("user3@test.com", "User 3")
    const recipient4 = await recipientService.createRecipient("user4@test.com", "User 4")

    // Create campaign recipients with different statuses
    await models.CampaignRecipient.create({
      campaign_id: campaign.id,
      recipient_id: recipient1.id,
      status: "sent",
      sent_at: new Date(),
    })

    await models.CampaignRecipient.create({
      campaign_id: campaign.id,
      recipient_id: recipient2.id,
      status: "sent",
      sent_at: new Date(),
    })

    await models.CampaignRecipient.create({
      campaign_id: campaign.id,
      recipient_id: recipient3.id,
      status: "failed",
      sent_at: new Date(),
    })

    await models.CampaignRecipient.create({
      campaign_id: campaign.id,
      recipient_id: recipient4.id,
      status: "opened",
      sent_at: new Date(),
    })

    const stats = await campaignService.getCampaignStats(campaign.id, testUser.id)

    expect(stats.total).toBe(4)
    expect(stats.sent).toBe(2)
    expect(stats.failed).toBe(1)
    expect(stats.opened).toBe(1)
    expect(stats.send_rate).toBe(75) // 3 out of 4 (sent + opened)
    expect(stats.open_rate).toBe(33.33) // 1 out of 3 sent (2 sent + 1 opened)
  })

  it("should return zero stats for campaign with no recipients", async () => {
    const campaign = await campaignService.createCampaign(testUser.id, "Title", "Subject", "Body")

    const stats = await campaignService.getCampaignStats(campaign.id, testUser.id)

    expect(stats.total).toBe(0)
    expect(stats.sent).toBe(0)
    expect(stats.failed).toBe(0)
    expect(stats.opened).toBe(0)
    expect(stats.open_rate).toBe(0)
    expect(stats.send_rate).toBe(0)
  })

  it("should calculate open_rate correctly when recipients are opened", async () => {
    const campaign = await campaignService.createCampaign(testUser.id, "Title", "Subject", "Body")
    const recipient1 = await recipientService.createRecipient("open1@test.com", "Open User 1")
    const recipient2 = await recipientService.createRecipient("open2@test.com", "Open User 2")

    await models.CampaignRecipient.create({
      campaign_id: campaign.id,
      recipient_id: recipient1.id,
      status: "opened",
      sent_at: new Date(),
    })

    await models.CampaignRecipient.create({
      campaign_id: campaign.id,
      recipient_id: recipient2.id,
      status: "opened",
      sent_at: new Date(),
    })

    const stats = await campaignService.getCampaignStats(campaign.id, testUser.id)

    expect(stats.total).toBe(2)
    expect(stats.opened).toBe(2)
    expect(stats.open_rate).toBe(100) // 2 out of 2 opened
    expect(stats.send_rate).toBe(100) // All marked as opened (sent + opened = 2/2)
  })
})

describe("Authentication: User Registration & Login", () => {
  it("should register a new user with hashed password", async () => {
    const { user, token } = await authService.register(
      "newuser@test.com",
      "password456",
      "New User",
    )

    expect(user.email).toBe("newuser@test.com")
    expect(user.name).toBe("New User")
    expect(user.password_hash).toBeTruthy()
    expect(user.password_hash).not.toBe("password456")
    expect(token).toBeDefined()
    expect(typeof token).toBe("string")
  })

  it("should prevent duplicate email registration", async () => {
    const email = "duplicate@test.com"
    await authService.register(email, "password123", "User 1")

    try {
      await authService.register(email, "password456", "User 2")
      expect.fail("Should have thrown an error")
    } catch (error: unknown) {
      expect(getErrorMessage(error)).toContain("User already exists")
    }
  })

  it("should login with correct credentials", async () => {
    const email = "login@test.com"
    const password = "securepass123"

    await authService.register(email, password, "Login User")
    const { user, token } = await authService.login(email, password)

    expect(user.email).toBe(email)
    expect(token).toBeDefined()
    expect(typeof token).toBe("string")
  })

  it("should reject login with incorrect password", async () => {
    const email = "wrongpass@test.com"
    await authService.register(email, "correctpass123", "Test User")

    try {
      await authService.login(email, "wrongpass456")
      expect.fail("Should have thrown an error")
    } catch (error: unknown) {
      expect(getErrorMessage(error)).toContain("Invalid credentials")
    }
  })

  it("should reject login with nonexistent email", async () => {
    try {
      await authService.login("nonexistent@test.com", "password123")
      expect.fail("Should have thrown an error")
    } catch (error: unknown) {
      expect(getErrorMessage(error)).toContain("Invalid credentials")
    }
  })
})
