@echo off
REM SEO and Hyper-Local Content Testing Script for Windows
REM Tests the SEO utilities and location-specific content generation

setlocal enabledelayedexpansion

REM Configuration
set BASE_URL=http://localhost:3000
set TEMP_DIR=%TEMP%\seo-test-results
set PROJECT_ROOT=%~dp0..

REM Create temp directory for test results
if not exist "%TEMP_DIR%" mkdir "%TEMP_DIR%"

echo.
echo ================================
echo SEO and Hyper-Local Content Testing
echo ================================
echo.

REM Check if server is running
echo [INFO] Checking if server is running on %BASE_URL%...
curl -s --head "%BASE_URL%" >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Server is not running. Please start the server first:
    echo         npm start or node server.js
    exit /b 1
)
echo [OK] Server is running
echo.

REM Function to test a URL and save response
:test_url
set URL=%1
set PAGE_NAME=%2
set OUTPUT_FILE=%TEMP_DIR%\%PAGE_NAME%_response.html

echo [INFO] Testing %PAGE_NAME% at %URL%...
curl -s "%URL%" > "%OUTPUT_FILE%"

REM Check if page loads successfully
find "<!DOCTYPE html>" "%OUTPUT_FILE%" >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] Page loads successfully
) else (
    echo [ERROR] Page failed to load
    goto :eof
)

REM Check for JSON-LD
find "application/ld+json" "%OUTPUT_FILE%" >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] JSON-LD schema found
) else (
    echo [WARNING] No JSON-LD schema found
)

REM Check for basic meta tags
find "<title>" "%OUTPUT_FILE%" >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] Title tag found
) else (
    echo [ERROR] Title tag missing
)

find "name=\"description\"" "%OUTPUT_FILE%" >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] Meta description found
) else (
    echo [ERROR] Meta description missing
)

find "rel=\"canonical\"" "%OUTPUT_FILE%" >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] Canonical link found
) else (
    echo [ERROR] Canonical link missing
)

echo.
goto :eof

REM Main test execution
echo [INFO] Testing main pages...
call :test_url "%BASE_URL%/" "homepage"
call :test_url "%BASE_URL%/diensten" "services"
call :test_url "%BASE_URL%/houten-kozijnen-plaatsen-renoveren" "wooden-frames"

echo [INFO] Testing hyper-local pages...
call :test_url "%BASE_URL%/klus/dakraam-laten-plaatsen/den-helder" "dakraam-den-helder"
call :test_url "%BASE_URL%/klus/binnendeur-plaatsen/julianadorp" "binnendeur-julianadorp"
call :test_url "%BASE_URL%/kleine-klussen/den-helder" "kleine-klussen-den-helder"

echo [INFO] Testing sitemap...
if exist "%PROJECT_ROOT%\public\sitemap.xml" (
    echo [OK] Sitemap file exists
    
    REM Count URLs in sitemap
    for /f %%i in ('find /c "<loc>" "%PROJECT_ROOT%\public\sitemap.xml"') do set URL_COUNT=%%i
    echo [INFO] Found !URL_COUNT! URLs in sitemap
    
    REM Test sitemap accessibility
    curl -s --head "%BASE_URL%/sitemap.xml" >nul 2>&1
    if !errorlevel! equ 0 (
        echo [OK] Sitemap accessible via web
    ) else (
        echo [ERROR] Sitemap not accessible via web
    )
) else (
    echo [ERROR] Sitemap file not found
    echo [INFO] Try running: node scripts/generate-sitemap.js
)

echo.
echo [INFO] Testing location content files...
if exist "%PROJECT_ROOT%\config\page-data\klus-content\dakraam-laten-plaatsen.js" (
    echo [OK] Content file exists: dakraam-laten-plaatsen.js
    
    REM Check for specific locations
    find "den-helder" "%PROJECT_ROOT%\config\page-data\klus-content\dakraam-laten-plaatsen.js" >nul 2>&1
    if !errorlevel! equ 0 (
        echo [OK] Location 'den-helder' found
    ) else (
        echo [ERROR] Location 'den-helder' missing
    )
    
    find "julianadorp" "%PROJECT_ROOT%\config\page-data\klus-content\dakraam-laten-plaatsen.js" >nul 2>&1
    if !errorlevel! equ 0 (
        echo [OK] Location 'julianadorp' found
    ) else (
        echo [ERROR] Location 'julianadorp' missing
    )
    
) else (
    echo [ERROR] Content file not found
)

echo.
echo ================================
echo Testing completed!
echo ================================
echo.
echo Test results saved to: %TEMP_DIR%
echo.
echo Next steps:
echo 1. Review the saved HTML files for detailed analysis
echo 2. Check JSON-LD schema with Google's Rich Results Test
echo 3. Validate sitemap in Google Search Console
echo 4. Test page performance with PageSpeed Insights
echo.
echo To run the sitemap generator:
echo   node scripts/generate-sitemap.js
echo.
echo To start the server (if not running):
echo   npm start
echo.

pause
