// src/modules/emission/exceptions/emission-calculation.exception.ts

import { BaseDomainException } from '../../../common/exceptions/base-domain.exception';

/**
 * Excepción de último recurso: algo salió mal durante el cálculo
 * por una razón no anticipada. Evita exponer stack traces al cliente.
 */
export class EmissionCalculationException extends BaseDomainException {
  readonly errorCode = 'EMISSION_005';
  readonly statusCode = 500;

  constructor(reason: string, context?: Record<string, unknown>) {
    super(`Emission calculation failed: ${reason}`, context);
  }
}