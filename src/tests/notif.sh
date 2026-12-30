#!/bin/bash

TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6ImZyYW5rQGdtYWlsLmNvbSIsInN1YiI6Miwicm9sZSI6InRyYW5zbGF0b3IiLCJpYXQiOjE3ODM1NTU1MzYsImV4cCI6MTc4NDE2MDMzNn0.TLW9bmwe-lm6mL5cUQkHwngp6SRoc88liJMj5FWwUHk"

echo "📤 Submitting profile for review..."
curl -s -X PUT http://localhost:3000/translators/me/submit \
  -H "Authorization: Bearer $TOKEN" | jq '.'

echo -e "\n📨 Getting notifications..."
curl -s -X GET http://localhost:3000/notifications \
  -H "Authorization: Bearer $TOKEN" | jq '.'

echo -e "\n🔢 Getting unread count..."
curl -s -X GET http://localhost:3000/notifications/unread-count \
  -H "Authorization: Bearer $TOKEN" | jq '.'

echo -e "\n📌 Mark all as read..."
curl -s -X PUT http://localhost:3000/notifications/mark-all-read \
  -H "Authorization: Bearer $TOKEN" | jq '.'

echo -e "\n🔢 Getting unread count after marking all as read..."
curl -s -X GET http://localhost:3000/notifications/unread-count \

