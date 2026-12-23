import type { ApiError } from '../shared/types.ts';

/** An error whose message is safe to show to a player. */
export class HttpError extends Error {
  status: number;
  code: ApiError['code'];
  constructor(status: number, code: ApiError['code'], message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export const badRequest = (message: string) => new HttpError(400, 'bad_request', message);
export const notStarted = () => new HttpError(409, 'bad_request', 'This interview has not started yet. Start the clock first.');
export const roundClosed = () => new HttpError(409, 'round_closed', 'Time is up, so questioning is closed. You can still answer the final question.');
export const roundExpired = () => new HttpError(404, 'round_expired', 'This case file has been returned to the archive. Open a new case.');
