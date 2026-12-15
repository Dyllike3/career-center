/** The provider failed or is not configured. No proposals were saved. */
export class LlmUnavailableError extends Error {}

export class LlmQuotaExceededError extends LlmUnavailableError {
  constructor() {
    super("The demo AI request limit has been reached.");
  }
}
