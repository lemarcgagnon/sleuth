# Migration Scripts

This directory contains migration and verification scripts for the Access Control & Roles system.

## Overview

These scripts help you migrate your existing data to the new company-based access control system with three-tier role hierarchy (Administrator, Manager, User).

## Scripts

### 1. migrate-to-company-structure.js

**Main migration script** that converts existing data to the company-based structure.

#### What it does:
- Creates a default company for existing users without `company_id`
- Associates all orphaned users with the default company
- Creates credit accounts for all companies
- Optionally creates default budgets for users
- Validates data integrity after migration
- Supports rollback to undo changes

#### Usage:

```bash
# Dry run (see what would change without making changes)
node scripts/migrate-to-company-structure.js --dry-run

# Run migration
node scripts/migrate-to-company-structure.js

# Run with custom initial credits for default company
node scripts/migrate-to-company-structure.js --default-credits=50000

# Create user budgets during migration
node scripts/migrate-to-company-structure.js --create-budgets

# Rollback migration (removes company associations)
node scripts/migrate-to-company-structure.js --rollback
```

#### Options:
- `--dry-run` - Show what would be changed without making actual changes
- `--create-budgets` - Create default budgets (5000 tokens/month) for all users
- `--default-credits=N` - Set initial credits for default company (default: 10000)
- `--rollback` - Undo migration by removing company associations

#### Recommended migration steps:

```bash
# Step 1: Run dry-run to see what will change
node scripts/migrate-to-company-structure.js --dry-run

# Step 2: Run actual migration
node scripts/migrate-to-company-structure.js

# Step 3: Verify migration succeeded
node scripts/verify-access-control.js
```

---

### 2. migrate-usage-data.js

**Usage data migration script** that adds company context to existing usage records.

#### What it does:
- Adds `company_id` to existing usage records by looking up user's company
- Optionally backfills missing usage data from conversations
- Updates company statistics based on actual usage
- Validates usage data integrity

#### Usage:

```bash
# Dry run
node scripts/migrate-usage-data.js --dry-run

# Run migration
node scripts/migrate-usage-data.js

# Run with backfill (creates usage records from conversations)
node scripts/migrate-usage-data.js --backfill
```

#### Options:
- `--dry-run` - Show what would be changed without making actual changes
- `--backfill` - Backfill usage data from conversations (not yet implemented)

#### When to use:
Run this AFTER `migrate-to-company-structure.js` to update your existing usage tracking data.

---

### 3. verify-access-control.js

**Verification script** that checks if the access control system is properly set up.

#### What it checks:
1. ✓ All users (except admins) have `company_id`
2. ✓ All companies have credit accounts
3. ✓ All managers belong to a company
4. ✓ Role hierarchy is correct (admin/manager/user)
5. ✓ Company scope isolation is enforced
6. ✓ Credit/budget system is functioning
7. ✓ Data integrity (no orphaned records)
8. ✓ Company statistics are accurate

#### Usage:

```bash
node scripts/verify-access-control.js
```

#### Exit codes:
- `0` - All checks passed
- `1` - Some checks failed

#### When to use:
- After running migrations to verify everything is correct
- Periodically to check system health
- Before deploying to production
- After data imports or bulk operations

---

## Complete Migration Workflow

Follow these steps to migrate your system:

### Step 1: Backup your database
```bash
# MongoDB backup
mongodump --uri="mongodb://localhost:27017/testcrud" --out=./backup-$(date +%Y%m%d)
```

### Step 2: Run dry-run migrations
```bash
# See what will change
node scripts/migrate-to-company-structure.js --dry-run
node scripts/migrate-usage-data.js --dry-run
```

### Step 3: Run actual migrations
```bash
# Migrate company structure
node scripts/migrate-to-company-structure.js

# Migrate usage data
node scripts/migrate-usage-data.js
```

### Step 4: Verify migration
```bash
# Run verification
node scripts/verify-access-control.js

# Should output: "✓ ALL CHECKS PASSED"
```

### Step 5: Test the system
```bash
# Start your application
npm run dev

# Test different scenarios:
# - Admin can access all companies
# - Manager can only access own company
# - User can only access own profile
# - Credit/budget enforcement works
```

### Step 6 (Optional): Adjust settings
```bash
# If needed, manually adjust:
# - Company credit balances
# - User budgets
# - Company plans
# - User roles
```

---

## Troubleshooting

### Issue: "Users without company_id"
**Solution:** Run `migrate-to-company-structure.js` again. It will create a default company and assign orphaned users.

### Issue: "Companies without credit accounts"
**Solution:** The migration script automatically creates credit accounts. If you created companies manually after migration, run the script again.

### Issue: "Negative credit balance"
**Solution:** This is allowed by design. Admins can grant additional credits via:
```bash
# Use the admin API endpoint
POST /api/admin/credits/grant
```

### Issue: "Budget exceeded"
**Solution:** Managers can adjust user budgets via:
```bash
# Use the company API endpoint
PUT /api/company/budgets/{userId}
```

### Issue: "Migration validation failed"
**Solution:** Check the output for specific issues. Common fixes:
- Re-run migration scripts
- Manually fix orphaned records
- Check for data corruption
- Restore from backup and try again

---

## Rollback

If you need to rollback the migration:

```bash
# This will:
# - Remove company_id from all users
# - Delete the default company
# - Delete all user budgets
node scripts/migrate-to-company-structure.js --rollback
```

⚠️ **Warning:** Rollback will delete:
- Company associations
- User budgets
- Default company (but not manually created companies)

It will NOT delete:
- Users
- Manually created companies
- Credit accounts (must be deleted manually)
- Usage records

---

## Production Deployment

Before deploying to production:

1. **Test in staging** with a copy of production data
2. **Schedule maintenance window** for migration
3. **Backup production database**
4. **Run migrations** with `--dry-run` first
5. **Verify** with `verify-access-control.js`
6. **Monitor** logs and error rates
7. **Have rollback plan** ready

---

## Need Help?

If you encounter issues:

1. Check the script output for detailed error messages
2. Review the validation results
3. Check application logs
4. Verify MongoDB connection
5. Ensure all environment variables are set
6. Try dry-run mode first

For more information, see:
- `/docs/ACCESS_CONTROL.md` - Access control documentation
- `/docs/MIGRATION_GUIDE.md` - Detailed migration guide
- `/docs/API.md` - API endpoints documentation
