#!/bin/bash

# Dashboard API Test Script
# This script tests all dashboard endpoints with different date filters

echo "========================================="
echo "DASHBOARD API TEST SCRIPT"
echo "========================================="

# Set base URL
BASE_URL="http://localhost:3000"

# Login credentials
EMAIL="testuser@example.com"
PASSWORD="Test123456!"

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print section headers
print_section() {
    echo ""
    echo "========================================="
    echo -e "${BLUE}$1${NC}"
    echo "========================================="
}

# Function to print test results
print_result() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✓ PASSED: $2${NC}"
    else
        echo -e "${RED}✗ FAILED: $2${NC}"
    fi
}

# Function to make API calls with token
call_api() {
    local method=$1
    local endpoint=$2
    local token=$3
    local data=$4
    
    if [ -n "$data" ]; then
        curl -s -X $method "$BASE_URL$endpoint" \
            -H "Authorization: Bearer $token" \
            -H "Content-Type: application/json" \
            -d "$data"
    else
        curl -s -X $method "$BASE_URL$endpoint" \
            -H "Authorization: Bearer $token"
    fi
}

# Step 1: Login to get token
print_section "Step 1: Login to get access token"

LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")

TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.accessToken')
USER_ID=$(echo $LOGIN_RESPONSE | jq -r '.user.id')

if [ "$TOKEN" != "null" ] && [ -n "$TOKEN" ]; then
    echo -e "${GREEN}✓ Login successful${NC}"
    echo "Token: ${TOKEN:0:50}..."
    echo "User ID: $USER_ID"
else
    echo -e "${RED}✗ Login failed${NC}"
    echo "Response: $LOGIN_RESPONSE"
    exit 1
fi

# Test all dashboard endpoints
print_section "Step 2: Testing Dashboard Endpoints"

# Array of test cases: "endpoint|description|query_params"
declare -a TESTS=(
    "/dashboard|Main Dashboard|?period=all"
    "/dashboard|Main Dashboard (Today)|?period=today"
    "/dashboard|Main Dashboard (This Week)|?period=week"
    "/dashboard|Main Dashboard (This Month)|?period=month"
    "/dashboard|Main Dashboard (This Quarter)|?period=quarter"
    "/dashboard|Main Dashboard (This Year)|?period=year"
    "/dashboard|Main Dashboard (Custom Dates)|?startDate=2024-01-01&endDate=2024-12-31"
    "/dashboard/summary|Summary Dashboard|?period=month"
    "/dashboard/revenue|Revenue Analytics|?period=month"
    "/dashboard/translator-performance|Translator Performance|?period=month"
    "/dashboard/client-analytics|Client Analytics|?period=month"
    "/dashboard/language-pair-stats|Language Pair Stats|?period=month"
    "/dashboard/recent-activity|Recent Activity|?limit=10"
)

for test in "${TESTS[@]}"; do
    IFS='|' read -r endpoint description query_params <<< "$test"
    
    echo ""
    echo -e "${YELLOW}Testing: $description${NC}"
    echo "Endpoint: $endpoint$query_params"
    
    RESPONSE=$(call_api "GET" "$endpoint$query_params" "$TOKEN")
    
    # Check if response is valid JSON
    if echo "$RESPONSE" | jq empty 2>/dev/null; then
        # Check for specific fields based on endpoint
        if [[ "$endpoint" == "/dashboard" ]] || [[ "$endpoint" == "/dashboard/summary" ]]; then
            # Check for counts and financials
            HAS_COUNTS=$(echo "$RESPONSE" | jq '.counts' 2>/dev/null)
            HAS_FINANCIALS=$(echo "$RESPONSE" | jq '.financials' 2>/dev/null)
            
            if [ "$HAS_COUNTS" != "null" ] && [ "$HAS_FINANCIALS" != "null" ]; then
                print_result 0 "$description - Valid dashboard response"
                # Show key metrics
                echo -e "${GREEN}  Total Users: $(echo $RESPONSE | jq -r '.counts.users.total')${NC}"
                echo -e "${GREEN}  Total Invoices: $(echo $RESPONSE | jq -r '.counts.invoices.total')${NC}"
                echo -e "${GREEN}  Total Revenue: $(echo $RESPONSE | jq -r '.financials.totalRevenue')${NC}"
            else
                print_result 1 "$description - Missing counts or financials"
                echo "Response: $RESPONSE"
            fi
        elif [[ "$endpoint" == "/dashboard/revenue" ]]; then
            HAS_BY_STATUS=$(echo "$RESPONSE" | jq '.byStatus' 2>/dev/null)
            if [ "$HAS_BY_STATUS" != "null" ]; then
                print_result 0 "$description - Valid revenue analytics"
                echo -e "${GREEN}  Revenue by Status: $(echo $RESPONSE | jq '.byStatus | length') entries${NC}"
            else
                print_result 1 "$description - Missing byStatus data"
            fi
        elif [[ "$endpoint" == "/dashboard/translator-performance" ]]; then
            HAS_PERFORMANCE=$(echo "$RESPONSE" | jq '.byPurchaseOrderValue' 2>/dev/null)
            if [ "$HAS_PERFORMANCE" != "null" ]; then
                print_result 0 "$description - Valid translator performance"
                echo -e "${GREEN}  Translators: $(echo $RESPONSE | jq '.byPurchaseOrderValue | length')${NC}"
            else
                print_result 1 "$description - Missing performance data"
            fi
        elif [[ "$endpoint" == "/dashboard/client-analytics" ]]; then
            HAS_CLIENTS=$(echo "$RESPONSE" | jq '.topClients' 2>/dev/null)
            if [ "$HAS_CLIENTS" != "null" ]; then
                print_result 0 "$description - Valid client analytics"
                echo -e "${GREEN}  Top Clients: $(echo $RESPONSE | jq '.topClients | length')${NC}"
            else
                print_result 1 "$description - Missing client data"
            fi
        elif [[ "$endpoint" == "/dashboard/language-pair-stats" ]]; then
            HAS_PAIRS=$(echo "$RESPONSE" | jq '.[0]' 2>/dev/null)
            if [ "$HAS_PAIRS" != "null" ] || [ "$(echo "$RESPONSE" | jq 'length')" -eq 0 ]; then
                print_result 0 "$description - Valid language pair stats"
                echo -e "${GREEN}  Language Pairs: $(echo $RESPONSE | jq 'length')${NC}"
            else
                print_result 1 "$description - Invalid response format"
            fi
        elif [[ "$endpoint" == "/dashboard/recent-activity" ]]; then
            HAS_ACTIVITIES=$(echo "$RESPONSE" | jq '.[0]' 2>/dev/null)
            if [ "$HAS_ACTIVITIES" != "null" ] || [ "$(echo "$RESPONSE" | jq 'length')" -eq 0 ]; then
                print_result 0 "$description - Valid recent activity"
                echo -e "${GREEN}  Activities: $(echo $RESPONSE | jq 'length')${NC}"
            else
                print_result 1 "$description - Invalid response format"
            fi
        else
            print_result 0 "$description - Valid response"
        fi
    else
        print_result 1 "$description - Invalid JSON response"
        echo "Response: $RESPONSE"
    fi
done

# Test authentication
print_section "Step 3: Testing Authentication"

# Test without token
echo "Testing without token (should return 401):"
RESPONSE=$(curl -s -w "\n%{http_code}" -X GET "$BASE_URL/dashboard?period=today" -H "Content-Type: application/json")
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
if [ "$HTTP_CODE" = "401" ]; then
    print_result 0 "Authentication required - returns 401"
else
    print_result 1 "Authentication required - Expected 401, got $HTTP_CODE"
fi

# Test with invalid token
echo ""
echo "Testing with invalid token (should return 401):"
RESPONSE=$(curl -s -w "\n%{http_code}" -X GET "$BASE_URL/dashboard?period=today" -H "Authorization: Bearer invalid_token" -H "Content-Type: application/json")
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
if [ "$HTTP_CODE" = "401" ]; then
    print_result 0 "Invalid token - returns 401"
else
    print_result 1 "Invalid token - Expected 401, got $HTTP_CODE"
fi

print_section "Test Summary"
echo -e "${GREEN}All dashboard API tests completed!${NC}"
echo ""
echo "Available endpoints tested:"
echo "  - GET /dashboard (with period filters)"
echo "  - GET /dashboard/summary"
echo "  - GET /dashboard/revenue"
echo "  - GET /dashboard/translator-performance"
echo "  - GET /dashboard/client-analytics"
echo "  - GET /dashboard/language-pair-stats"
echo "  - GET /dashboard/recent-activity"
echo ""
echo "Filters supported:"
echo "  - period: today, week, month, quarter, year, all"
echo "  - startDate: ISO date string"
echo "  - endDate: ISO date string"
echo "  - limit: number (for recent activity)"
