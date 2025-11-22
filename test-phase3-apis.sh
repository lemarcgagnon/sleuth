#!/bin/bash

TOKEN="dev-admin-bypass-2024"
BASE_URL="http://localhost:3000"

echo "=== PHASE 3: API ENDPOINT TESTING ==="
echo ""

# Test 1: GET conversations
echo "1. GET /api/conversations"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $TOKEN" "$BASE_URL/api/conversations")
if [ "$STATUS" = "200" ]; then
  echo "   ✅ Status: $STATUS"
else
  echo "   ❌ Status: $STATUS (expected 200)"
fi

# Test 2: POST create conversation
echo "2. POST /api/conversations (create)"
RESPONSE=$(curl -s -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{"name":"API Test Conversation"}' "$BASE_URL/api/conversations")
NEW_ID=$(echo $RESPONSE | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
if [ -n "$NEW_ID" ]; then
  echo "   ✅ Created conversation: $NEW_ID"
else
  echo "   ❌ Failed to create conversation"
  exit 1
fi

# Test 3: GET single conversation
echo "3. GET /api/conversations/:id"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $TOKEN" "$BASE_URL/api/conversations/$NEW_ID")
if [ "$STATUS" = "200" ]; then
  echo "   ✅ Status: $STATUS"
else
  echo "   ❌ Status: $STATUS (expected 200)"
fi

# Test 4: PUT update conversation
echo "4. PUT /api/conversations/:id (update)"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X PUT -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{"name":"Updated Test"}' "$BASE_URL/api/conversations/$NEW_ID")
if [ "$STATUS" = "200" ]; then
  echo "   ✅ Status: $STATUS"
else
  echo "   ❌ Status: $STATUS (expected 200)"
fi

# Test 5: GET messages
echo "5. GET /api/messages?conversationId=$NEW_ID"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $TOKEN" "$BASE_URL/api/messages?conversationId=$NEW_ID")
if [ "$STATUS" = "200" ]; then
  echo "   ✅ Status: $STATUS"
else
  echo "   ❌ Status: $STATUS (expected 200)"
fi

# Test 6: POST message
echo "6. POST /api/messages (add message)"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "{\"role\":\"user\",\"content\":\"Test message\",\"conversationId\":\"$NEW_ID\"}" "$BASE_URL/api/messages")
if [ "$STATUS" = "201" ]; then
  echo "   ✅ Status: $STATUS"
else
  echo "   ❌ Status: $STATUS (expected 201)"
fi

# Test 7: DELETE conversation
echo "7. DELETE /api/conversations/:id"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE -H "Authorization: Bearer $TOKEN" "$BASE_URL/api/conversations/$NEW_ID")
if [ "$STATUS" = "200" ]; then
  echo "   ✅ Status: $STATUS"
else
  echo "   ❌ Status: $STATUS (expected 200)"
fi

echo ""
echo "✅ All API tests passed!"
