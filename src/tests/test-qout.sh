#!/bin/bash

echo "=== Quotation & Invoice Test ==="

ADMIN_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6ImFkbWluQGV4YW1wbGUuY29tIiwic3ViIjoxLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3ODIxMDkzMTAsImV4cCI6MTc4MjcxNDExMH0.OT1jvAFPTXzeh5F2iWrrMoUFELVQCI6pak-Cx4gQlXE"

echo -e "\n1. Creating quotation..."
QUOTE_RESPONSE=$(curl -s -X POST http://localhost:3000/quotations \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "clientName": "ABC Corporation",
    "clientCompany": "ABC Corp Ltd",
    "clientEmail": "info@abccorp.com",
    "validUntil": "2026-08-30",
    "currency": "MWK",
    "items": [
      {"description": "Website translation EN->NY", "quantity": 5000, "unit": "words", "unitPrice": 200, "vatPercent": 20},
      {"description": "Proofreading translated content", "quantity": 5000, "unit": "words", "unitPrice": 100, "vatPercent": 20},
      {"description": "SEO optimization", "quantity": 1, "unit": "project", "unitPrice": 500000, "vatPercent": 20}
    ]
  }')

QUOTE_ID=$(echo $QUOTE_RESPONSE | jq -r '.id')
QUOTE_NUMBER=$(echo $QUOTE_RESPONSE | jq -r '.quotationNumber')
echo "Created: $QUOTE_NUMBER (ID: $QUOTE_ID)"

echo -e "\n2. Sending quotation..."
curl -s -X PATCH http://localhost:3000/quotations/$QUOTE_ID/status \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "sent"}' | jq '.status'

echo -e "\n3. Downloading quotation PDF..."
curl -s -X GET http://localhost:3000/quotations/$QUOTE_ID/pdf \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  --output "quotation-$QUOTE_NUMBER.pdf"

if [ -f "quotation-$QUOTE_NUMBER.pdf" ]; then
  SIZE=$(du -h "quotation-$QUOTE_NUMBER.pdf" | cut -f1)
  echo "✅ Downloaded quotation-$QUOTE_NUMBER.pdf ($SIZE)"
fi

echo -e "\n4. Accepting quotation..."
curl -s -X PATCH http://localhost:3000/quotations/$QUOTE_ID/status \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "accepted"}' | jq '.status'

echo -e "\n5. Creating invoice from quotation..."
INVOICE_RESPONSE=$(curl -s -X POST http://localhost:3000/invoices/from-quotation/$QUOTE_ID \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "dueDate": "2026-08-15",
    "currency": "MWK",
    "bankName": "Standard Bank - Malawi",
    "bankSortCode": "101015",
    "bankAccountNumber": "9100005590903",
    "bankAccountName": "EARTHWIDE TRANSLATION SERVICES"
  }')

INVOICE_ID=$(echo $INVOICE_RESPONSE | jq -r '.id')
INVOICE_NUMBER=$(echo $INVOICE_RESPONSE | jq -r '.invoiceNumber')
echo "Created: $INVOICE_NUMBER (ID: $INVOICE_ID)"

echo -e "\n6. Sending invoice..."
curl -s -X PATCH http://localhost:3000/invoices/$INVOICE_ID/status \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "sent"}' | jq '.status'

echo -e "\n7. Downloading invoice PDF..."
curl -s -X GET http://localhost:3000/invoices/$INVOICE_ID/pdf \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  --output "invoice-$INVOICE_NUMBER.pdf"

if [ -f "invoice-$INVOICE_NUMBER.pdf" ]; then
  SIZE=$(du -h "invoice-$INVOICE_NUMBER.pdf" | cut -f1)
  echo "✅ Downloaded invoice-$INVOICE_NUMBER.pdf ($SIZE)"
fi

echo -e "\n8. Quotation Summary:"
curl -s -X GET http://localhost:3000/quotations/$QUOTE_ID \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '{
    number: .quotationNumber,
    status: .status,
    client: .clientName,
    total: .totalDue,
    currency: .currency
  }'

echo -e "\n9. Invoice Summary:"
curl -s -X GET http://localhost:3000/invoices/$INVOICE_ID \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '{
    number: .invoiceNumber,
    status: .status,
    client: .clientName,
    total: .totalDue,
    currency: .currency
  }'

echo -e "\n10. PDF Files:"
ls -lh *.pdf

echo -e "\n=== Test Complete ==="
