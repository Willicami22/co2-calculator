// src/modules/emission/calculators/strategies/electric-emission.strategy.ts

import { Injectable } from '@nestjs/common';
import { BaseEmissionStrategy } from './base-emission.strategy';
import { EMISSION_FACTORS } from '../../constants/emission-factors.constants';
import { VehicleType } from '../../enums/vehicle-type.enum';

@Injectable()
export class ElectricEmissionStrategy extends BaseEmissionStrategy {
  readonly vehicleType = VehicleType.ELECTRIC;
  readonly emissionFactor = EMISSION_FACTORS[VehicleType.ELECTRIC];

  /**
   * Sobreescritura opcional: en el futuro podría inyectarse el mix
   * eléctrico del país del operador para un EF dinámico por región.
   * Por ahora hereda el cálculo base con el factor EU medio.
   */
}