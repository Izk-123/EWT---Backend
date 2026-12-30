#!/bin/bash

# Admin token from your login
ADMIN_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6ImFkbWluQGV4YW1wbGUuY29tIiwic3ViIjoxLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3ODIwMzU4MDMsImV4cCI6MTc4MjY0MDYwM30.RHAQPExEtRgvQjcob_8Wz9rpiIVOW13yNSzf9lFaops"

# Customer token from your login
CUSTOMER_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwic3ViIjoyLCJyb2xlIjoiY3VzdG9tZXIiLCJpYXQiOjE3ODIwMzU5NjAsImV4cCI6MTc4MjY0MDc2MH0.v2IqUJHNqpvNGFiQzSwzGDHmk-rvazKEI8WIwlBhVr0"

echo "=== Testing with Admin Token ==="

echo -e "\n1. Get user profile:"
curl -s -X GET http://localhost:3000/auth/profile \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '.'

echo -e "\n2. Get all users (should succeed):"
curl -s -X GET http://localhost:3000/users \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '.'

echo -e "\n3. Get user by ID:"
curl -s -X GET http://localhost:3000/users/1 \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '.'

echo -e "\n=== Testing with Customer Token ==="

echo -e "\n4. Get own profile (should succeed):"
curl -s -X GET http://localhost:3000/auth/profile \
  -H "Authorization: Bearer $CUSTOMER_TOKEN" | jq '.'

echo -e "\n5. Get all users (should fail with 403):"
curl -s -X GET http://localhost:3000/users \
  -H "Authorization: Bearer $CUSTOMER_TOKEN" | jq '.'
