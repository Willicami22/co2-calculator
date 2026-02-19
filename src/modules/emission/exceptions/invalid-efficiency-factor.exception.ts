// src/modules/emission/exceptions/invalid-efficiency-factor.exception.ts

import { BaseDomainException } from '../../../common/exceptions/base-domain.exception';
import { EFFICIENCY_FACTOR_LIMITS } from '../constants/emission-factors.constants';

export class InvalidEfficiencyFactorException extends BaseDomainException {
  readonly errorCode = 'EMISSION_002';
  readonly statusCode = 400;

  constructor(value: number) {
    super(
      `Efficiency factor ${value} is out of the valid range`,
      {
        received: value,
        min: EFFICIENCY_FACTOR_LIMITS.MIN,
        max: EFFICIENCY_FACTOR_LIMITS.MAX,
      },
    );
  }
}