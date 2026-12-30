#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6InJheWZhbmVAZ21haWwuY29tIiwic3ViIjoxNSwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzgzNzY5NTgwLCJleHAiOjE3ODQzNzQzODB9.SpfWXBaLqd_oJj34k5fdn5D3AtrMszk7BuZxBG_C7Ow"
BASE_URL="http://localhost:3000"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}      TESTING JOBS API${NC}"
echo -e "${BLUE}========================================${NC}"

# 1. Create a Job
echo -e "\n${YELLOW}[1] Creating a Job...${NC}"
curl -X POST $BASE_URL/jobs \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "title": "Senior Translator - English to Chichewa",
    "description": "We are looking for an experienced translator to join our team.",
    "company": "EarthWide Translations Ltd",
    "location": "Blantyre, Malawi",
    "jobType": "Full-time",
    "category": "Translation",
    "requirements": "Minimum 5 years of translation experience\nNative Chichewa speaker\nFluency in English",
    "responsibilities": "Translate documents from English to Chichewa\nProofread translations",
    "benefits": "Competitive salary\nFlexible working hours",
    "salaryMin": 500000,
    "salaryMax": 1000000,
    "currency": "MWK",
    "isRemote": true,
    "status": "published",
    "applicationDeadline": "2026-12-31"
  }' | jq '.'

# 2. Get All Jobs
echo -e "\n${YELLOW}[2] Getting All Jobs...${NC}"
curl -X GET $BASE_URL/jobs | jq '.'

# 3. Get Job by ID
echo -e "\n${YELLOW}[3] Getting Job ID 1...${NC}"
curl -X GET $BASE_URL/jobs/1 | jq '.'

# 4. Apply for Job
echo -e "\n${YELLOW}[4] Applying for Job...${NC}"
echo "Test resume content" > /tmp/test-resume.txt
curl -X POST $BASE_URL/jobs/1/apply \
  -H "Authorization: Bearer $TOKEN" \
  -F "coverLetter=Dear Hiring Team, I am very interested in this position. I have 5 years of translation experience." \
  -F "portfolioUrl=https://github.com/portfolio" \
  -F "resume=@/tmp/test-resume.txt" | jq '.'

# 5. Get My Applications
echo -e "\n${YELLOW}[5] Getting My Applications...${NC}"
curl -X GET $BASE_URL/jobs/applications/my \
  -H "Authorization: Bearer $TOKEN" | jq '.'

# 6. Get Job Applications (Admin)
echo -e "\n${YELLOW}[6] Getting All Applications for Job 1 (Admin)...${NC}"
curl -X GET $BASE_URL/jobs/1/applications \
  -H "Authorization: Bearer $TOKEN" | jq '.'

# 7. Update Application Status
echo -e "\n${YELLOW}[7] Updating Application Status to REVIEWING...${NC}"
curl -X PUT $BASE_URL/jobs/applications/1/status \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "status": "reviewing",
    "adminNotes": "Your application is under review."
  }' | jq '.'

# 8. Update Job
echo -e "\n${YELLOW}[8] Updating Job...${NC}"
curl -X PUT $BASE_URL/jobs/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "title": "Updated: Senior Translator",
    "salaryMax": 1200000
  }' | jq '.'

# 9. Withdraw Application (Optional)
echo -e "\n${YELLOW}[9] Withdrawing Application...${NC}"
curl -X DELETE $BASE_URL/jobs/applications/1/withdraw \
  -H "Authorization: Bearer $TOKEN"

echo -e "\n${GREEN}========================================${NC}"
echo -e "${GREEN}      TEST COMPLETE${NC}"
echo -e "${GREEN}========================================${NC}"
