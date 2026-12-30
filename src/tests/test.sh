#!/bin/bash

echo "=== Testing Invoice INV-2026-00003 ==="

ADMIN_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6ImFkbWluQGV4YW1wbGUuY29tIiwic3ViIjoxLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3ODIxMDkzMTAsImV4cCI6MTc4MjcxNDExMH0.OT1jvAFPTXzeh5F2iWrrMoUFELVQCI6pak-Cx4gQlXE"

INVOICE_ID=3

echo -e "\n1. Sending invoice..."
curl -s -X PATCH http://localhost:3000/invoices/$INVOICE_ID/status \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "sent"}' | jq '.status'

echo -e "\n2. Downloading invoice PDF..."
curl -s -X GET http://localhost:3000/invoices/$INVOICE_ID/pdf \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  --output "invoice-INV-2026-00003.pdf"

if [ -f "invoice-INV-2026-00003.pdf" ]; then
  SIZE=$(du -h "invoice-INV-2026-00003.pdf" | cut -f1)
  echo "✅ Downloaded invoice-INV-2026-00003.pdf ($SIZE)"
  file "invoice-INV-2026-00003.pdf"
fi

echo -e "\n3. Invoice summary:"
curl -s -X GET http://localhost:3000/invoices/$INVOICE_ID \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '{
    number: .invoiceNumber,
    status: .status,
    client: .clientName,
    total: .totalDue,
    currency: .currency,
    items_count: (.items | length)
  }'

echo -e "\n4. Recording partial payment..."
curl -s -X POST http://localhost:3000/invoices/$INVOICE_ID/payments \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount": 500.00}' | jq '{status, amountPaid, balanceDue}'

echo -e "\n5. Checking balance..."
curl -s -X GET http://localhost:3000/invoices/$INVOICE_ID \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '{total, amountPaid, balanceDue}'

echo -e "\n6. Downloading updated invoice..."
curl -s -X GET http://localhost:3000/invoices/$INVOICE_ID/pdf \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  --output "invoice-INV-2026-00003-partial.pdf"
echo "✅ Downloaded invoice-INV-2026-00003-partial.pdf"

echo -e "\n7. Recording remaining payment..."
# Get balance
BALANCE=$(curl -s -X GET http://localhost:3000/invoices/$INVOICE_ID \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq -r '.balanceDue')

if [ "$BALANCE" != "null" ] && [ "$BALANCE" != "0" ]; then
  curl -s -X POST http://localhost:3000/invoices/$INVOICE_ID/payments \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"amount\": $BALANCE}" | jq '{status, amountPaid, balanceDue}'
else
  echo "Invoice already fully paid"
fi

echo -e "\n8. Downloading final invoice..."
curl -s -X GET http://localhost:3000/invoices/$INVOICE_ID/pdf \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  --output "invoice-INV-2026-00003-paid.pdf"
echo "✅ Downloaded invoice-INV-2026-00003-paid.pdf"

echo -e "\n9. All PDFs:"
ls -lh invoice-INV-2026-00003*.pdf

echo -e "\n=== Test Complete ==="
