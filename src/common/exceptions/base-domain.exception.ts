// src/common/exceptions/base-domain.exception.ts

export abstract class BaseDomainException extends Error {
  abstract readonly errorCode: string;
  abstract readonly statusCode: number;

  constructor(
    message: string,
    public readonly context?: Record<string, unknown>,
  ) {
    super(message);
    this.name = this.constructor.name;

    /**
     * Necesario en TypeScript al extender clases nativas como Error.
     * Sin esto, instanceof no funciona correctamente en ES5 targets.
     */
    Object.setPrototypeOf(this, new.target.prototype);
  }
}