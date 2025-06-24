#!/bin/bash

# Comprehensive Breadcrumb and FAQ Analysis Script
BASE_URL="http://localhost:3000"

echo "=== Breadcrumb and FAQ Analysis ==="
echo "Testing URL: $BASE_URL"
echo ""

# Function to check both JSON-LD and visible content
check_seo_elements() {
    local url="$1"
    local name="$2"
    local response=$(curl -s "$url")
    
    # Check JSON-LD schemas
    local breadcrumb_json=$(echo "$response" | grep -c "BreadcrumbList")
    local faq_json=$(echo "$response" | grep -c "FAQPage")
    
    # Check visible content
    local breadcrumb_visible=$(echo "$response" | grep -c "aria-label=\"Breadcrumb\"")
    local faq_visible=$(echo "$response" | grep -c "faq-item\|faq-question\|collapse-title")
    
    echo "$name:"
    echo "  JSON-LD: Breadcrumb=$breadcrumb_json, FAQ=$faq_json"
    echo "  Visible: Breadcrumb=$breadcrumb_visible, FAQ=$faq_visible"
    echo ""
}

# Test different route types
check_seo_elements "$BASE_URL/" "Homepage"
check_seo_elements "$BASE_URL/diensten" "Main Services Page"
check_seo_elements "$BASE_URL/contact" "Contact Page"
check_seo_elements "$BASE_URL/houten-kozijnen-plaatsen-renoveren" "Major Service Page"
check_seo_elements "$BASE_URL/klus/timmerman-per-uur" "Individual Klus Page"
check_seo_elements "$BASE_URL/klus/binnendeur-plaatsen" "Another Klus Page"
check_seo_elements "$BASE_URL/klus/timmerman-per-uur/den-helder" "Hyper-local Klus Page"
check_seo_elements "$BASE_URL/klus/binnendeur-plaatsen/julianadorp" "Another Hyper-local Page"
check_seo_elements "$BASE_URL/kleine-klussen-den-helder" "Kleine Klussen Overview"

echo "=== Analysis Complete ==="
