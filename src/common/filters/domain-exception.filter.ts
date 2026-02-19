// src/common/filters/domain-exception.filter.ts

import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { BaseDomainException } from '../exceptions/base-domain.exception';

interface ErrorResponse {
  statusCode: number;
  errorCode: string;
  message: string;
  context?: Record<string, unknown>;
  path: string;
  timestamp: string;
}

@Catch()
export class DomainExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const errorResponse = this.buildErrorResponse(exception, request.url);

    this.logger.error(
      `[${errorResponse.errorCode}] ${errorResponse.message}`,
      { path: request.url, statusCode: errorResponse.statusCode },
    );

    response.status(errorResponse.statusCode).json(errorResponse);
  }

  private buildErrorResponse(
    exception: unknown,
    path: string,
  ): ErrorResponse {
    const timestamp = new Date().toISOString();

    // Excepciones de dominio propias
    if (exception instanceof BaseDomainException) {
      return {
        statusCode: exception.statusCode,
        errorCode: exception.errorCode,
        message: exception.message,
        context: exception.context,
        path,
        timestamp,
      };
    }

    // Excepciones nativas de NestJS (ValidationPipe, Guards, etc.)
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      const message =
        typeof exceptionResponse === 'object' && 'message' in exceptionResponse
          ? (exceptionResponse as any).message
          : exception.message;

      return {
        statusCode: status,
        errorCode: `HTTP_${status}`,
        message: Array.isArray(message) ? message.join(', ') : message,
        path,
        timestamp,
      };
    }

    // Errores no controlados — nunca exponemos el stack al cliente
    return {
      statusCode: 500,
      errorCode: 'INTERNAL_ERROR',
      message: 'An unexpected internal error occurred',
      path,
      timestamp,
    };
  }
}