import {
  registerDecorator,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';

@ValidatorConstraint({ name: 'isAtLeastOneHourAhead', async: false })
export class IsAtLeastOneHourAheadConstraint implements ValidatorConstraintInterface {
  validate(value: any) {
    // If it's not a date, let @IsDate handle the error
    if (!(value instanceof Date) || isNaN(value.getTime())) {
      return false;
    }

    const minAllowedDate = new Date();
    minAllowedDate.setHours(minAllowedDate.getHours() + 1);

    return value > minAllowedDate;
  }

  defaultMessage(args: ValidationArguments) {
    return `${args.property} must be at least 1 hour in the future`;
  }
}

export function IsAtLeastOneHourAhead(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsAtLeastOneHourAheadConstraint,
    });
  };
}
