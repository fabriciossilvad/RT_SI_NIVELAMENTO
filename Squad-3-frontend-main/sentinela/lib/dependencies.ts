import { HttpCommandCenterRepository } from '@/lib/repositories/http-command-center-repository'
import { ApiRoutingService } from '@/lib/services/routing-service'

const backendUrl = (
  process.env.NEXT_PUBLIC_COMMAND_CENTER_API_URL ?? 'http://localhost:8000'
).replace(/\/$/, '')

export const commandCenterRepository = new HttpCommandCenterRepository(backendUrl)
export const routingService = new ApiRoutingService()
