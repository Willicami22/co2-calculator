// src/modules/emission/exceptions/invalid-vehicle-type.exception.ts

import { BaseDomainException } from '../../../common/exceptions/base-domain.exception';

export class InvalidVehicleTypeException extends BaseDomainException {
  readonly errorCode = 'EMISSION_001';
  readonly statusCode = 400;

  constructor(vehicleType: string) {
    super(
      `Vehicle type "${vehicleType}" is not supported for emission calculation`,
      { vehicleType, supportedTypes: ['DIESEL', 'HYBRID', 'ELECTRIC'] },
    );
  }
}