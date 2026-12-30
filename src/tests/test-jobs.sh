#!/bin/bash

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'

TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6InJheWZhbmVAZ21haWwuY29tIiwic3ViIjoxNSwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzgzNzY5NTgwLCJleHAiOjE3ODQzNzQzODB9.SpfWXBaLqd_oJj34k5fdn5D3AtrMszk7BuZxBG_C7Ow"
BASE_URL="http://localhost:3000"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}      TESTING JOBS API${NC}"
echo -e "${BLUE}========================================${NC}"

# Create test file
echo "Test resume content" > ./test-cv.txt

# 1. CREATE JOB
echo -e "\n${YELLOW}[1] Creating Job...${NC}"
curl -s -X POST $BASE_URL/jobs \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "title": "Senior Translator",
    "description": "We need a translator.",
    "company": "EWT",
    "location": "Blantyre",
    "jobType": "Full-time",
    "category": "Translation",
    "requirements": "5 years experience",
    "status": "published",
    "applicationDeadline": "2026-12-31"
  }' | jq '{id, title, status}'

# 2. GET ALL JOBS
echo -e "\n${YELLOW}[2] Getting All Jobs...${NC}"
curl -s -X GET $BASE_URL/jobs \
  -H "Authorization: Bearer $TOKEN" | jq '.[] | {id, title}'

# 3. APPLY FOR JOB (using the latest job ID)
echo -e "\n${YELLOW}[3] Applying for Job...${NC}"
curl -s -X POST $BASE_URL/jobs/4/apply \
  -H "Authorization: Bearer $TOKEN" \
  -F "coverLetter=I am applying for this position." \
  -F "resume=@./test-cv.txt" | jq '{id, jobId, status}'

# 4. GET MY APPLICATIONS
echo -e "\n${YELLOW}[4] My Applications...${NC}"
curl -s -X GET $BASE_URL/jobs/applications/my \
  -H "Authorization: Bearer $TOKEN" | jq '.[] | {id, jobId, status}'

# 5. UPDATE APPLICATION STATUS
echo -e "\n${YELLOW}[5] Updating Application Status...${NC}"
curl -s -X PUT $BASE_URL/jobs/applications/1/status \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"status":"reviewing","adminNotes":"Under review"}' | jq '{id, status}'

# Clean up
rm -f ./test-cv.txt

echo -e "\n${GREEN}========================================${NC}"
echo -e "${GREEN}      TEST COMPLETE${NC}"
echo -e "${GREEN}========================================${NC}"
