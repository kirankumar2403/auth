import requests
from bs4 import BeautifulSoup
import re
import time
import random
import json
from pymongo import MongoClient
from datetime import datetime

# -------- Headers (Better for Amazon India) --------
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9,hi-IN,hi;q=0.8",
    "Accept-Encoding": "gzip, deflate, br",
    "Connection": "keep-alive",
    "Upgrade-Insecure-Requests": "1",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "none",
    "Cache-Control": "max-age=0",
}

# -------- MongoDB Config (MATCH YOUR SERVER) --------
MONGO_URI = "mongodb+srv://23211a05l8:1234@cluster0.bfdje2e.mongodb.net"
DB_NAME = "amazon_price_tracker"
COLLECTION_NAME = "products"

client = MongoClient(MONGO_URI)
db = client[DB_NAME]
products_col = db[COLLECTION_NAME]

# -------- Scraper with Retry Logic --------
def get_product_data(url, retries=3):
    for attempt in range(retries):
        try:
            session = requests.Session()
            session.headers.update(HEADERS)
            
            # Random delay to avoid rate limiting
            if attempt > 0:
                delay = random.uniform(2, 5)
                print(f"  Retry {attempt + 1}/{retries} after {delay:.1f}s delay...")
                time.sleep(delay)

            page = session.get(url, timeout=20)
            print(f"  Status: {page.status_code}")

            if page.status_code != 200:
                if attempt < retries - 1:
                    continue
                return {"error": f"HTTP {page.status_code}"}

            soup = BeautifulSoup(page.text, "html.parser")

            # -------- Title --------
            title = "Unknown Product"
            title_selectors = [
                ("span", {"id": "productTitle"}),
                ("h1", {"id": "title"}),
                ("span", {"class": "a-size-large product-title-word-break"}),
            ]
            for tag, attrs in title_selectors:
                title_tag = soup.find(tag, attrs)
                if title_tag:
                    title = title_tag.get_text().strip()
                    break

            # -------- Price (Comprehensive Multi-Strategy) --------
            price = None
            price_str = None
            selector_used = None

            # Strategy 1: a-offscreen (most common)
            selectors = [
                ("span.a-price span.a-offscreen", "a-offscreen"),
                ("span.a-price-whole", "a-price-whole"),
                ("span#priceblock_ourprice", "priceblock_ourprice"),
                ("span#priceblock_dealprice", "priceblock_dealprice"),
                ("span#priceblock_saleprice", "priceblock_saleprice"),
                ("#corePriceDisplay_desktop_feature_div span.a-offscreen", "corePriceDisplay"),
                ("#apex_desktop span.a-offscreen", "apex_desktop"),
                ("span.a-color-price", "a-color-price"),
                (".a-price .a-offscreen", "a-price-offscreen"),
                # Amazon India specific
                ("#priceblock_dealprice_lbl + span", "priceblock_dealprice_lbl"),
                ("#priceblock_ourprice_lbl + span", "priceblock_ourprice_lbl"),
                (".a-price.a-text-price span", "a-text-price"),
                ("#twister-plus-price-data-price", "twister-plus-price"),
                (".a-section.a-spacing-micro span.a-color-price", "a-spacing-micro"),
                ("#price_feature_div span.a-offscreen", "price_feature_div"),
            ]
            
            for selector, name in selectors:
                try:
                    el = soup.select_one(selector)
                    if el:
                        price_str = el.get_text().strip()
                        if price_str:
                            selector_used = name
                            break
                except:
                    continue

            # Strategy 2: Whole + Fraction combination
            if not price_str:
                whole = soup.find("span", class_=re.compile(r"a-price-whole", re.I))
                frac = soup.find("span", class_=re.compile(r"a-price-fraction", re.I))
                if whole:
                    whole_text = re.sub(r"[^\d]", "", whole.get_text())
                    frac_text = re.sub(r"[^\d]", "", frac.get_text()) if frac else "00"
                    if whole_text:
                        price_str = f"{whole_text}.{frac_text}"
                        selector_used = "whole+fraction"

            # Strategy 3: Look for price in data attributes
            if not price_str:
                price_divs = soup.find_all(["div", "span"], attrs={"data-a-color": "price"})
                for div in price_divs:
                    text = div.get_text().strip()
                    if "₹" in text or "$" in text or any(char.isdigit() for char in text):
                        price_str = text
                        selector_used = "data-a-color"
                        break

            # Strategy 4: Regex pattern matching in page text (fallback)
            if not price_str:
                page_text = soup.get_text()
                # Indian Rupee patterns
                patterns = [
                    r'₹\s*([\d,]+(?:\.\d{2})?)',
                    r'INR\s*([\d,]+(?:\.\d{2})?)',
                    r'Rs\.?\s*([\d,]+(?:\.\d{2})?)',
                ]
                for pattern in patterns:
                    matches = re.findall(pattern, page_text, re.IGNORECASE)
                    if matches:
                        # Take first reasonable price
                        for match in matches[:3]:
                            try:
                                price_val = float(match.replace(',', ''))
                                if 1 <= price_val <= 10000000:  # Reasonable range
                                    price_str = match
                                    selector_used = "regex-pattern"
                                    break
                            except:
                                continue
                        if price_str:
                            break

            # Clean & convert price
            if price_str:
                # Remove currency symbols and clean
                price_clean = re.sub(r'[^\d.,]', '', price_str)
                # Handle Indian number format (commas as thousands)
                price_clean = price_clean.replace(',', '')
                
                if price_clean:
                    try:
                        price = float(price_clean)
                        if price > 0:
                            print(f"  ✓ Price found using '{selector_used}': ₹{price:.2f}")
                            return {"price": price, "title": title}
                    except ValueError:
                        pass

            # If we get here, price not found - try one more time with different approach
            if attempt < retries - 1:
                continue

            # Debug: Show what we found
            print(f"  ⚠️ Price not found. Debugging...")
            
            # Try to find price in JSON-LD structured data
            json_scripts = soup.find_all("script", type="application/ld+json")
            for script in json_scripts:
                try:
                    data = json.loads(script.string)
                    if isinstance(data, dict):
                        # Check for offers/price
                        if "offers" in data:
                            offers = data["offers"]
                            if isinstance(offers, dict) and "price" in offers:
                                price = float(offers["price"])
                                print(f"  ✓ Found price in JSON-LD: ₹{price:.2f}")
                                return {"price": price, "title": title}
                            elif isinstance(offers, list) and len(offers) > 0:
                                if "price" in offers[0]:
                                    price = float(offers[0]["price"])
                                    print(f"  ✓ Found price in JSON-LD (list): ₹{price:.2f}")
                                    return {"price": price, "title": title}
                except:
                    continue
            
            # Try to find price in data attributes
            price_attrs = soup.find_all(attrs={"data-a-color": "price"})
            if price_attrs:
                print(f"  Found {len(price_attrs)} elements with data-a-color='price':")
                for elem in price_attrs[:3]:
                    text = elem.get_text().strip()
                    print(f"    - {text[:80]}")
                    # Try to extract price from text
                    price_match = re.search(r'[\d,]+\.?\d*', text.replace(',', ''))
                    if price_match:
                        try:
                            price_val = float(price_match.group().replace(',', ''))
                            if 1 <= price_val <= 10000000:
                                print(f"  ✓ Extracted price from data attribute: ₹{price_val:.2f}")
                                return {"price": price_val, "title": title}
                        except:
                            pass
            
            # Debug: Show price-related elements
            debug_elements = soup.find_all(["span", "div"], class_=re.compile(r"price", re.I))
            if debug_elements:
                print(f"  Found {len(debug_elements)} price-related elements:")
                for elem in debug_elements[:5]:
                    classes = elem.get('class', [])
                    text = elem.get_text().strip()[:60]
                    print(f"    - {elem.name}.{classes}: {text}")
            else:
                print("  No elements with 'price' in class found")
            
            # Try to find any element containing ₹ symbol
            rupee_elements = soup.find_all(string=re.compile(r'₹'))
            if rupee_elements:
                print(f"  Found {len(rupee_elements)} elements containing ₹:")
                for elem in rupee_elements[:3]:
                    parent = elem.parent if hasattr(elem, 'parent') else None
                    if parent:
                        text = parent.get_text().strip()[:80]
                        print(f"    - {text}")
                        # Try to extract price
                        price_match = re.search(r'₹\s*([\d,]+\.?\d*)', text)
                        if price_match:
                            try:
                                price_val = float(price_match.group(1).replace(',', ''))
                                if 1 <= price_val <= 10000000:
                                    print(f"  ✓ Extracted price from ₹ text: ₹{price_val:.2f}")
                                    return {"price": price_val, "title": title}
                            except:
                                pass
            
            # Last resort: search entire page text for price patterns
            page_text = soup.get_text()
            rupee_patterns = [
                r'₹\s*([\d,]+(?:\.\d{2})?)',
                r'INR\s*([\d,]+(?:\.\d{2})?)',
                r'Rs\.?\s*([\d,]+(?:\.\d{2})?)',
            ]
            for pattern in rupee_patterns:
                matches = re.findall(pattern, page_text, re.IGNORECASE)
                if matches:
                    print(f"  Found {len(matches)} price matches in page text using pattern {pattern}")
                    for match in matches[:5]:
                        try:
                            price_val = float(match.replace(',', ''))
                            if 1 <= price_val <= 10000000:
                                print(f"  ✓ Extracted price from page text: ₹{price_val:.2f}")
                                return {"price": price_val, "title": title}
                        except:
                            continue
            
            return {"error": "Price not found after all strategies", "title": title}

        except requests.exceptions.RequestException as e:
            print(f"  Request error: {e}")
            if attempt < retries - 1:
                continue
            return {"error": f"Request failed: {str(e)}"}
        except Exception as e:
            print(f"  Error: {e}")
            if attempt < retries - 1:
                continue
            return {"error": str(e)}
    
    return {"error": "Failed after all retries", "title": title}


# -------- Tracker Loop --------
def run_tracker():
    print("MongoDB Price Tracker started...")

    while True:
        try:
            products = list(products_col.find({"active": True}))

            print(f"Checking {len(products)} products...")

            for p in products:
                product_id = p["_id"]
                url = p["product_url"]

                print(f"\n{'='*70}")
                print(f"Tracking: {url}")
                print(f"{'='*70}")

                # Add delay between requests to avoid rate limiting
                time.sleep(random.uniform(3, 6))

                data = get_product_data(url)

                if data is None:
                    print(f"ERROR: get_product_data returned None for {url}")
                    data = {"error": "Scraper returned None"}

                update = {
                    "last_checked": datetime.utcnow()
                }

                if data and "price" in data and data["price"] is not None:
                    new_price = data["price"]
                    current_price = p.get("last_price")
                    
                    # Only update if new price is lower than previous price, or if no price exists yet
                    should_update = False
                    price_change = None
                    
                    if current_price is None:
                        # First time getting price - always update
                        should_update = True
                        print(f"✓ First price recorded: ₹{new_price:.2f}")
                    elif new_price < current_price:
                        # Price dropped - update
                        price_change = current_price - new_price
                        price_drop_percent = (price_change / current_price) * 100
                        should_update = True
                        print(f"✓ Price DROPPED: ₹{current_price:.2f} → ₹{new_price:.2f} (↓₹{price_change:.2f}, {price_drop_percent:.1f}% off)")
                    elif new_price == current_price:
                        # Same price - just update last_checked
                        should_update = False
                        print(f"→ Price unchanged: ₹{new_price:.2f}")
                    else:
                        # Price increased - don't update price, but update last_checked
                        price_increase = new_price - current_price
                        print(f"⚠ Price INCREASED: ₹{current_price:.2f} → ₹{new_price:.2f} (↑₹{price_increase:.2f}) - NOT UPDATING")
                        should_update = False
                    
                    if should_update:
                        # Add to price history
                        price_history_entry = {
                            "price": new_price,
                            "date": datetime.utcnow()
                        }
                        
                        update["last_price"] = new_price
                        update["last_title"] = data.get("title", "Unknown Product")
                        update["last_error"] = None
                        
                        # Update price and add to history (limit to last 100 entries)
                        result = products_col.update_one(
                            {"_id": product_id},
                            {
                                "$set": update,
                                "$push": {
                                    "priceHistory": {
                                        "$each": [price_history_entry],
                                        "$slice": -100  # Keep only last 100 entries
                                    }
                                }
                            }
                        )
                    else:
                        # Just update last_checked timestamp
                        result = products_col.update_one(
                            {"_id": product_id},
                            {"$set": update}
                        )
                else:
                    error_msg = data.get("error", "Price not found") if data else "No data returned"
                    update["last_error"] = error_msg
                    print(f"✗ Error: {error_msg}")
                    
                    result = products_col.update_one(
                        {"_id": product_id},
                        {"$set": update}
                    )

                if result.modified_count > 0:
                    print(f"✓ Database updated for product {product_id}")
                else:
                    print(f"⚠ No changes made for product {product_id}")

            # Run every 2 minutes (for faster testing, change to 600 for 10 minutes in production)
            print(f"Sleeping for 2 minutes before next check...")
            time.sleep(60)

        except Exception as e:
            print("Tracker loop error:", e)
            time.sleep(60)

# -------- Entry Point --------
if __name__ == "__main__":
    run_tracker()
