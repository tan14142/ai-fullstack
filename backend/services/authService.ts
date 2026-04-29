import bcryptjs from "bcryptjs"
import User from "../models/user.js"
import { createToken } from "../middleware/auth.js"

export interface AuthService {
  register(email: string, password: string, name?: string): Promise<{ user: User; token: string }>
  login(email: string, password: string): Promise<{ user: User; token: string }>
}

export const createAuthService = (UserModel: typeof User): AuthService => ({
  async register(email: string, password: string, name?: string) {
    const existingUser = await UserModel.findOne({ where: { email } })
    if (existingUser) {
      throw new Error("User already exists")
    }

    const passwordHash = await bcryptjs.hash(password, 10)
    const user = await UserModel.create({
      email,
      password_hash: passwordHash,
      name: name || null,
    })

    const token = createToken(user.id)
    return { user, token }
  },

  async login(email: string, password: string) {
    const user = await UserModel.findOne({ where: { email } })
    if (!user || !user.password_hash) {
      throw new Error("Invalid credentials")
    }

    const isValid = await bcryptjs.compare(password, user.password_hash)
    if (!isValid) {
      throw new Error("Invalid credentials")
    }

    const token = createToken(user.id)
    return { user, token }
  },
})
