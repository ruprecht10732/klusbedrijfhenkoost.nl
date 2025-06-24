#!/bin/bash

# Simple SEO Testing Script
BASE_URL="http://localhost:3000"

echo "=== SEO Testing Script ==="
echo "Testing URL: $BASE_URL"
echo ""

# Check if server is running
echo "1. Checking server..."
if curl -s --head "$BASE_URL" | head -n 1 | grep -q "200 OK"; then
    echo "✓ Server is running"
else
    echo "✗ Server not running - start with: npm start"
    exit 1
fi

# Test main page JSON-LD
echo ""
echo "2. Testing homepage JSON-LD..."
HOMEPAGE=$(curl -s "$BASE_URL/")
if echo "$HOMEPAGE" | grep -q "application/ld+json"; then
    echo "✓ JSON-LD found on homepage"
else
    echo "✗ No JSON-LD on homepage"
fi

# Test main pages
echo ""
echo "3. Testing main pages..."
PAGES=(
    "/diensten"
    "/over-mij" 
    "/contact"
    "/offerte-aanvragen"
    "/werkgebied"
)

for page in "${PAGES[@]}"; do
    RESPONSE=$(curl -s "$BASE_URL$page")
    if echo "$RESPONSE" | grep -q "<!DOCTYPE html>" && echo "$RESPONSE" | grep -q "application/ld+json"; then
        echo "✓ $page - loads with JSON-LD"
    else
        echo "✗ $page - missing or broken"
    fi
done

# Special check for kleine-klussen page (may not have JSON-LD)
RESPONSE=$(curl -s "$BASE_URL/kleine-klussen-den-helder")
if echo "$RESPONSE" | grep -q "<!DOCTYPE html>"; then
    if echo "$RESPONSE" | grep -q "application/ld+json"; then
        echo "✓ /kleine-klussen-den-helder - loads with JSON-LD"
    else
        echo "⚠ /kleine-klussen-den-helder - loads but missing JSON-LD"
    fi
else
    echo "✗ /kleine-klussen-den-helder - not loading"
fi

# Test service pages
echo ""
echo "4. Testing service pages..."
SERVICE_PAGES=(
    "/houten-kozijnen-plaatsen-renoveren"
    "/diensten/kunststof-kozijnen-den-helder" 
    "/deuren-en-puien-op-maat"
    "/maatwerk-timmerwerk-den-helder"
    "/onderhoud-en-reparatie-houtwerk"
    "/tuin-houtwerk-op-maat"
    "/interieur-montage-en-afwerking"
    "/woningaanpassingen-den-helder"
)

for page in "${SERVICE_PAGES[@]}"; do
    RESPONSE=$(curl -s "$BASE_URL$page")
    if echo "$RESPONSE" | grep -q "<!DOCTYPE html>" && echo "$RESPONSE" | grep -q "application/ld+json"; then
        echo "✓ $page - loads with JSON-LD"
    else
        echo "✗ $page - missing or broken"
    fi
done

# Test hyper-local pages
echo ""
echo "5. Testing hyper-local pages..."
HYPERLOCAL_PAGES=(
    "/klus/dakraam-laten-plaatsen/den-helder"
    "/klus/binnendeur-plaatsen/julianadorp"
    "/klus/timmerman-per-uur/schagen"
    "/kleine-klussen/den-helder"
    "/kleine-klussen/julianadorp"
)

for page in "${HYPERLOCAL_PAGES[@]}"; do
    RESPONSE=$(curl -s "$BASE_URL$page")
    if echo "$RESPONSE" | grep -q "<!DOCTYPE html>"; then
        # Extract location from URL
        LOCATION=$(echo "$page" | sed 's/.*\///' | sed 's/-/ /g' | sed 's/\b\w/\U&/g')
        if echo "$RESPONSE" | grep -qi "$LOCATION"; then
            echo "✓ $page - location content found"
        else
            echo "✗ $page - no location content"
        fi
    else
        echo "✗ $page - page not loading"
    fi
done

# Test /klus/:slug routes (individual service pages)
echo ""
echo "6. Testing /klus/:slug routes..."
KLUS_SLUGS=(
    "/klus/timmerman-per-uur"
    "/klus/binnendeur-plaatsen"
    "/klus/lamp-laten-ophangen"
    "/klus/tv-laten-ophangen"
    "/klus/dakraam-laten-plaatsen"
)

for route in "${KLUS_SLUGS[@]}"; do
    RESPONSE=$(curl -s "$BASE_URL$route")
    if echo "$RESPONSE" | grep -q "<!DOCTYPE html>" && echo "$RESPONSE" | grep -q "application/ld+json"; then
        echo "✓ $route - loads with JSON-LD"
    else
        echo "✗ $route - missing or broken JSON-LD"
    fi
done

# Test /klus/:serviceSlug/:locationSlug routes (hyper-local service pages)
echo ""
echo "7. Testing /klus/:serviceSlug/:locationSlug routes..."
HYPER_LOCAL_ROUTES=(
    "/klus/timmerman-per-uur/den-helder"
    "/klus/binnendeur-plaatsen/julianadorp"
    "/klus/lamp-laten-ophangen/den-helder"
)

for route in "${HYPER_LOCAL_ROUTES[@]}"; do
    RESPONSE=$(curl -s "$BASE_URL$route")
    if echo "$RESPONSE" | grep -q "<!DOCTYPE html>"; then
        if echo "$RESPONSE" | grep -q "application/ld+json"; then
            echo "✓ $route - loads with JSON-LD"
        else
            echo "⚠ $route - loads but NO JSON-LD"
        fi
    else
        echo "✗ $route - doesn't load"
    fi
done

# Test sitemap
echo ""
echo "8. Testing sitemap..."
if curl -s "$BASE_URL/sitemap.xml" | grep -q "<urlset"; then
    URLS=$(curl -s "$BASE_URL/sitemap.xml" | grep -c "<loc>")
    echo "✓ Sitemap accessible with $URLS URLs"
else
    echo "✗ Sitemap not accessible"
fi

echo ""
echo "=== Test Complete ==="
