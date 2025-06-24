#!/bin/bash

# Base URL for the local server
BASE_URL="http://localhost:3000"

# Array of routes to test
ROUTES=(
  # Static Pages
  "/"
  "/diensten"
  "/over-mij"
  "/contact"
  "/offerte-aanvragen"
  "/werkgebied"
  "/privacybeleid"
  "/algemene-voorwaarden"
  "/cookie-beleid"
  "/thank-you"
  "/projecten" # This should redirect
  "/kleine-klussen-den-helder"

  # Service Pages
  "/houten-kozijnen-plaatsen-renoveren"
  "/tuin-houtwerk-op-maat"
  "/interieur-montage-en-afwerking"
  "/deuren-en-puien-op-maat"
  "/maatwerk-timmerwerk-den-helder"
  "/onderhoud-en-reparatie-houtwerk"
  "/diensten/kunststof-kozijnen-den-helder"
  "/woningaanpassingen-den-helder"

  # Klus Pages (a selection)
  "/klus/schuifdeur-laten-plaatsen"
  "/klus/timmerman-per-uur"
  "/klus/binnendeur-plaatsen"
  "/klus/houtrot-laten-repareren"
  "/klus/tv-laten-ophangen"

  # Hyperlocal Klus Pages (a sample)
  "/klus/schutting-laten-plaatsen/den-helder"
  "/klus/dakraam-laten-plaatsen/julianadorp"
  "/klus/deur-laten-inkorten/schagen"

  # Old Redirects
  "/diensten/kozijnen-ramen-deuren"
  "/diensten/deuren-puien"
  "/diensten/maatwerk-timmerwerk"
  "/diensten/onderhoud-reparatie"
  "/diensten/interieur-montage"
  "/diensten/tuin-buiten-houtwerk"
)

echo "Starting route tests..."
FAILED_ROUTES=0

# Loop through the routes and test each one
for ROUTE in "${ROUTES[@]}"; do
  URL="${BASE_URL}${ROUTE}"
  # Use curl to get the HTTP status code, following redirects (-L)
  # -s for silent, -o /dev/null to discard output, -w to write out the status code
  STATUS_CODE=$(curl -s -o /dev/null -w "%{http_code}" -L "${URL}")

  if [ "${STATUS_CODE}" -eq 200 ]; then
    echo "✅ SUCCESS (200): ${URL}"
  else
    echo "❌ FAILED (${STATUS_CODE}): ${URL}"
    FAILED_ROUTES=$((FAILED_ROUTES + 1))
  fi
done

echo ""
if [ ${FAILED_ROUTES} -eq 0 ]; then
  echo "🎉 All routes passed!"
else
  echo "🔥 ${FAILED_ROUTES} route(s) failed."
  exit 1
fi