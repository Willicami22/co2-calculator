// src/modules/emission/exceptions/invalid-weight.exception.ts

import { BaseDomainException } from '../../../common/exceptions/base-domain.exception';

export class InvalidWeightException extends BaseDomainException {
  readonly errorCode = 'EMISSION_004';
  readonly statusCode = 400;

  constructor(value: number) {
    super(
      `Weight value ${value} tons is not valid. Must be a positive number`,
      { received: value, unit: 'tons' },
    );
  }
}