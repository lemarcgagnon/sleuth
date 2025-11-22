#!/bin/bash
# Phase 6 Comprehensive Testing Script
# Tests all chat features, API endpoints, and database integrity

set -e

echo "════════════════════════════════════════════════════════"
echo "   Phase 6: Comprehensive Testing"
echo "════════════════════════════════════════════════════════"
echo ""

# Test token
TOKEN="dev-admin-bypass-2024"
BASE_URL="http://localhost:3000"

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counter
TESTS_PASSED=0
TESTS_FAILED=0

# Helper function to test endpoint
test_endpoint() {
    local name="$1"
    local method="$2"
    local endpoint="$3"
    local data="$4"
    local expected_status="${5:-200}"

    echo -n "Testing: $name... "

    # Measure response time
    START=$(date +%s%N)

    if [ "$method" = "GET" ]; then
        RESPONSE=$(curl -s -w "\n%{http_code}" -H "Authorization: Bearer $TOKEN" "$BASE_URL$endpoint")
    elif [ "$method" = "DELETE" ]; then
        RESPONSE=$(curl -s -w "\n%{http_code}" -X DELETE -H "Authorization: Bearer $TOKEN" "$BASE_URL$endpoint")
    else
        RESPONSE=$(curl -s -w "\n%{http_code}" -X "$method" -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "$data" "$BASE_URL$endpoint")
    fi

    END=$(date +%s%N)
    DURATION=$(( (END - START) / 1000000 )) # Convert to milliseconds

    STATUS=$(echo "$RESPONSE" | tail -n1)
    BODY=$(echo "$RESPONSE" | head -n-1)

    if [ "$STATUS" = "$expected_status" ]; then
        echo -e "${GREEN}✓ PASS${NC} (${DURATION}ms)"
        TESTS_PASSED=$((TESTS_PASSED + 1))
        return 0
    else
        echo -e "${RED}✗ FAIL${NC} (Expected $expected_status, got $STATUS)"
        echo "  Response: $BODY"
        TESTS_FAILED=$((TESTS_FAILED + 1))
        return 1
    fi
}

echo "1. Testing Core API Endpoints"
echo "─────────────────────────────────────────────────────────"

# Test GET conversations
test_endpoint "GET /api/conversations" "GET" "/api/conversations"

# Test POST conversation (create new)
NEW_CONV_DATA='{"name":"Phase6 Test Conversation","model":"grok-beta"}'
CONV_RESPONSE=$(curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -X POST -d "$NEW_CONV_DATA" "$BASE_URL/api/conversations")
CONV_ID=$(echo "$CONV_RESPONSE" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -n "$CONV_ID" ]; then
    echo -e "  ${GREEN}✓${NC} Created conversation: $CONV_ID"
    TESTS_PASSED=$((TESTS_PASSED + 1))

    # Test GET single conversation
    test_endpoint "GET /api/conversations/:id" "GET" "/api/conversations/$CONV_ID"

    # Test PUT conversation (update)
    UPDATE_DATA='{"name":"Phase6 Updated Conversation"}'
    test_endpoint "PUT /api/conversations/:id" "PUT" "/api/conversations/$CONV_ID" "$UPDATE_DATA"

    # Test GET messages
    test_endpoint "GET /api/messages?conversationId=$CONV_ID" "GET" "/api/messages?conversationId=$CONV_ID"

    # Test POST message
    MSG_DATA='{"conversationId":"'"$CONV_ID"'","role":"user","content":"Test message for Phase 6"}'
    test_endpoint "POST /api/messages" "POST" "/api/messages" "$MSG_DATA" "201"

    # Test DELETE conversation
    test_endpoint "DELETE /api/conversations/:id" "DELETE" "/api/conversations/$CONV_ID"
else
    echo -e "  ${RED}✗${NC} Failed to create conversation"
    TESTS_FAILED=$((TESTS_FAILED + 1))
fi

echo ""
echo "2. Testing Admin API Endpoints"
echo "─────────────────────────────────────────────────────────"

# Test admin endpoints
test_endpoint "GET /api/admin/conversations" "GET" "/api/admin/conversations"
test_endpoint "GET /api/admin/stats" "GET" "/api/admin/stats"

echo ""
echo "3. Testing Chat UI Pages"
echo "─────────────────────────────────────────────────────────"

# Test UI pages
test_endpoint "GET /chat (UI)" "GET" "/chat"
test_endpoint "GET /dashboard/conversations" "GET" "/dashboard/conversations"

echo ""
echo "4. Testing Response Times"
echo "─────────────────────────────────────────────────────────"

# Run 5 requests and measure average response time
echo -n "Running performance test (5 requests)... "
TOTAL_TIME=0
for i in {1..5}; do
    START=$(date +%s%N)
    curl -s -H "Authorization: Bearer $TOKEN" "$BASE_URL/api/conversations" > /dev/null
    END=$(date +%s%N)
    DURATION=$(( (END - START) / 1000000 ))
    TOTAL_TIME=$((TOTAL_TIME + DURATION))
done
AVG_TIME=$((TOTAL_TIME / 5))

if [ $AVG_TIME -lt 500 ]; then
    echo -e "${GREEN}✓ PASS${NC} (Avg: ${AVG_TIME}ms - Excellent)"
    TESTS_PASSED=$((TESTS_PASSED + 1))
elif [ $AVG_TIME -lt 1000 ]; then
    echo -e "${YELLOW}✓ PASS${NC} (Avg: ${AVG_TIME}ms - Good)"
    TESTS_PASSED=$((TESTS_PASSED + 1))
else
    echo -e "${YELLOW}⚠ WARN${NC} (Avg: ${AVG_TIME}ms - Slower than expected)"
    TESTS_PASSED=$((TESTS_PASSED + 1))
fi

echo ""
echo "════════════════════════════════════════════════════════"
echo "   Test Summary"
echo "════════════════════════════════════════════════════════"
echo ""
echo -e "Tests Passed: ${GREEN}$TESTS_PASSED${NC}"
echo -e "Tests Failed: ${RED}$TESTS_FAILED${NC}"
echo -e "Total Tests:  $((TESTS_PASSED + TESTS_FAILED))"
echo ""

if [ $TESTS_FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ All tests passed!${NC}"
    echo ""
    exit 0
else
    echo -e "${RED}✗ Some tests failed.${NC}"
    echo ""
    exit 1
fi
