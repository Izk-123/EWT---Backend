#!/bin/bash

echo "=== Testing Rate Limiting ==="

echo -e "\n1. Testing Login Rate Limit (5 attempts per 5 minutes)"
echo "Making 6 login attempts with wrong credentials..."
for i in {1..6}; do
  echo -n "Attempt $i: "
  curl -s -X POST http://localhost:3000/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"wrong@email.com","password":"wrongpassword"}' \
    | jq -r '.message // .error + ": " + .message'
done

echo -e "\n2. Testing Register Rate Limit (3 attempts per hour)"
echo "Making 4 registration attempts..."
for i in {1..4}; do
  echo -n "Attempt $i: "
  curl -s -X POST http://localhost:3000/auth/register \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"ratetest$i@example.com\",\"name\":\"Rate Test $i\",\"password\":\"Password123!\",\"role\":\"customer\"}" \
    | jq -r '.message // .error + ": " + .message'
done

echo -e "\n3. Testing Profile Rate Limit (30 requests per minute)"
echo "Making 35 profile requests quickly..."
SUCCESS_COUNT=0
RATE_LIMIT_COUNT=0
for i in {1..35}; do
  RESPONSE=$(curl -s -X GET http://localhost:3000/auth/profile \
    -H "Authorization: Bearer $ADMIN_TOKEN")
  
  if echo $RESPONSE | grep -q "Too Many Requests"; then
    ((RATE_LIMIT_COUNT++))
  else
    ((SUCCESS_COUNT++))
  fi
done
echo "Successful requests: $SUCCESS_COUNT"
echo "Rate limited requests: $RATE_LIMIT_COUNT"

echo -e "\n=== Rate Limit Test Complete ==="
