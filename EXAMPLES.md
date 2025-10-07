# Usage Examples

This document provides practical examples of using the Website Scraper for LLM tool.

## Basic Examples

### 1. Scrape a Single Page

```bash
node src/index.js scrape https://example.com
```

This will:
- Scrape the single page
- Generate both JSON and Markdown output
- Save files to `./output` directory

### 2. Scrape with JSON Output Only

```bash
node src/index.js scrape https://example.com -f json
```

Generates only JSON files, useful when you only need structured data.

### 3. Scrape with Markdown Output Only

```bash
node src/index.js scrape https://example.com -f markdown
```

Generates only Markdown files, useful for human-readable output.

### 4. Custom Output Directory

```bash
node src/index.js scrape https://example.com -o ./my-data
```

Saves all output files to `./my-data` instead of the default `./output`.

## Advanced Examples

### 5. Deep Crawl with Link Following

```bash
node src/index.js scrape https://example.com --follow-links --max-depth 3 --max-pages 50
```

This will:
- Follow internal links up to 3 levels deep
- Scrape up to 50 pages
- Maintain context between linked pages

### 6. Verbose Mode for Debugging

```bash
node src/index.js scrape https://example.com --verbose
```

Enables detailed logging to see:
- Configuration settings
- Progress updates
- Extraction details
- Processing steps

### 7. Non-Headless Mode (Visual Browser)

```bash
node src/index.js scrape https://example.com --no-headless
```

Useful for:
- Debugging scraping issues
- Seeing what the browser sees
- Understanding dynamic content loading

### 8. Custom Delay Between Requests

```bash
node src/index.js scrape https://example.com --delay 2000 --follow-links
```

Adds a 2-second delay between requests to:
- Be respectful to the server
- Avoid rate limiting
- Reduce server load

### 9. Include Image Information

```bash
node src/index.js scrape https://example.com --include-images
```

Extracts image metadata including:
- Image URLs
- Alt text
- Titles
- Dimensions

### 10. Extended Timeout for Slow Sites

```bash
node src/index.js scrape https://slow-website.com --timeout 60000
```

Sets a 60-second timeout for pages that load slowly.

## Real-World Scenarios

### Scenario 1: Documentation Site

Scrape a documentation site with multiple pages:

```bash
node src/index.js scrape https://docs.example.com \
  --follow-links \
  --max-depth 2 \
  --max-pages 100 \
  --delay 1500 \
  -o ./docs-data \
  --verbose
```

### Scenario 2: Blog Articles

Scrape blog articles with images:

```bash
node src/index.js scrape https://blog.example.com \
  --follow-links \
  --max-pages 20 \
  --include-images \
  -f markdown \
  -o ./blog-content
```

### Scenario 3: Product Pages

Scrape product information:

```bash
node src/index.js scrape https://shop.example.com/products \
  --follow-links \
  --max-depth 1 \
  --max-pages 50 \
  --delay 2000 \
  -f json \
  -o ./products
```

### Scenario 4: Research Papers

Scrape academic content:

```bash
node src/index.js scrape https://research.example.com \
  --follow-links \
  --max-depth 2 \
  --max-pages 30 \
  --timeout 45000 \
  -f both \
  -o ./research-data \
  --verbose
```

### Scenario 5: News Articles

Scrape news articles with metadata:

```bash
node src/index.js scrape https://news.example.com/article \
  --include-images \
  -f json \
  -o ./news-data
```

## Output Usage Examples

### Using JSON Output with LLM

```javascript
// Load the chunks file for LLM processing
const fs = require('fs');
const chunks = JSON.parse(fs.readFileSync('./output/scraped-data-[timestamp]-chunks.json'));

// Process each chunk with context
chunks.chunks.forEach(chunk => {
  console.log(`Processing chunk ${chunk.metadata.chunkIndex + 1}/${chunk.metadata.totalChunks}`);
  console.log(`Context: ${chunk.context.title} - ${chunk.context.url}`);
  console.log(`Content: ${chunk.content.substring(0, 100)}...`);
  
  // Send to LLM with context
  // sendToLLM(chunk.content, chunk.context);
});
```

### Using Markdown Output

```bash
# View the main markdown file
cat ./output/scraped-data-[timestamp].md

# View individual page
cat ./output/pages-md/page-1-example-domain.md

# Convert to PDF (requires pandoc)
pandoc ./output/scraped-data-[timestamp].md -o output.pdf
```

### Analyzing the Index File

```javascript
// Load index to understand the structure
const index = JSON.parse(fs.readFileSync('./output/index.json'));

console.log(`Total pages: ${index.metadata.totalPages}`);
console.log(`Total words: ${index.metadata.totalWords}`);
console.log(`Key themes:`, index.metadata.themes);

// Navigate to specific pages
index.pages.forEach(page => {
  console.log(`${page.pageNumber}. ${page.title} (${page.wordCount} words)`);
});
```

## Troubleshooting Examples

### Example 1: Site Requires JavaScript

If a site heavily relies on JavaScript:

```bash
# Use Puppeteer (default) with longer wait time
node src/index.js scrape https://spa-site.com --timeout 45000 --verbose
```

### Example 2: Getting Blocked

If you're getting blocked:

```bash
# Add delays and custom user agent
node src/index.js scrape https://example.com \
  --delay 3000 \
  --user-agent "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
```

### Example 3: Memory Issues

For large scrapes:

```bash
# Limit pages and increase Node memory
node --max-old-space-size=4096 src/index.js scrape https://example.com \
  --max-pages 20 \
  --follow-links
```

### Example 4: Debugging Failed Scrapes

```bash
# Run with visible browser and verbose logging
node src/index.js scrape https://example.com \
  --no-headless \
  --verbose \
  --timeout 60000
```

## Best Practices

1. **Start Small**: Always test with a single page first
   ```bash
   node src/index.js scrape https://example.com --verbose
   ```

2. **Add Delays**: Be respectful to servers
   ```bash
   node src/index.js scrape https://example.com --delay 2000
   ```

3. **Limit Scope**: Don't scrape more than needed
   ```bash
   node src/index.js scrape https://example.com --max-pages 10 --max-depth 1
   ```

4. **Use Verbose Mode**: Understand what's happening
   ```bash
   node src/index.js scrape https://example.com --verbose
   ```

5. **Check Output**: Verify the quality of scraped data
   ```bash
   cat ./output/index.json
   ```

## Integration Examples

### Example 1: Automated Script

```bash
#!/bin/bash
# scrape-docs.sh

SITES=(
  "https://docs.example1.com"
  "https://docs.example2.com"
  "https://docs.example3.com"
)

for site in "${SITES[@]}"; do
  echo "Scraping $site..."
  node src/index.js scrape "$site" \
    --follow-links \
    --max-pages 50 \
    --delay 2000 \
    -o "./output/$(echo $site | sed 's/https:\/\///' | sed 's/\//-/g')"
  
  echo "Completed $site"
  sleep 5
done
```

### Example 2: Node.js Integration

```javascript
// scraper-wrapper.js
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

async function scrapeWebsite(url, options = {}) {
  const cmd = `node src/index.js scrape ${url} ${options.flags || ''}`;
  
  try {
    const { stdout, stderr } = await execPromise(cmd);
    console.log('Scraping completed:', stdout);
    return { success: true, output: stdout };
  } catch (error) {
    console.error('Scraping failed:', error);
    return { success: false, error: error.message };
  }
}

// Usage
scrapeWebsite('https://example.com', {
  flags: '--follow-links --max-pages 20 -f json'
});
```

## Tips

1. Use `--verbose` to understand what's being scraped
2. Start with `--max-pages 1` to test
3. Use `--no-headless` to debug issues
4. Check `output/index.json` for a quick overview
5. Use chunks file for LLM processing
6. Review markdown files for human verification
7. Add delays to be respectful to servers
8. Monitor output directory size for large scrapes
