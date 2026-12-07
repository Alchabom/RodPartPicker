// Maps the API's publishing error messages to the Rack's wording
const RACK_MESSAGES: Record<string, string> = {
  'Already published': 'Already on the Rack',
  'Add all five parts before publishing': 'Add all five parts before posting',
  'Not published': 'Not on the Rack',
}

export function rackMessage(message: string): string {
  return RACK_MESSAGES[message] ?? message
}
