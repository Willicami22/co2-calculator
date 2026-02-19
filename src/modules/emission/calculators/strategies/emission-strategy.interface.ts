// src/modules/emission/calculators/strategies/emission-strategy.interface.ts

export interface EmissionInput {
  distanceKm: number;
  weightTons: number;
  efficiencyFactor: number;
}

export interface EmissionOutput {
  co2Kg: number;
  co2Tons: number;
  tkmConsumed: number;       // toneladas-kilómetro, unidad de trabajo real
  vehicleType: string;
  emissionFactorUsed: number;
}

export interface IEmissionStrategy {
  calculate(input: EmissionInput): EmissionOutput;
  readonly vehicleType: string;
  readonly emissionFactor: number;
}