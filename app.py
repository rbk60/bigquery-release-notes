import datetime
import urllib.request
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template, request
from bs4 import BeautifulSoup

app = Flask(__name__)

# Simple in-memory cache
CACHE_DURATION = datetime.timedelta(minutes=10)
cache = {
    "data": None,
    "last_fetched": None
}

FEED_URL = 'https://cloud.google.com/feeds/bigquery-release-notes.xml'

def parse_release_feed(xml_data):
    """
    Parses GCP Atom XML feed and breaks down entries into individual release items.
    """
    root = ET.fromstring(xml_data)
    # Atom feed namespace
    ns = "{http://www.w3.org/2005/Atom}"
    
    entries = root.findall(f"{ns}entry")
    items = []
    
    # Generate unique ID for each split item
    item_counter = 0
    
    for entry in entries:
        date_str = entry.find(f"{ns}title").text.strip()
        updated_str = entry.find(f"{ns}updated").text.strip()
        
        # Link mapping
        link_elem = entry.find(f"{ns}link")
        link_href = link_elem.attrib.get('href', '') if link_elem is not None else ''
        if not link_href:
            # Fallback to date anchor if link is missing
            anchor = date_str.replace(" ", "_").replace(",", "")
            link_href = f"https://cloud.google.com/bigquery/docs/release-notes#{anchor}"
            
        content_html = entry.find(f"{ns}content").text
        if not content_html:
            continue
            
        soup = BeautifulSoup(content_html, 'html.parser')
        h3_tags = soup.find_all('h3')
        
        if not h3_tags:
            # If no h3 tag exists, treat the entire body as one announcement item
            text_content = soup.get_text().strip()
            item_counter += 1
            items.append({
                "id": f"item_{item_counter}",
                "date": date_str,
                "updated": updated_str,
                "type": "Announcement",
                "content_html": str(soup),
                "content_text": text_content,
                "link": link_href
            })
            continue
            
        for h3 in h3_tags:
            note_type = h3.get_text().strip()
            
            # Extract subsequent content until next h3 tag
            content_parts = []
            sibling = h3.next_sibling
            while sibling and sibling.name != 'h3':
                if sibling.name:
                    content_parts.append(str(sibling))
                elif sibling.strip():
                    # Handle raw strings
                    content_parts.append(f"<p>{sibling.strip()}</p>")
                sibling = sibling.next_sibling
                
            note_html = "".join(content_parts).strip()
            # Parse text summary for search / tweet prep
            note_soup = BeautifulSoup(note_html, 'html.parser')
            note_text = note_soup.get_text().strip()
            
            item_counter += 1
            items.append({
                "id": f"item_{item_counter}",
                "date": date_str,
                "updated": updated_str,
                "type": note_type,
                "content_html": note_html,
                "content_text": note_text,
                "link": link_href
            })
            
    return items

def fetch_feed_data():
    """
    Fetches the XML feed from the GCP URL.
    """
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
    req = urllib.request.Request(FEED_URL, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as response:
        return response.read()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    now = datetime.datetime.now()
    
    # Check cache validity
    if not force_refresh and cache["data"] and cache["last_fetched"] and (now - cache["last_fetched"] < CACHE_DURATION):
        return jsonify({
            "source": "cache",
            "last_fetched": cache["last_fetched"].isoformat(),
            "items": cache["data"]
        })
        
    try:
        xml_data = fetch_feed_data()
        parsed_items = parse_release_feed(xml_data)
        
        # Update cache
        cache["data"] = parsed_items
        cache["last_fetched"] = now
        
        return jsonify({
            "source": "live",
            "last_fetched": now.isoformat(),
            "items": parsed_items
        })
    except Exception as e:
        # If live fetch fails, fallback to cache if available
        if cache["data"]:
            return jsonify({
                "source": "fallback_cache",
                "last_fetched": cache["last_fetched"].isoformat(),
                "error": str(e),
                "items": cache["data"]
            }), 200
        return jsonify({
            "error": "Failed to fetch release notes feed",
            "details": str(e)
        }), 500

if __name__ == '__main__':
    # Start the server on port 5000
    app.run(debug=True, port=5000)
