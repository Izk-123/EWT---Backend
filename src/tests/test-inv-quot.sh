#!/bin/bash

echo "=== Quotation & Invoice System Test ==="

ADMIN_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6ImFkbWluQGV4YW1wbGUuY29tIiwic3ViIjoxLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3ODIxMDkzMTAsImV4cCI6MTc4MjcxNDExMH0.OT1jvAFPTXzeh5F2iWrrMoUFELVQCI6pak-Cx4gQlXE"

# Create quotation
echo -e "\n1. Creating quotation..."
QUOTATION=$(curl -s -X POST http://localhost:3000/quotations \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "clientName": "John Doe",
    "clientCompany": "ABC Corp",
    "clientEmail": "john@example.com",
    "validUntil": "2026-07-30",
    "items": [
      {"description": "Translation EN->ES", "quantity": 1000, "unit": "words", "unitPrice": 0.10, "vatPercent": 0},
      {"description": "Proofreading", "quantity": 1000, "unit": "words", "unitPrice": 0.05, "vatPercent": 0}
    ]
  }')

QUOTATION_ID=$(echo $QUOTATION | jq -r '.id')
QUOTATION_NUMBER=$(echo $QUOTATION | jq -r '.quotationNumber')
echo "Created: $QUOTATION_NUMBER (ID: $QUOTATION_ID)"

# Update status: DRAFT -> SENT
echo -e "\n2. Sending quotation..."
curl -s -X PATCH http://localhost:3000/quotations/$QUOTATION_ID/status \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "sent"}' | jq '.status'

# Update status: SENT -> ACCEPTED
echo -e "\n3. Accepting quotation..."
curl -s -X PATCH http://localhost:3000/quotations/$QUOTATION_ID/status \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "accepted"}' | jq '.status'

# Create invoice
echo -e "\n4. Creating invoice from quotation..."
INVOICE=$(curl -s -X POST http://localhost:3000/invoices/from-quotation/$QUOTATION_ID \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"dueDate": "2026-07-15"}')

INVOICE_ID=$(echo $INVOICE | jq -r '.id')
INVOICE_NUMBER=$(echo $INVOICE | jq -r '.invoiceNumber')
echo "Created: $INVOICE_NUMBER (ID: $INVOICE_ID)"

# Send invoice
echo -e "\n5. Sending invoice..."
curl -s -X PATCH http://localhost:3000/invoices/$INVOICE_ID/status \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "sent"}' | jq '.status'

# Record payment
echo -e "\n6. Recording payment..."
curl -s -X POST http://localhost:3000/invoices/$INVOICE_ID/payments \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount": 150.00}' | jq '{status, amountPaid, balanceDue}'

echo -e "\n7. Final invoice:"
curl -s -X GET http://localhost:3000/invoices/$INVOICE_ID \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '{number: .invoiceNumber, status, total: .totalDue, paid: .amountPaid, balance: .balanceDue}'

echo -e "\n=== Test Complete ==="
