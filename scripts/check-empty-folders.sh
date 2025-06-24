#!/bin/bash

# Script to check for empty folders in the workspace
# Usage: ./check-empty-folders.sh [directory]

# Set default directory to current directory if no argument provided
TARGET_DIR="${1:-.}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}Checking for empty folders in: ${TARGET_DIR}${NC}"
echo "=================================================="

# Counter for empty folders
empty_count=0

# Find all directories and check if they're empty
while IFS= read -r -d '' dir; do
    # Skip .git directories and node_modules
    if [[ "$dir" == *"/.git"* ]] || [[ "$dir" == *"/node_modules"* ]] || [[ "$dir" == *"/.vscode"* ]]; then
        continue
    fi
    
    # Check if directory is empty (no files or subdirectories)
    if [ -z "$(ls -A "$dir" 2>/dev/null)" ]; then
        echo -e "${YELLOW}Empty folder found:${NC} $dir"
        ((empty_count++))
    fi
done < <(find "$TARGET_DIR" -type d -print0)

echo "=================================================="
if [ $empty_count -eq 0 ]; then
    echo -e "${GREEN}No empty folders found!${NC}"
else
    echo -e "${RED}Found ${empty_count} empty folder(s)${NC}"
fi

# Optional: Ask if user wants to remove empty folders
if [ $empty_count -gt 0 ]; then
    echo ""
    read -p "Do you want to remove these empty folders? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo -e "${BLUE}Removing empty folders...${NC}"
        find "$TARGET_DIR" -type d -empty -not -path "*/.git/*" -not -path "*/node_modules/*" -not -path "*/.vscode/*" -delete
        echo -e "${GREEN}Empty folders removed!${NC}"
    else
        echo -e "${YELLOW}Empty folders kept.${NC}"
    fi
fi
