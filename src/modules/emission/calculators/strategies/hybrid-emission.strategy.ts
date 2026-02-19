// src/modules/emission/calculators/strategies/hybrid-emission.strategy.ts

import { Injectable } from '@nestjs/common';
import { BaseEmissionStrategy } from './base-emission.strategy';
import { EMISSION_FACTORS } from '../../constants/emission-factors.constants';
import { VehicleType } from '../../enums/vehicle-type.enum';

@Injectable()
export class HybridEmissionStrategy extends BaseEmissionStrategy {
  readonly vehicleType = VehicleType.HYBRID;
  readonly emissionFactor = EMISSION_FACTORS[VehicleType.HYBRID];
}