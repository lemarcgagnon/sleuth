# Testing Accounts - Dashboard Testing

## Summary

Test accounts have been successfully created for comprehensive dashboard testing across all three user levels: Admin, Manager, and User.

## Account Statistics

- **Total Users:** 133
- **Admin:** 1
- **Managers:** 32
- **Regular Users:** 100
  - 96 users assigned to companies (3 per manager)
  - 4 solo users (not associated with any company)
- **Companies:** 32

## Universal Test Password

**All test accounts use the same password for easy testing:**

```
Test123!
```

## Account Details

### Admin Account
- **Email:** admin@test.com
- **Role:** Admin
- **Access:** Full system access
- **Company:** None

### Manager Accounts (32 total)
Each manager has their own company with 3 assigned users.

**Email Pattern:** manager1@test.com to manager32@test.com

**Sample Manager Accounts:**
- manager1@test.com → Test Company 1
- manager2@test.com → Test Company 2
- manager5@test.com → Test Company 5
- manager10@test.com → Test Company 10
- manager15@test.com → Test Company 15
- manager20@test.com → Test Company 20
- manager25@test.com → Test Company 25
- manager30@test.com → Test Company 30
- manager32@test.com → Test Company 32

### Regular User Accounts (100 total)

#### Company-Assigned Users (96)
Users 1-96 are assigned to companies in groups of 3.

**Email Pattern:** user1@test.com to user96@test.com

**Distribution:**
- Test Company 1: user1, user2, user3
- Test Company 2: user4, user5, user6
- Test Company 3: user7, user8, user9
- ... (continues for all 32 companies)
- Test Company 32: user94, user95, user96

**Sample User Accounts:**
- user1@test.com → Test Company 1
- user2@test.com → Test Company 1
- user10@test.com → Test Company 4
- user25@test.com → Test Company 9
- user50@test.com → Test Company 17
- user96@test.com → Test Company 32

#### Solo Users (4)
Users not associated with any company.

**Email Pattern:** solo1@test.com to solo4@test.com
- solo1@test.com
- solo2@test.com
- solo3@test.com
- solo4@test.com

## Company Details

### Company Structure
Each of the 32 companies has:
- 1 Manager
- 3 Regular Users

**Company Names:** Test Company 1 through Test Company 32

### Company Plans Distribution
Companies are assigned different plans for testing:
- **Free Plan:** Most companies
- **Starter Plan:** Every 3rd company
- **Pro Plan:** Every 4th company

## Testing Scenarios

### Admin Dashboard Testing
Login as admin@test.com to test:
- View all companies
- View all users across companies
- Manage all managers and users
- System-wide analytics
- Company creation and management

### Manager Dashboard Testing
Login as any manager (e.g., manager1@test.com) to test:
- View only their company's users
- Manage their 3 assigned users
- Company-specific analytics
- User invitation and approval workflows
- Cannot see other companies' data

### User Dashboard Testing
Login as any user (e.g., user1@test.com) to test:
- Personal dashboard view
- Limited access compared to managers
- Own profile management
- Usage statistics

### Solo User Testing
Login as any solo user (e.g., solo1@test.com) to test:
- User without company affiliation
- Independent user workflows
- Different permission sets

## Quick Test Logins

### Basic Testing
```
Admin:    admin@test.com     | Password: Test123!
Manager:  manager1@test.com  | Password: Test123!
User:     user1@test.com     | Password: Test123!
Solo:     solo1@test.com     | Password: Test123!
```

### Cross-Company Testing
```
Manager A: manager1@test.com  (Test Company 1)
Manager B: manager2@test.com  (Test Company 2)
User A1:   user1@test.com     (Test Company 1)
User A2:   user2@test.com     (Test Company 1)
User B1:   user4@test.com     (Test Company 2)
```

## User Properties

All test accounts have:
- ✅ Email verified: `true`
- ✅ Status: `active`
- ✅ Terms accepted: `true`
- ✅ Password: `Test123!`
- ✅ Phone numbers: Generated (+1-555-XXXX format)
- ✅ First/Last names: Populated

## Running the Scripts

### Seed Users (Create Accounts)
```bash
node scripts/seed-test-users.js
```

### Verify Users (Check Creation)
```bash
node scripts/verify-test-users.js
```

### Re-running
The scripts are idempotent - they check for existing accounts before creating new ones, so it's safe to run multiple times.

## Testing Workflows

### 1. Admin Workflow
- Login as admin@test.com
- Navigate to admin dashboard
- View all companies list
- View all users across system
- Check analytics and reports
- Test company management features

### 2. Manager Workflow
- Login as manager1@test.com
- Navigate to manager dashboard
- View only Test Company 1's 3 users
- Test user management for own company
- Verify cannot see other companies
- Test user invitation/approval

### 3. User Workflow
- Login as user1@test.com
- Navigate to user dashboard
- View personal information
- Check usage statistics
- Test profile updates
- Verify limited access compared to manager

### 4. Cross-Manager Testing
- Login as manager1@test.com (Company 1)
- Logout, login as manager2@test.com (Company 2)
- Verify data isolation between companies
- Confirm managers cannot see each other's users

### 5. Solo User Testing
- Login as solo1@test.com
- Test independent user experience
- Verify no company association
- Test features available to solo users

## Notes

- All accounts have verified emails to avoid verification flows during testing
- All accounts are active and ready to use immediately
- Passwords meet security requirements (uppercase, lowercase, number, special char)
- Phone numbers follow a pattern for easy identification
- Companies have varied plans for testing subscription features

## Support

If you need to reset the test data:
1. Delete all test users from database (optional)
2. Re-run `node scripts/seed-test-users.js`
3. Verify with `node scripts/verify-test-users.js`

---

**Created:** 2025-11-18
**Last Updated:** 2025-11-18
**Script Location:** `/scripts/seed-test-users.js`
**Verification Script:** `/scripts/verify-test-users.js`
