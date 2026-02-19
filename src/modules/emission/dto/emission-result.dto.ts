// src/modules/emission/dto/emission-result.dto.ts

import { EmissionOutput } from '../calculators/strategies/emission-strategy.interface';
import { CalculateEmissionDto } from './calculate-emission.dto';

export class EmissionResultDto {
  vehicleType!: string;
  distanceKm?: number;
  weightTons?: number;
  efficiencyFactor?: number;
  tkmConsumed!: number;
  emissionFactorUsed!: number;
  co2Kg!: number;
  co2Tons!: number;
  calculatedAt!: string;

  static fromCalculation(
    output: EmissionOutput,
    input: CalculateEmissionDto,
  ): EmissionResultDto {
    const dto = new EmissionResultDto();
    dto.vehicleType = output.vehicleType;
    dto.distanceKm = input.distanceKm;
    dto.weightTons = input.weightTons;
    dto.efficiencyFactor = input.efficiencyFactor;
    dto.tkmConsumed = output.tkmConsumed;
    dto.emissionFactorUsed = output.emissionFactorUsed;
    dto.co2Kg = output.co2Kg;
    dto.co2Tons = output.co2Tons;
    dto.calculatedAt = new Date().toISOString();
    return dto;
  }
}