import { HttpException, HttpStatus } from '@nestjs/common';

export class QuotationNotFoundException extends HttpException {
  constructor(id: number) {
    super(`Quotation with ID ${id} not found`, HttpStatus.NOT_FOUND);
  }
}

export class QuotationAccessDeniedException extends HttpException {
  constructor() {
    super('You do not have access to this quotation', HttpStatus.FORBIDDEN);
  }
}

export class QuotationNotEditableException extends HttpException {
  constructor(status: string) {
    super(
      `Quotation cannot be modified or deleted while in '${status}' status`,
      HttpStatus.CONFLICT,
    );
  }
}

export class InvalidQuotationStatusTransitionException extends HttpException {
  constructor(from: string, to: string) {
    super(
      `Cannot change quotation status from '${from}' to '${to}'`,
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class QuotationNotAcceptedException extends HttpException {
  constructor(status: string) {
    super(
      `Only an 'accepted' quotation can be converted to an invoice (current status: '${status}')`,
      HttpStatus.CONFLICT,
    );
  }
}
