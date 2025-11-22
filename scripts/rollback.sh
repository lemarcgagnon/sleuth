#!/bin/bash
# Emergency Rollback Script
# Use this script to revert the chat app refactoring if critical issues arise

set -e

echo "════════════════════════════════════════════════════════"
echo "   🚨 EMERGENCY ROLLBACK SCRIPT 🚨"
echo "════════════════════════════════════════════════════════"
echo ""
echo "This script will rollback the chat app refactoring."
echo ""
echo "⚠️  WARNING: This is a destructive operation!"
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Parse arguments
DRY_RUN=false
RESTORE_DB=false
ROLLBACK_GIT=false
ROLLBACK_ALL=false

for arg in "$@"; do
  case $arg in
    --dry-run)
      DRY_RUN=true
      shift
      ;;
    --restore-db)
      RESTORE_DB=true
      shift
      ;;
    --rollback-git)
      ROLLBACK_GIT=true
      shift
      ;;
    --all)
      ROLLBACK_ALL=true
      RESTORE_DB=true
      ROLLBACK_GIT=true
      shift
      ;;
    *)
      echo "Unknown option: $arg"
      echo "Usage: $0 [--dry-run] [--restore-db] [--rollback-git] [--all]"
      exit 1
      ;;
  esac
done

if [ "$DRY_RUN" = true ]; then
  echo -e "${YELLOW}🔍 DRY RUN MODE - No changes will be made${NC}"
  echo ""
fi

# Function to execute or simulate command
run_cmd() {
  local cmd="$1"
  local description="$2"

  echo "→ $description"
  if [ "$DRY_RUN" = true ]; then
    echo "  [DRY RUN] Would execute: $cmd"
  else
    eval "$cmd"
    if [ $? -eq 0 ]; then
      echo -e "  ${GREEN}✓ Success${NC}"
    else
      echo -e "  ${RED}✗ Failed${NC}"
      exit 1
    fi
  fi
  echo ""
}

# Confirm action
if [ "$DRY_RUN" = false ]; then
  echo "Actions to perform:"
  [ "$RESTORE_DB" = true ] && echo "  - Restore database from backup"
  [ "$ROLLBACK_GIT" = true ] && echo "  - Rollback git to pre-refactor state"
  echo ""

  read -p "Are you sure you want to proceed? (type 'yes' to confirm): " confirm
  if [ "$confirm" != "yes" ]; then
    echo "Rollback cancelled."
    exit 0
  fi
  echo ""
fi

# 1. Check current state
echo "1. Checking Current State"
echo "─────────────────────────────────────────────────────────"

CURRENT_BRANCH=$(git branch --show-current)
echo "  Current branch: $CURRENT_BRANCH"

if [ "$CURRENT_BRANCH" != "refactor/chat-app-extraction" ]; then
  echo -e "  ${YELLOW}⚠️  Warning: Not on refactor branch${NC}"
fi

LATEST_COMMIT=$(git log -1 --oneline)
echo "  Latest commit: $LATEST_COMMIT"
echo ""

# 2. Backup current state (before rollback)
echo "2. Creating Safety Backup"
echo "─────────────────────────────────────────────────────────"

BACKUP_DIR="backups/pre-rollback-$(date +%Y%m%d-%H%M%S)"
run_cmd "mkdir -p $BACKUP_DIR" "Create backup directory"

if [ "$DRY_RUN" = false ]; then
  # Backup current code state
  run_cmd "git diff > $BACKUP_DIR/uncommitted-changes.diff" "Save uncommitted changes"
  run_cmd "git log -1 --format='%H' > $BACKUP_DIR/current-commit.txt" "Save current commit"

  # Backup current database
  if command -v mongodump &> /dev/null && [ -f ".env.local" ]; then
    echo "→ Backing up current database state"
    source .env.local
    mongodump --uri="$MONGODB_URI" --db="$MONGODB_DB" --out="$BACKUP_DIR/mongodb-pre-rollback" --quiet
    echo -e "  ${GREEN}✓ Database backed up${NC}"
    echo ""
  fi
fi

# 3. Restore database (if requested)
if [ "$RESTORE_DB" = true ]; then
  echo "3. Restoring Database from Backup"
  echo "─────────────────────────────────────────────────────────"

  # Find the most recent pre-refactor backup
  LATEST_BACKUP=$(find backups -name "mongodb-*" -type d | grep -v "pre-rollback" | sort -r | head -1)

  if [ -z "$LATEST_BACKUP" ]; then
    echo -e "${RED}✗ No database backup found!${NC}"
    echo "Cannot restore database. Backups should be in backups/mongodb-*"
    exit 1
  fi

  echo "  Found backup: $LATEST_BACKUP"

  if [ "$DRY_RUN" = false ]; then
    if command -v mongorestore &> /dev/null && [ -f ".env.local" ]; then
      source .env.local

      echo "  ⚠️  This will DROP the current database and restore from backup"
      read -p "  Continue? (type 'yes' to confirm): " confirm_db

      if [ "$confirm_db" = "yes" ]; then
        run_cmd "mongorestore --uri='$MONGODB_URI' --db='$MONGODB_DB' --drop '$LATEST_BACKUP/$MONGODB_DB' --quiet" "Restore database"
        echo -e "  ${GREEN}✓ Database restored${NC}"
      else
        echo "  Database restore skipped"
      fi
    else
      echo -e "  ${RED}✗ mongorestore not found or .env.local missing${NC}"
      exit 1
    fi
  else
    echo "  [DRY RUN] Would restore from: $LATEST_BACKUP"
  fi
  echo ""
fi

# 4. Rollback git (if requested)
if [ "$ROLLBACK_GIT" = true ]; then
  echo "4. Rolling Back Git"
  echo "─────────────────────────────────────────────────────────"

  # Find the commit before the refactor started
  REFACTOR_START=$(git log --all --grep="feat(phase0)" --format="%H" | head -1)

  if [ -z "$REFACTOR_START" ]; then
    echo -e "${YELLOW}⚠️  Cannot find refactor start commit${NC}"
    echo "  Please specify the commit to rollback to manually:"
    echo "  git reset --hard <commit-hash>"
    echo ""
  else
    BEFORE_REFACTOR=$(git log --format="%H" "$REFACTOR_START^" -1)
    echo "  Refactor started at: $REFACTOR_START"
    echo "  Will rollback to: $BEFORE_REFACTOR"
    echo ""

    if [ "$DRY_RUN" = false ]; then
      echo "  ⚠️  This will RESET your branch to the pre-refactor state"
      echo "  ⚠️  All refactor commits will be removed from this branch"
      read -p "  Continue? (type 'yes' to confirm): " confirm_git

      if [ "$confirm_git" = "yes" ]; then
        run_cmd "git reset --hard $BEFORE_REFACTOR" "Reset to pre-refactor commit"
        echo -e "  ${GREEN}✓ Git rolled back${NC}"

        # Offer to delete refactor branch
        read -p "  Delete refactor branch? (y/n): " delete_branch
        if [ "$delete_branch" = "y" ]; then
          run_cmd "git checkout main || git checkout master" "Switch to main branch"
          run_cmd "git branch -D refactor/chat-app-extraction" "Delete refactor branch"
        fi
      else
        echo "  Git rollback skipped"
      fi
    else
      echo "  [DRY RUN] Would reset to: $BEFORE_REFACTOR"
    fi
  fi
  echo ""
fi

# 5. Verify system state
echo "5. Verifying System State"
echo "─────────────────────────────────────────────────────────"

if [ "$DRY_RUN" = false ]; then
  # Check if dev server is running
  if lsof -Pi :3000 -sTCP:LISTEN -t >/dev/null ; then
    echo -e "  ${GREEN}✓ Dev server is running on port 3000${NC}"
  else
    echo -e "  ${YELLOW}⚠️  Dev server is not running${NC}"
    echo "  Start with: npm run dev"
  fi

  # Check git status
  GIT_STATUS=$(git status --porcelain)
  if [ -z "$GIT_STATUS" ]; then
    echo -e "  ${GREEN}✓ Working directory is clean${NC}"
  else
    echo -e "  ${YELLOW}⚠️  Working directory has changes${NC}"
    git status --short
  fi
else
  echo "  [DRY RUN] Would verify system state"
fi
echo ""

# 6. Summary
echo "════════════════════════════════════════════════════════"
echo "   Rollback Summary"
echo "════════════════════════════════════════════════════════"

if [ "$DRY_RUN" = true ]; then
  echo -e "${YELLOW}This was a DRY RUN - no changes were made${NC}"
  echo ""
  echo "To execute the rollback, run:"
  if [ "$ROLLBACK_ALL" = true ]; then
    echo "  $0 --all"
  else
    echo -n "  $0"
    [ "$RESTORE_DB" = true ] && echo -n " --restore-db"
    [ "$ROLLBACK_GIT" = true ] && echo -n " --rollback-git"
    echo ""
  fi
else
  echo "Rollback completed!"
  echo ""
  echo "Safety backup created at: $BACKUP_DIR"
  echo ""
  echo "Next steps:"
  echo "  1. Restart your development server"
  echo "  2. Test critical functionality"
  echo "  3. Monitor for issues"
  echo ""
  echo "If you need to redo the refactor:"
  echo "  1. Review what went wrong"
  echo "  2. Fix the issues"
  echo "  3. Create a new refactor branch"
  echo "  4. Follow REFACTORING_PLAN.md"
fi
echo ""

exit 0
