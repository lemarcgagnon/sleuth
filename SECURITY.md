# Security Features

This application has been built with security as a top priority. Below are the security measures implemented:

## 🛡️ Security Features Implemented

### 1. **NoSQL Injection Protection**
- All MongoDB ObjectIDs are validated before queries
- Strict type checking prevents malicious query objects
- Invalid IDs are logged and rejected

**Example:**
```javascript
// Protected against:
{ conversationId: {"$ne": null} }  // ❌ Blocked

// Only accepts:
{ conversationId: "507f1f77bcf86cd799439011" }  // ✅ Valid
```

### 2. **XSS (Cross-Site Scripting) Protection**
- All user inputs are sanitized using DOMPurify
- HTML tags and scripts are stripped from messages
- React's built-in XSS protection is maintained

**Features:**
- Message content sanitization
- Conversation name sanitization
- No `dangerouslySetInnerHTML` usage

### 3. **Rate Limiting**
Critical for cost control and DoS prevention.

**Limits:**
- **Chat API**: 10 messages per minute per IP
- **Other APIs**: 100 requests per minute per IP

**Response when limited:**
```json
{
  "error": "Too many messages. Please wait 45 seconds.",
  "retryAfter": 45
}
```

### 4. **Input Validation**
All inputs are validated before processing:

- **Messages**: Max 10,000 characters
- **Conversation names**: Max 200 characters
- **Required fields**: Checked and sanitized
- **Type validation**: Strict type checking

### 5. **CORS Configuration**
Properly configured CORS headers:

```javascript
Access-Control-Allow-Origin: http://localhost:3000
Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS
```

**Production**: Set `ALLOWED_ORIGIN` environment variable to your domain.

### 6. **Security Headers**
Additional security headers:

- `X-Content-Type-Options: nosniff` - Prevents MIME sniffing
- `X-Frame-Options: DENY` - Prevents clickjacking
- `X-XSS-Protection: 1; mode=block` - XSS filter
- `Referrer-Policy: strict-origin-when-cross-origin`

### 7. **Security Logging**
All security events are logged:

- Rate limit exceeded
- Invalid ObjectIDs
- Failed validations
- Successful/failed chat requests

**Log format:**
```
[SECURITY] 2025-01-18T12:34:56.789Z - RATE_LIMIT_EXCEEDED: {
  endpoint: "/api/chat",
  clientId: "192.168.1.1",
  retryAfter: 45
}
```

## 🔒 API Key Security

### Critical: Protect Your API Keys

1. **Never commit `.env.local` to Git**
   - Already in `.gitignore`
   - Check with: `git status`

2. **Rotate Keys Regularly**
   - Regenerate API keys monthly
   - Update in Settings UI

3. **Use Environment Variables**
   ```bash
   GROK_API_KEY=your-key-here
   MONGODB_URI=your-mongo-uri
   ```

## 🚨 Emergency: Key Exposed

If you accidentally expose your API key:

1. **Immediately revoke the key** at the provider's console
2. **Generate a new key**
3. **Update `.env.local`**
4. **Check billing** for unexpected charges
5. **Review security logs** for suspicious activity

## 📊 Security Monitoring

### Recommended monitoring:

1. **API Usage**
   - Monitor LLM API costs
   - Set up billing alerts

2. **Security Logs**
   - Review `[SECURITY]` logs daily
   - Watch for patterns of attacks

3. **Rate Limit Hits**
   - Frequent rate limits may indicate:
     - Bot attacks
     - User frustration (adjust limits)
     - Need for authentication

## 🔐 Future Security Enhancements

Consider implementing:

1. **Authentication**
   - User login/registration
   - JWT tokens
   - Session management

2. **Authorization**
   - User-specific conversations
   - Role-based access control

3. **Enhanced Rate Limiting**
   - Redis-based rate limiting (for scaling)
   - Per-user rate limits
   - Different limits for different endpoints

4. **API Key Encryption**
   - Encrypt API keys in database
   - Use environment-specific keys

5. **Audit Logging**
   - Detailed audit trails
   - Compliance logging
   - Log retention policies

## 🧪 Security Testing

### Test security features:

```bash
# Test rate limiting
for i in {1..15}; do
  curl -X POST http://localhost:3000/api/chat \
    -H "Content-Type: application/json" \
    -d '{"message":"test","conversationId":"valid-id"}'
done

# Test NoSQL injection
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"test","conversationId":{"$ne":null}}'

# Test XSS
curl -X POST http://localhost:3000/api/conversations \
  -H "Content-Type: application/json" \
  -d '{"name":"<script>alert(1)</script>"}'
```

## 📚 Security Best Practices

1. **Keep Dependencies Updated**
   ```bash
   npm audit
   npm audit fix
   ```

2. **Use HTTPS in Production**
   - Never use HTTP for production
   - SSL/TLS certificates required

3. **Environment Separation**
   - Different keys for dev/staging/prod
   - Never use production keys in development

4. **Regular Backups**
   - Backup MongoDB regularly
   - Test restoration procedures

5. **Security Reviews**
   - Code reviews for security
   - Penetration testing
   - Security audits

## 🆘 Reporting Security Issues

If you discover a security vulnerability:

1. **DO NOT** open a public issue
2. Email: [Your security email]
3. Include:
   - Description of vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if any)

## 📖 Additional Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [MongoDB Security Checklist](https://docs.mongodb.com/manual/administration/security-checklist/)
- [Next.js Security Headers](https://nextjs.org/docs/advanced-features/security-headers)
