// src/modules/emission/calculators/emission-calculator.factory.ts

import { Injectable } from '@nestjs/common';
import { VehicleType } from '../enums/vehicle-type.enum';
import { IEmissionStrategy } from './strategies/emission-strategy.interface';
import { DieselEmissionStrategy } from './strategies/diesel-emission.strategy';
import { HybridEmissionStrategy } from './strategies/hybrid-emission.strategy';
import { ElectricEmissionStrategy } from './strategies/electric-emission.strategy';
import { InvalidVehicleTypeException } from '../exceptions';

@Injectable()
export class EmissionCalculatorFactory {
  constructor(
    private readonly dieselStrategy: DieselEmissionStrategy,
    private readonly hybridStrategy: HybridEmissionStrategy,
    private readonly electricStrategy: ElectricEmissionStrategy,
  ) {}

  getStrategy(vehicleType: VehicleType): IEmissionStrategy {
    const strategies: Record<VehicleType, IEmissionStrategy> = {
      [VehicleType.DIESEL]: this.dieselStrategy,
      [VehicleType.HYBRID]: this.hybridStrategy,
      [VehicleType.ELECTRIC]: this.electricStrategy,
    };

    const strategy = strategies[vehicleType];

    if (!strategy) {
      throw new InvalidVehicleTypeException(vehicleType);
    }

    return strategy;
  }
}