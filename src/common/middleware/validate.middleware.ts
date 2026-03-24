import { plainToInstance } from 'class-transformer';
import { validate, ValidationError } from 'class-validator';
import { Request, Response, NextFunction } from 'express';
import { BadRequestException } from '../exceptions/http.exception';

// Validates request body against a DTO class using class-validator
export const validateDto = (DtoClass: new () => object) => {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const instance = plainToInstance(DtoClass, req.body);
    const errors: ValidationError[] = await validate(instance, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    if (errors.length > 0) {
      const messages = errors.flatMap((error) =>
        Object.values(error.constraints ?? {}),
      );
      return next(new BadRequestException('Validation failed', messages));
    }

    req.body = instance;
    next();
  };
};
