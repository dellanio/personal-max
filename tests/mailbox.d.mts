export function mailbox(): Promise<{
  messages: { secure: boolean; recipient: string; code?: string }[]
  code(index: number, recipient: string): Promise<string>
  env: Record<string, string>
  stop(): Promise<void>
}>
