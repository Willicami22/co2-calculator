// src/modules/emission/exceptions/invalid-distance.exception.ts

import { BaseDomainException } from '../../../common/exceptions/base-domain.exception';

export class InvalidDistanceException extends BaseDomainException {
  readonly errorCode = 'EMISSION_003';
  readonly statusCode = 400;

  constructor(value: number) {
    super(
      `Distance value ${value} km is not valid. Must be a positive number`,
      { received: value, unit: 'km' },
    );
  }
}