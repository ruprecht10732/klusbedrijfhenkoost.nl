#!/bin/bash

# JSON-LD Validation Script
BASE_URL="http://localhost:3000"

echo "=== JSON-LD Validation Script ==="
echo "Testing URL: $BASE_URL"
echo ""

# Function to extract and validate JSON-LD
validate_json_ld() {
    local url="$1"
    local response=$(curl -s "$url")
    
    # Extract JSON-LD content between script tags
    local json_ld=$(echo "$response" | sed -n '/<script type="application\/ld+json">/,/<\/script>/p' | sed '1s/.*>//' | sed '$s/<.*//')
    
    if [ -z "$json_ld" ]; then
        echo "✗ $url - No JSON-LD found"
        return 1
    fi
    
    # Validate JSON syntax using node
    if echo "$json_ld" | node -e "JSON.parse(require('fs').readFileSync('/dev/stdin', 'utf8')); console.log('Valid')" > /dev/null 2>&1; then
        echo "✓ $url - Valid JSON-LD"
        return 0
    else
        echo "✗ $url - Invalid JSON syntax"
        return 1
    fi
}

echo "Validating JSON-LD on key routes..."

# Test routes
ROUTES=(
    "/"
    "/diensten"
    "/klus/timmerman-per-uur"
    "/klus/binnendeur-plaatsen"
    "/klus/timmerman-per-uur/den-helder"
    "/klus/binnendeur-plaatsen/julianadorp"
    "/kleine-klussen-den-helder"
    "/houten-kozijnen-plaatsen-renoveren"
)

passed=0
total=0

for route in "${ROUTES[@]}"; do
    total=$((total + 1))
    if validate_json_ld "$BASE_URL$route"; then
        passed=$((passed + 1))
    fi
done

echo ""
echo "=== Validation Summary ==="
echo "Passed: $passed/$total routes"

if [ $passed -eq $total ]; then
    echo "🎉 All routes have valid JSON-LD!"
    exit 0
else
    echo "⚠ Some routes have JSON-LD issues"
    exit 1
fi
