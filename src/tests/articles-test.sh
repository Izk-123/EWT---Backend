#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

BASE_URL="http://localhost:3000"
API_URL="$BASE_URL/api"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}     Testing Articles API${NC}"
echo -e "${BLUE}========================================${NC}"

# 1. Register a test user
echo -e "\n${YELLOW}1. Registering test user...${NC}"
REGISTER_RESPONSE=$(curl -s -X POST "$API_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "firstName": "Test",
    "lastName": "User",
    "password": "Test123456!",
    "role": "admin"
  }')

echo "$REGISTER_RESPONSE" | jq '.'
TOKEN=$(echo "$REGISTER_RESPONSE" | jq -r '.accessToken')

if [ "$TOKEN" = "null" ] || [ -z "$TOKEN" ]; then
  echo -e "${RED}Registration failed or user already exists. Trying login...${NC}"
  
  # 2. Login instead
  echo -e "\n${YELLOW}2. Logging in...${NC}"
  LOGIN_RESPONSE=$(curl -s -X POST "$API_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{
      "email": "testuser@example.com",
      "password": "Test123456!"
    }')
  
  echo "$LOGIN_RESPONSE" | jq '.'
  TOKEN=$(echo "$LOGIN_RESPONSE" | jq -r '.accessToken')
  
  if [ "$TOKEN" = "null" ] || [ -z "$TOKEN" ]; then
    echo -e "${RED}Failed to get token. Exiting.${NC}"
    exit 1
  fi
fi

echo -e "${GREEN}Token obtained successfully!${NC}"
echo -e "${BLUE}Token: ${TOKEN:0:50}...${NC}"

# 3. Create an article with image
echo -e "\n${YELLOW}3. Creating an article with image...${NC}"
CREATE_RESPONSE=$(curl -s -X POST "$API_URL/articles" \
  -H "Authorization: Bearer $TOKEN" \
  -F "title=Test Article $(date +%s)" \
  -F "content=This is a test article content. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua." \
  -F "excerpt=This is a test excerpt for the article." \
  -F "category=Technology" \
  -F "tags=test,article,demo,api" \
  -F "isPublished=true")

echo "$CREATE_RESPONSE" | jq '.'
ARTICLE_ID=$(echo "$CREATE_RESPONSE" | jq -r '.id')

if [ "$ARTICLE_ID" = "null" ] || [ -z "$ARTICLE_ID" ]; then
  echo -e "${RED}Failed to create article. Check errors above.${NC}"
else
  echo -e "${GREEN}Article created successfully! ID: $ARTICLE_ID${NC}"

  # 4. Get all articles
  echo -e "\n${YELLOW}4. Getting all articles...${NC}"
  curl -s -X GET "$API_URL/articles?page=1&limit=10" | jq '.'

  # 5. Get article by ID
  echo -e "\n${YELLOW}5. Getting article by ID: $ARTICLE_ID${NC}"
  curl -s -X GET "$API_URL/articles/$ARTICLE_ID" | jq '.'

  # 6. Get article by slug
  echo -e "\n${YELLOW}6. Getting article by slug...${NC}"
  SLUG=$(echo "$CREATE_RESPONSE" | jq -r '.slug')
  echo -e "Slug: $SLUG"
  curl -s -X GET "$API_URL/articles/slug/$SLUG" | jq '.'

  # 7. Get categories
  echo -e "\n${YELLOW}7. Getting all categories...${NC}"
  curl -s -X GET "$API_URL/articles/categories" | jq '.'

  # 8. Update article
  echo -e "\n${YELLOW}8. Updating article...${NC}"
  curl -s -X PUT "$API_URL/articles/$ARTICLE_ID" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
      "title": "Updated Test Article",
      "content": "This is updated content for the article. It has been modified successfully.",
      "category": "Updated Category",
      "tags": "updated,test,article"
    }' | jq '.'

  # 9. Increment view count
  echo -e "\n${YELLOW}9. Incrementing view count...${NC}"
  curl -s -X POST "$API_URL/articles/$ARTICLE_ID/view" \
    -H "Content-Type: application/json" | jq '.'

  # 10. Get article with updated view count
  echo -e "\n${YELLOW}10. Getting article with updated view count...${NC}"
  curl -s -X GET "$API_URL/articles/$ARTICLE_ID" | jq '.'

  # 11. Delete article (commented out for safety)
  echo -e "\n${YELLOW}11. Delete article (skipped for safety)...${NC}"
  echo -e "To delete: curl -X DELETE \"$API_URL/articles/$ARTICLE_ID\" -H \"Authorization: Bearer $TOKEN\""
  # Uncomment to actually delete:
  # curl -s -X DELETE "$API_URL/articles/$ARTICLE_ID" -H "Authorization: Bearer $TOKEN" | jq '.'
fi

echo -e "\n${BLUE}========================================${NC}"
echo -e "${GREEN}Tests completed!${NC}"
echo -e "${BLUE}========================================${NC}"
