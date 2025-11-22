# API Error Localization

This document explains how to use locale-aware error responses in API routes.

## Overview

The i18n system provides helpers to return localized error messages in API routes. This ensures users receive error messages in their preferred language.

## Helper Functions

### `getLocaleFromRequest(request)`
Extracts the user's preferred locale from the request headers.

**Sources** (in priority order):
1. `X-Locale` custom header
2. `Accept-Language` header
3. Defaults to `en`

### `getErrorMessage(key, locale, params)`
Gets a localized error message from the translation files.

**Parameters:**
- `key` (string): Translation key (e.g., 'auth.invalid_credentials')
- `locale` (string): Locale code (en, es, fr)
- `params` (object): Optional parameters for interpolation

**Returns:** Localized error message

### `createErrorResponse(key, status, request, params)`
Creates a NextResponse with a localized error message.

**Parameters:**
- `key` (string): Translation key
- `status` (number): HTTP status code
- `request` (Request): Next.js request object
- `params` (object): Optional parameters

**Returns:** NextResponse with localized error

## Usage Examples

### Basic Usage

```javascript
import { createErrorResponse, getLocaleFromRequest } from '@/lib/i18n/api-errors';

export async function POST(request) {
  try {
    // Validate input
    if (!email) {
      return await createErrorResponse('auth.invalid_credentials', 401, request);
    }

    // Your logic here...

  } catch (error) {
    return await createErrorResponse('general.server', 500, request);
  }
}
```

### With Parameter Interpolation

```javascript
// For messages with placeholders like "Please wait {seconds} seconds"
return await createErrorResponse(
  'auth.rate_limit',
  429,
  request,
  { seconds: rateLimitResult.retryAfter }
);
```

### Manual Locale Handling

```javascript
import { getLocaleFromRequest, getErrorMessage } from '@/lib/i18n/api-errors';

export async function POST(request) {
  const locale = getLocaleFromRequest(request);

  // Get localized message
  const message = await getErrorMessage('auth.account_suspended', locale);

  // Use in custom response
  return NextResponse.json(
    { error: message, code: 'ACCOUNT_SUSPENDED' },
    { status: 403 }
  );
}
```

## Available Error Keys

### General Errors
- `general.unknown` - An unknown error occurred
- `general.server` - Server error
- `general.network` - Network error
- `general.not_found` - Not found
- `general.unauthorized` - Unauthorized

### Authentication Errors
- `auth.invalid_credentials` - Invalid email or password
- `auth.account_suspended` - Account is suspended
- `auth.account_deleted` - Account not found
- `auth.failed_to_login` - Failed to login
- `auth.rate_limit` - Too many login attempts (supports {seconds})

### Validation Errors
- `validation.invalid_email` - Invalid email address
- `validation.invalid_object_id` - Invalid ID format
- `validation.message_required` - Message cannot be empty
- `validation.message_too_long` - Message is too long

### Chat Errors
- `chat.conversation_not_found` - Conversation not found
- `chat.failed_to_process` - Failed to process chat
- `chat.no_provider_configured` - No LLM provider configured
- `chat.provider_config_error` - Provider configuration error (supports {error})
- `chat.company_credits_insufficient` - Company has insufficient credits
- `chat.user_budget_exceeded` - User budget limit exceeded

### API Errors
- `api.rate_limit` - Too many requests
- `api.rate_limit_with_time` - Too many messages (supports {seconds})
- `api.insufficient_tokens` - Insufficient tokens
- `api.quota_exceeded` - Quota exceeded

See `/locales/*/errors.json` for the complete list.

## Client-Side Usage

Clients should send their preferred locale in requests:

```javascript
// Using custom header
fetch('/api/endpoint', {
  headers: {
    'X-Locale': 'fr',
    'Content-Type': 'application/json'
  }
});

// Or rely on Accept-Language (set automatically by browsers)
fetch('/api/endpoint', {
  headers: {
    'Accept-Language': 'es',
    'Content-Type': 'application/json'
  }
});
```

## Adding New Error Messages

1. **Add to English** (`locales/en/errors.json`):
   ```json
   {
     "auth": {
       "new_error": "Your new error message"
     }
   }
   ```

2. **Translate to Spanish** (`locales/es/errors.json`):
   ```json
   {
     "auth": {
       "new_error": "Su nuevo mensaje de error"
     }
   }
   ```

3. **Translate to French** (`locales/fr/errors.json`):
   ```json
   {
     "auth": {
       "new_error": "Votre nouveau message d'erreur"
     }
   }
   ```

4. **Use in API route**:
   ```javascript
   return await createErrorResponse('auth.new_error', 400, request);
   ```

## Migration Guide

To migrate existing hardcoded error messages:

**Before:**
```javascript
return NextResponse.json(
  { error: "Invalid conversation ID" },
  { status: 400 }
);
```

**After:**
```javascript
return await createErrorResponse(
  'validation.invalid_object_id',
  400,
  request
);
```

## Best Practices

1. **Always use translation keys** instead of hardcoded strings
2. **Send locale headers** from the client
3. **Test in all locales** before deploying
4. **Keep messages concise** and user-friendly
5. **Use parameter interpolation** for dynamic values
6. **Group related errors** under logical namespaces

## Testing

Test error localization:

```bash
# English (default)
curl http://localhost:3000/api/endpoint

# Spanish
curl -H "X-Locale: es" http://localhost:3000/api/endpoint

# French
curl -H "X-Locale: fr" http://localhost:3000/api/endpoint
```
