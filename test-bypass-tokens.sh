#!/bin/bash

# Test script for dev bypass tokens
# Tests all three roles against various endpoints

BASE_URL="http://localhost:3000"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo "=================================="
echo "  Dev Bypass Token Test Suite"
echo "=================================="
echo ""

# Test function
test_endpoint() {
    local role=$1
    local token=$2
    local endpoint=$3
    local method=${4:-GET}
    local expected=${5:-200}

    echo -n "Testing $role → $endpoint ... "

    response=$(curl -s -w "\n%{http_code}" -X $method "$BASE_URL$endpoint" \
        -H "Authorization: Bearer $token" \
        -H "Content-Type: application/json" 2>&1)

    status_code=$(echo "$response" | tail -n1)

    if [ "$status_code" = "$expected" ]; then
        echo -e "${GREEN}✓ PASS${NC} (${status_code})"
    else
        echo -e "${RED}✗ FAIL${NC} (expected ${expected}, got ${status_code})"
    fi
}

# Test tokens
ADMIN_TOKEN="dev-admin-bypass-2024"
MANAGER_TOKEN="dev-manager-bypass-2024"
USER_TOKEN="dev-user-bypass-2024"

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}Testing ADMIN Token${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
test_endpoint "ADMIN" "$ADMIN_TOKEN" "/api/me" "GET" "200"
test_endpoint "ADMIN" "$ADMIN_TOKEN" "/api/admin/companies" "GET" "200"
test_endpoint "ADMIN" "$ADMIN_TOKEN" "/api/admin/usage" "GET" "200"
test_endpoint "ADMIN" "$ADMIN_TOKEN" "/api/company/users" "GET" "200"
echo ""

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}Testing MANAGER Token${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
test_endpoint "MANAGER" "$MANAGER_TOKEN" "/api/me" "GET" "200"
test_endpoint "MANAGER" "$MANAGER_TOKEN" "/api/company/users" "GET" "200"
test_endpoint "MANAGER" "$MANAGER_TOKEN" "/api/company/budgets" "GET" "200"
test_endpoint "MANAGER" "$MANAGER_TOKEN" "/api/admin/companies" "GET" "403"
echo ""

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}Testing USER Token${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
test_endpoint "USER" "$USER_TOKEN" "/api/me" "GET" "200"
test_endpoint "USER" "$USER_TOKEN" "/api/me/budget" "GET" "200"
test_endpoint "USER" "$USER_TOKEN" "/api/me/usage" "GET" "200"
test_endpoint "USER" "$USER_TOKEN" "/api/company/users" "GET" "403"
test_endpoint "USER" "$USER_TOKEN" "/api/admin/companies" "GET" "403"
test_endpoint "USER" "$USER_TOKEN" "/api/conversations" "GET" "200"
test_endpoint "USER" "$USER_TOKEN" "/api/chat" "POST" "400" # Expected 400 (Missing body)
echo ""

echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}Test Suite Complete!${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo "Summary:"
echo "• All ADMIN endpoints should PASS (200)"
echo "• MANAGER should access company endpoints (200) but FAIL admin (403)"
echo "• USER should access personal endpoints (200) but FAIL company/admin (403)"
echo ""
echo "Visit: http://localhost:3000/dev-login.html for UI testing"
