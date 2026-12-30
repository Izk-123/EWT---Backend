import { NotFoundException, ForbiddenException, ConflictException, BadRequestException } from '@nestjs/common';
import { PurchaseOrderStatus } from '../../purchase-orders/enums/purchase-order-status.enum';

export class PurchaseOrderNotFoundException extends NotFoundException {
  constructor(id: number) {
    super(`Purchase order #${id} was not found.`);
  }
}

export class PurchaseOrderAccessDeniedException extends ForbiddenException {
  constructor() {
    super('You do not have access to this purchase order.');
  }
}

export class PurchaseOrderNotEditableException extends ConflictException {
  constructor(status: PurchaseOrderStatus) {
    super(`Purchase order cannot be edited while it is in "${status}" status. Only DRAFT purchase orders can be edited or deleted.`);
  }
}

export class InvalidPurchaseOrderStatusTransitionException extends BadRequestException {
  constructor(from: PurchaseOrderStatus, to: PurchaseOrderStatus) {
    super(`Cannot move a purchase order from "${from}" to "${to}".`);
  }
}
