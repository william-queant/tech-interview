import type { ApiErrorBody } from '@app/shared';
import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import {
  hasZodFastifySchemaValidationErrors,
  isResponseSerializationError,
} from 'fastify-type-provider-zod';

/** Throw from a handler to send a 404 with the shared error shape. */
export class NotFoundError extends Error {
  constructor(resource: string, id: number | string) {
    super(`${resource} ${id} not found`);
    this.name = 'NotFoundError';
  }
}

export function errorHandler(error: FastifyError, request: FastifyRequest, reply: FastifyReply) {
  if (hasZodFastifySchemaValidationErrors(error)) {
    return reply.code(400).send({
      error: 'Bad Request',
      message: "Request doesn't match the schema",
      details: error.validation,
    } satisfies ApiErrorBody);
  }

  if (error instanceof NotFoundError) {
    return reply
      .code(404)
      .send({ error: 'Not Found', message: error.message } satisfies ApiErrorBody);
  }

  if (isResponseSerializationError(error)) {
    request.log.error({ err: error }, 'response does not match its schema');
  } else {
    request.log.error({ err: error }, 'unhandled error');
  }

  const statusCode = error.statusCode && error.statusCode < 500 ? error.statusCode : 500;
  return reply.code(statusCode).send({
    error: statusCode === 500 ? 'Internal Server Error' : (error.code ?? 'Error'),
    message: statusCode === 500 ? 'Something went wrong' : error.message,
  } satisfies ApiErrorBody);
}
