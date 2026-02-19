// src/modules/emission/calculators/strategies/base-emission.strategy.ts

import {
  IEmissionStrategy,
  EmissionInput,
  EmissionOutput,
} from './emission-strategy.interface';

export abstract class BaseEmissionStrategy implements IEmissionStrategy {
  abstract readonly vehicleType: string;
  abstract readonly emissionFactor: number;

  calculate(input: EmissionInput): EmissionOutput {
    const { distanceKm, weightTons, efficiencyFactor } = input;

    /**
     * Fórmula GHG Protocol (ISO 14083):
     * CO2 (kg) = D (km) × M (ton) × EF (kgCO2/tkm) × (1 / FE)
     *
     * La división por efficiencyFactor modela que:
     *   - FE > 1: vehículo más eficiente → menos emisiones
     *   - FE < 1: vehículo menos eficiente → más emisiones
     */
    const tkmConsumed = distanceKm * weightTons;
    const co2Kg = tkmConsumed * this.emissionFactor * (1 / efficiencyFactor);
    const co2Tons = co2Kg / 1000;

    return {
      co2Kg: this.round(co2Kg),
      co2Tons: this.round(co2Tons),
      tkmConsumed: this.round(tkmConsumed),
      vehicleType: this.vehicleType,
      emissionFactorUsed: this.emissionFactor,
    };
  }

  private round(value: number, decimals = 4): number {
    return Math.round(value * 10 ** decimals) / 10 ** decimals;
  }
}