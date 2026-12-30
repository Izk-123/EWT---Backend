import { HttpException, HttpStatus } from '@nestjs/common';

export class InvoiceNotFoundException extends HttpException {
  constructor(id: number) {
    super(`Invoice with ID ${id} not found`, HttpStatus.NOT_FOUND);
  }
}

export class InvoiceAccessDeniedException extends HttpException {
  constructor() {
    super('You do not have access to this invoice', HttpStatus.FORBIDDEN);
  }
}

export class InvoiceNotEditableException extends HttpException {
  constructor(status: string) {
    super(
      `Invoice cannot be modified or deleted while in '${status}' status`,
      HttpStatus.CONFLICT,
    );
  }
}

export class InvalidInvoiceStatusTransitionException extends HttpException {
  constructor(from: string, to: string) {
    super(`Cannot change invoice status from '${from}' to '${to}'`, HttpStatus.BAD_REQUEST);
  }
}

export class InvalidPaymentAmountException extends HttpException {
  constructor(message: string) {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
