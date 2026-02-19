// src/modules/emission/validators/emission-input.validator.ts

import { Injectable } from '@nestjs/common';
import {
  InvalidDistanceException,
  InvalidWeightException,
  InvalidEfficiencyFactorException,
} from '../exceptions';
import { EFFICIENCY_FACTOR_LIMITS } from '../constants/emission-factors.constants';
import { EmissionInput } from '../calculators/strategies/emission-strategy.interface';

@Injectable()
export class EmissionInputValidator {
  validate(input: EmissionInput): void {
    this.validateDistance(input.distanceKm);
    this.validateWeight(input.weightTons);
    this.validateEfficiencyFactor(input.efficiencyFactor);
  }

  private validateDistance(value: number): void {
    if (!Number.isFinite(value) || value <= 0) {
      throw new InvalidDistanceException(value);
    }
  }

  private validateWeight(value: number): void {
    if (!Number.isFinite(value) || value <= 0) {
      throw new InvalidWeightException(value);
    }
  }

  private validateEfficiencyFactor(value: number): void {
    const { MIN, MAX } = EFFICIENCY_FACTOR_LIMITS;
    if (!Number.isFinite(value) || value < MIN || value > MAX) {
      throw new InvalidEfficiencyFactorException(value);
    }
  }
}