import { Sequelize, type Dialect } from "sequelize"
import config from "../config.js"
import { initModels } from "../models/index.js"
import type Campaign from "../models/campaign.js"
import type CampaignRecipient from "../models/campaign-recipient.js"
import type Recipient from "../models/recipient.js"
import { createAuthService } from "../services/authService.js"
import type { AuthService } from "../services/authService.js"
import { createCampaignService } from "../services/campaignService.js"
import type { CampaignService } from "../services/campaignService.js"
import { createRecipientService } from "../services/recipientService.js"
import type { RecipientService } from "../services/recipientService.js"
import type { CampaignRecipientStatus, CampaignStatus } from "../../types/shared.js"

const FIRST_NAMES = [
  "Alice",
  "Bob",
  "Carol",
  "David",
  "Eve",
  "Frank",
  "Grace",
  "Hank",
  "Iris",
  "Jack",
]
const LAST_NAMES = [
  "Smith",
  "Jones",
  "Williams",
  "Brown",
  "Taylor",
  "Davies",
  "Evans",
  "Wilson",
  "Thomas",
  "Roberts",
]

interface CampaignTemplate {
  title: string
  subject: string
  body: string
  status: CampaignStatus
  scheduled_at?: Date
  sent_at?: Date
}

type CampaignRecipientSeedInput = {
  campaign_id: string
  recipient_id: string
  status: CampaignRecipientStatus
  sent_at: Date | null
  opened_at: Date | null
}

const RECIPIENTS_PER_CAMPAIGN = 12

const past = (daysAgo: number) => {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  return d
}

const future = (daysAhead: number) => {
  const d = new Date()
  d.setDate(d.getDate() + daysAhead)
  return d
}

const offsetDate = (base: Date, minutes: number) => {
  const d = new Date(base)
  d.setMinutes(d.getMinutes() + minutes)
  return d
}

const buildCampaignRecipientRows = (
  campaign: Campaign,
  recipients: Recipient[],
  campaignIndex: number,
): CampaignRecipientSeedInput[] => {
  const selectedRecipients = Array.from({ length: RECIPIENTS_PER_CAMPAIGN }, (_, index) => {
    const recipientIndex = (campaignIndex * RECIPIENTS_PER_CAMPAIGN + index) % recipients.length
    return recipients[recipientIndex]
  }).filter((recipient): recipient is Recipient => Boolean(recipient))

  return selectedRecipients.map((recipient, index) => {
    if (campaign.status === "sent") {
      const baseSentAt = campaign.sent_at ? new Date(campaign.sent_at) : past(1)

      if (index % 5 === 0) {
        const sentAt = offsetDate(baseSentAt, index)
        return {
          campaign_id: campaign.id,
          recipient_id: recipient.id,
          status: "opened",
          sent_at: sentAt,
          opened_at: offsetDate(sentAt, 30),
        }
      }

      if (index % 4 === 0) {
        return {
          campaign_id: campaign.id,
          recipient_id: recipient.id,
          status: "failed",
          sent_at: offsetDate(baseSentAt, index),
          opened_at: null,
        }
      }

      return {
        campaign_id: campaign.id,
        recipient_id: recipient.id,
        status: "sent",
        sent_at: offsetDate(baseSentAt, index),
        opened_at: null,
      }
    }

    return {
      campaign_id: campaign.id,
      recipient_id: recipient.id,
      status: "pending",
      sent_at: null,
      opened_at: null,
    }
  })
}

const buildTemplates = (): CampaignTemplate[] => [
  // --- DRAFT campaigns ---
  {
    title: "Welcome Series",
    subject: "Welcome to our platform!",
    body: "Hi there! We're thrilled to have you. Get started by exploring your dashboard.",
    status: "draft",
  },
  {
    title: "Product Launch Teaser",
    subject: "Something big is coming…",
    body: "We're working on something exciting. Stay tuned for our big reveal next week.",
    status: "draft",
  },
  {
    title: "Re-engagement Campaign",
    subject: "We miss you — come back!",
    body: "It's been a while since we last heard from you. Here's what you've been missing.",
    status: "draft",
  },
  {
    title: "Customer Survey",
    subject: "Share your feedback with us",
    body: "Your opinion matters. Please take 2 minutes to fill out our short survey.",
    status: "draft",
  },
  {
    title: "Referral Program",
    subject: "Earn rewards by sharing",
    body: "Refer a friend and earn credits for every successful signup. Share your link today!",
    status: "draft",
  },
  {
    title: "Abandoned Cart Reminder",
    subject: "You left something behind",
    body: "Don't forget! You have items waiting in your cart. Complete your purchase now.",
    status: "draft",
  },
  {
    title: "Feature Highlight: Reporting",
    subject: "Unlock insights with reporting",
    body: "Our new reporting module gives you full visibility into campaign performance.",
    status: "draft",
  },
  {
    title: "Free Trial Expiry",
    subject: "Your trial ends in 3 days",
    body: "Your free trial is almost over. Upgrade now to keep your data and features.",
    status: "draft",
  },
  {
    title: "Partnership Announcement",
    subject: "Exciting news: we've partnered with XYZ",
    body: "We've teamed up with XYZ Corp to bring you even more value. Read the full story.",
    status: "draft",
  },
  {
    title: "Case Study: Acme Corp",
    subject: "See how Acme doubled their ROI",
    body: "Read how Acme Corp used our platform to double their email ROI in just 90 days.",
    status: "draft",
  },
  {
    title: "Security Update Notice",
    subject: "Important: security improvements",
    body: "We've made important security improvements to your account. Review the details.",
    status: "draft",
  },
  {
    title: "New Integration: Slack",
    subject: "Connect your Slack workspace",
    body: "You can now receive campaign alerts directly in Slack. Set it up in minutes.",
    status: "draft",
  },
  {
    title: "Tips & Best Practices",
    subject: "5 email marketing tips that work",
    body: "Our team compiled the top 5 tips that consistently improve open and click rates.",
    status: "draft",
  },
  {
    title: "Year in Review",
    subject: "What we achieved together in 2025",
    body: "Take a look back at the milestones we hit and what's coming in the year ahead.",
    status: "draft",
  },
  {
    title: "Invite to Beta Program",
    subject: "You're invited to try our beta",
    body: "We're opening our beta program to select users. Would you like early access?",
    status: "draft",
  },
  {
    title: "Educational Series #1",
    subject: "Email 101: building your list",
    body: "In the first of our educational series, we cover the basics of list building.",
    status: "draft",
  },
  {
    title: "Educational Series #2",
    subject: "Email 102: writing subject lines",
    body: "Subject lines can make or break your open rate. Here's how to write great ones.",
    status: "draft",
  },
  {
    title: "Educational Series #3",
    subject: "Email 103: segmentation basics",
    body: "Segmenting your audience leads to higher engagement. Learn how to get started.",
    status: "draft",
  },
  {
    title: "Holiday Gift Guide",
    subject: "Our top picks for the holiday season",
    body: "Looking for gift ideas? We've curated a selection just for your audience.",
    status: "draft",
  },
  {
    title: "Black Friday Preview",
    subject: "Early access to our Black Friday deals",
    body: "As a valued subscriber, you get first access to our biggest deals of the year.",
    status: "draft",
  },
  {
    title: "Webinar Follow-up",
    subject: "Thanks for attending!",
    body: "Thank you for joining our webinar. Here's a link to the recording and slides.",
    status: "draft",
  },
  {
    title: "Account Milestone",
    subject: "You've hit 1,000 subscribers!",
    body: "Congratulations! You've reached 1,000 subscribers. Here's a badge to celebrate.",
    status: "draft",
  },
  {
    title: "New Blog Post",
    subject: "New post: how to reduce churn",
    body: "Our latest blog post covers proven strategies for reducing customer churn.",
    status: "draft",
  },
  {
    title: "App Update v3.0",
    subject: "Version 3.0 is here",
    body: "We've shipped a major update with a redesigned UI, faster performance, and more.",
    status: "draft",
  },
  {
    title: "Team Introduction",
    subject: "Meet the team behind the product",
    body: "Get to know the people who build and maintain the platform you use every day.",
    status: "draft",
  },
  {
    title: "Pricing Update Notice",
    subject: "Upcoming changes to our pricing",
    body: "We're updating our pricing plans on June 1st. Your current plan is grandfathered.",
    status: "draft",
  },
  {
    title: "Loyalty Reward",
    subject: "A thank-you gift for being loyal",
    body: "You've been with us for a year! Here's a discount code as a thank-you.",
    status: "draft",
  },
  {
    title: "Social Proof Campaign",
    subject: "Join 50,000+ happy users",
    body: "Over 50,000 marketers trust our platform. Read their stories and join them.",
    status: "draft",
  },
  {
    title: "Downtime Apology",
    subject: "We're sorry for the disruption",
    body: "We experienced a service outage earlier. We're fully restored and here's what happened.",
    status: "draft",
  },
  {
    title: "Content Roundup",
    subject: "Top reads from this week",
    body: "Here's a curated list of the best articles, guides, and videos from this week.",
    status: "draft",
  },

  // --- SCHEDULED campaigns ---
  {
    title: "Monthly Newsletter – May",
    subject: "What's new in May",
    body: "This month we're announcing new features, sharing community highlights, and more.",
    status: "scheduled",
    scheduled_at: future(5),
  },
  {
    title: "Spring Sale Announcement",
    subject: "Spring savings start now",
    body: "Enjoy up to 40% off selected plans this spring. Offer valid for 7 days only.",
    status: "scheduled",
    scheduled_at: future(3),
  },
  {
    title: "Product Demo Invite",
    subject: "Join our live product demo",
    body: "Register for our upcoming live demo and see what's new in version 3.0.",
    status: "scheduled",
    scheduled_at: future(7),
  },
  {
    title: "Drip Campaign #1",
    subject: "Day 1: Getting started",
    body: "Welcome! Here's everything you need to know to get started on day one.",
    status: "scheduled",
    scheduled_at: future(1),
  },
  {
    title: "Drip Campaign #2",
    subject: "Day 3: Your first campaign",
    body: "By now you should have your account set up. Let's create your first campaign.",
    status: "scheduled",
    scheduled_at: future(3),
  },
  {
    title: "Drip Campaign #3",
    subject: "Day 7: Analyse your results",
    body: "One week in! Let's look at your campaign stats and see how you're doing.",
    status: "scheduled",
    scheduled_at: future(7),
  },
  {
    title: "Upcoming Maintenance",
    subject: "Scheduled maintenance on Saturday",
    body: "We'll be performing maintenance from 2–4 AM UTC on Saturday. No action needed.",
    status: "scheduled",
    scheduled_at: future(4),
  },
  {
    title: "Flash Sale – 24 hrs",
    subject: "24-hour flash sale starts soon",
    body: "In less than 24 hours, our biggest flash sale of the quarter begins. Be ready.",
    status: "scheduled",
    scheduled_at: future(1),
  },
  {
    title: "End of Quarter Review",
    subject: "Q2 summary: key metrics",
    body: "Q2 is wrapping up. Here's a summary of your key performance metrics.",
    status: "scheduled",
    scheduled_at: future(6),
  },
  {
    title: "Conference Recap",
    subject: "Highlights from MktgConf 2026",
    body: "We attended MktgConf 2026 and captured the best moments. Here's the recap.",
    status: "scheduled",
    scheduled_at: future(2),
  },
  {
    title: "Early Bird Offer",
    subject: "Early bird pricing ends Friday",
    body: "Lock in our lowest price before Friday midnight. Early bird spots are limited.",
    status: "scheduled",
    scheduled_at: future(5),
  },
  {
    title: "Podcast Launch",
    subject: "Our new podcast is live!",
    body: "We just launched a new podcast. Episode 1 is all about growth marketing.",
    status: "scheduled",
    scheduled_at: future(8),
  },
  {
    title: "Community Spotlight",
    subject: "Spotlight: featured member of the month",
    body: "Each month we highlight a community member making waves. This month: meet Jamie.",
    status: "scheduled",
    scheduled_at: future(10),
  },
  {
    title: "Win-back Campaign",
    subject: "Here's 30% off to win you back",
    body: "We noticed you haven't used the platform in a while. Here's 30% off to return.",
    status: "scheduled",
    scheduled_at: future(2),
  },
  {
    title: "New Resource: Playbook",
    subject: "Free download: email marketing playbook",
    body: "Download our free 50-page playbook and start improving your campaigns today.",
    status: "scheduled",
    scheduled_at: future(9),
  },
  {
    title: "Monthly Digest – May",
    subject: "Your monthly digest is ready",
    body: "Here's a summary of everything that happened in your account this month.",
    status: "scheduled",
    scheduled_at: future(4),
  },
  {
    title: "Q3 Roadmap Preview",
    subject: "Sneak peek: what's coming in Q3",
    body: "We're sharing our Q3 roadmap early. Here's what we're building next.",
    status: "scheduled",
    scheduled_at: future(12),
  },
  {
    title: "Live Chat Launch",
    subject: "Introducing in-app live chat support",
    body: "You can now reach our support team directly from the app via live chat.",
    status: "scheduled",
    scheduled_at: future(6),
  },
  {
    title: "Feedback Request",
    subject: "How are we doing?",
    body: "We'd love your feedback on your experience so far. It takes less than a minute.",
    status: "scheduled",
    scheduled_at: future(3),
  },
  {
    title: "Exclusive Webinar",
    subject: "Members-only webinar: advanced tactics",
    body: "Reserved for subscribers only — join our advanced email marketing webinar.",
    status: "scheduled",
    scheduled_at: future(14),
  },

  // --- SENT campaigns ---
  {
    title: "January Newsletter",
    subject: "Happy New Year from the team",
    body: "Wishing you a successful 2026! Here's what we have planned for the year ahead.",
    status: "sent",
    sent_at: past(90),
  },
  {
    title: "February Roundup",
    subject: "February highlights and updates",
    body: "A quick recap of everything that shipped in February.",
    status: "sent",
    sent_at: past(75),
  },
  {
    title: "March Feature Drop",
    subject: "What's new in March",
    body: "March was a big month for us. Here's everything we shipped.",
    status: "sent",
    sent_at: past(60),
  },
  {
    title: "Q1 Performance Report",
    subject: "Your Q1 stats are ready",
    body: "Q1 is in the books. Here's a summary of how your campaigns performed.",
    status: "sent",
    sent_at: past(55),
  },
  {
    title: "Easter Promotion",
    subject: "Hop into savings this Easter",
    body: "Celebrate Easter with exclusive discounts on all annual plans.",
    status: "sent",
    sent_at: past(50),
  },
  {
    title: "Product Update: v2.5",
    subject: "Version 2.5 is now live",
    body: "We've released version 2.5 with improved deliverability and new analytics.",
    status: "sent",
    sent_at: past(45),
  },
  {
    title: "Spring Cleaning Tips",
    subject: "Spring clean your email list",
    body: "A healthy list means better metrics. Here's how to prune inactive subscribers.",
    status: "sent",
    sent_at: past(40),
  },
  {
    title: "User Interview Invite",
    subject: "Would you join a 30-min call?",
    body: "We're doing user research and would love to chat. Pick a time that works for you.",
    status: "sent",
    sent_at: past(38),
  },
  {
    title: "Milestone: 10k Customers",
    subject: "We've hit 10,000 customers!",
    body: "We just welcomed our 10,000th customer. Thank you for being part of this journey.",
    status: "sent",
    sent_at: past(35),
  },
  {
    title: "GDPR Reminder",
    subject: "Your data and privacy rights",
    body: "A quick reminder about your data rights and how we handle your information.",
    status: "sent",
    sent_at: past(30),
  },
  {
    title: "April Newsletter",
    subject: "April showers bring new features",
    body: "This month: new features, community stories, and a guide to A/B testing.",
    status: "sent",
    sent_at: past(28),
  },
  {
    title: "Summer Preview",
    subject: "Get ready for summer campaigns",
    body: "Summer is approaching! Here's how to plan your seasonal email campaigns.",
    status: "sent",
    sent_at: past(25),
  },
  {
    title: "Onboarding Series #1",
    subject: "Step 1: Set up your sender profile",
    body: "Let's get your sender profile configured so your emails land in the inbox.",
    status: "sent",
    sent_at: past(22),
  },
  {
    title: "Onboarding Series #2",
    subject: "Step 2: Import your contacts",
    body: "Ready to import? Follow these steps to bring your contact list into the platform.",
    status: "sent",
    sent_at: past(20),
  },
  {
    title: "Onboarding Series #3",
    subject: "Step 3: Create your first campaign",
    body: "You're all set up. Let's walk through creating and sending your first campaign.",
    status: "sent",
    sent_at: past(18),
  },
  {
    title: "Transactional Email Guide",
    subject: "Transactional vs marketing email",
    body: "Learn the key differences between transactional and marketing emails.",
    status: "sent",
    sent_at: past(15),
  },
  {
    title: "Churn Prevention Series",
    subject: "Don't lose customers — prevent churn",
    body: "Our churn prevention guide covers 8 tactics you can implement this week.",
    status: "sent",
    sent_at: past(13),
  },
  {
    title: "Success Story: RetailCo",
    subject: "How RetailCo grew 200% with email",
    body: "RetailCo used segmentation and automation to grow revenue by 200% in one year.",
    status: "sent",
    sent_at: past(11),
  },
  {
    title: "API v2 Release",
    subject: "Introducing API v2",
    body: "We've released a new version of our API with improved authentication and webhooks.",
    status: "sent",
    sent_at: past(9),
  },
  {
    title: "Dark Mode Launch",
    subject: "Dark mode is finally here",
    body: "By popular demand, dark mode is now available in your account settings.",
    status: "sent",
    sent_at: past(7),
  },
  {
    title: "Weekly Tips #1",
    subject: "Tip of the week: preview text",
    body: "Did you know? Optimising your preview text can boost open rates by up to 20%.",
    status: "sent",
    sent_at: past(6),
  },
  {
    title: "Weekly Tips #2",
    subject: "Tip of the week: send time optimisation",
    body: "Our AI send-time feature picks the best time to send for each individual contact.",
    status: "sent",
    sent_at: past(5),
  },
  {
    title: "Weekly Tips #3",
    subject: "Tip of the week: personalisation tokens",
    body: "Use {{first_name}} and other tokens to personalise your emails at scale.",
    status: "sent",
    sent_at: past(4),
  },
  {
    title: "Weekly Tips #4",
    subject: "Tip of the week: mobile optimisation",
    body: "Over 60% of emails are opened on mobile. Here's how to design for small screens.",
    status: "sent",
    sent_at: past(3),
  },
  {
    title: "Welcome Back Promo",
    subject: "We've improved — here's 20% off",
    body: "We've been busy! Come back and see what's new. Use code BACK20 for 20% off.",
    status: "sent",
    sent_at: past(3),
  },
  {
    title: "Compliance Update",
    subject: "Updates to our terms of service",
    body: "We've updated our terms to reflect new data-handling requirements.",
    status: "sent",
    sent_at: past(2),
  },
  {
    title: "Benchmark Report",
    subject: "Email marketing benchmarks 2026",
    body: "Download our annual benchmark report and see how you compare to industry peers.",
    status: "sent",
    sent_at: past(2),
  },
  {
    title: "Viral Campaign Tips",
    subject: "Make your campaigns go viral",
    body: "These 7 strategies help campaigns spread organically through word of mouth.",
    status: "sent",
    sent_at: past(2),
  },
  {
    title: "Event Invitation",
    subject: "You're invited to our virtual summit",
    body: "Join us at the Virtual Email Summit on May 15th. Keynotes, workshops, and more.",
    status: "sent",
    sent_at: past(1),
  },
  {
    title: "Last Chance Offer",
    subject: "Final hours: deal expires at midnight",
    body: "This is your last chance to claim 25% off before the offer disappears at midnight.",
    status: "sent",
    sent_at: past(1),
  },
]

const runSeed = async (
  authService: AuthService,
  campaignService: CampaignService,
  recipientService: RecipientService,
  CampaignModel: typeof Campaign,
  CampaignRecipientModel: typeof CampaignRecipient,
): Promise<void> => {
  const seedEmail = process.env.SEED_ADMIN_EMAIL || "admin@admin.com"
  const seedPassword = process.env.SEED_ADMIN_PASSWORD || "password"

  let userId: string

  try {
    const { user } = await authService.register(seedEmail, seedPassword, "Admin User")
    userId = user.id
    console.log(`✓ Seeded dev admin: ${seedEmail}`)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (message.includes("already exists")) {
      console.log(`ℹ Dev admin already exists: ${seedEmail}`)
      const existing = await authService.login(seedEmail, seedPassword)
      userId = existing.user.id
    } else {
      console.warn(`⚠ Seed warning for ${seedEmail}:`, message)
      return
    }
  }

  const existingRecipients = await recipientService.listRecipients()
  if (existingRecipients.length < 100) {
    const toCreate = 100 - existingRecipients.length
    for (let i = 0; i < toCreate; i++) {
      const first = FIRST_NAMES[i % FIRST_NAMES.length]!
      const last = LAST_NAMES[Math.floor(i / FIRST_NAMES.length) % LAST_NAMES.length]!
      const email = `${first.toLowerCase()}.${last.toLowerCase()}${i}@example.com`
      await recipientService.createRecipient(email, `${first} ${last}`)
    }
    console.log(`✓ Seeded ${toCreate} recipients`)
  } else {
    console.log(`ℹ Recipients already seeded (${existingRecipients.length})`)
  }

  const allRecipients = await recipientService.listRecipients()

  const existingCampaigns = await campaignService.listCampaigns(userId)
  const templates = buildTemplates()
  if (existingCampaigns.length < templates.length) {
    const toCreate = templates.slice(existingCampaigns.length)
    for (const tpl of toCreate) {
      await CampaignModel.create({
        user_id: userId,
        title: tpl.title,
        subject: tpl.subject,
        body: tpl.body,
        status: tpl.status,
        scheduled_at: tpl.scheduled_at ?? null,
        sent_at: tpl.sent_at ?? null,
      })
    }
    console.log(`✓ Seeded ${toCreate.length} campaigns`)
  } else {
    console.log(`ℹ Campaigns already seeded (${existingCampaigns.length})`)
  }

  const allCampaigns = await campaignService.listCampaigns(userId)
  let seededCampaignRecipientRows = 0

  for (const [campaignIndex, campaign] of allCampaigns.entries()) {
    const existingCampaignRecipientCount = await CampaignRecipientModel.count({
      where: { campaign_id: campaign.id },
    })

    if (existingCampaignRecipientCount > 0 || allRecipients.length === 0) {
      continue
    }

    const rows = buildCampaignRecipientRows(campaign, allRecipients, campaignIndex)
    await CampaignRecipientModel.bulkCreate(rows)
    seededCampaignRecipientRows += rows.length
  }

  if (seededCampaignRecipientRows > 0) {
    console.log(`✓ Seeded ${seededCampaignRecipientRows} campaign recipients with stats data`)
  } else {
    console.log("ℹ Campaign recipients already seeded")
  }
}

const db = config["development"]

if (!db) {
  console.error("Missing database config for environment: development")
  process.exit(1)
}

const sequelize = new Sequelize(db.database, db.username, db.password, {
  host: db.host,
  port: db.port,
  dialect: db.dialect as Dialect,
  logging: false,
})

const main = async () => {
  await sequelize.authenticate()

  const models = initModels(sequelize)

  const authService = createAuthService(models.User)
  const campaignService = createCampaignService(
    models.Campaign,
    models.Recipient,
    models.CampaignRecipient,
  )
  const recipientService = createRecipientService(models.Recipient)

  await runSeed(
    authService,
    campaignService,
    recipientService,
    models.Campaign,
    models.CampaignRecipient,
  )

  await sequelize.close()
}

main().catch(err => {
  console.error("Seed failed:", err)
  process.exit(1)
})
