# Website Scraper for LLM

A powerful Node.js-based web scraping tool designed specifically for LLM (Large Language Model) applications. This tool extracts data from websites and creates LLM-compatible files while preserving context and document structure.

## Features

- **Dual Scraping Modes**: Supports both static HTML (Cheerio) and dynamic content (Puppeteer)
- **Context Preservation**: Maintains document hierarchy, relationships, and structure
- **Multiple Output Formats**: Generates JSON and Markdown files optimized for LLM processing
- **Smart Content Extraction**: Extracts headings, paragraphs, lists, tables, links, and metadata
- **Link Following**: Optional crawling of internal links with depth control
- **Chunking Support**: Automatically splits content into LLM-friendly chunks with context
- **Rate Limiting**: Built-in delays and request throttling
- **Comprehensive Metadata**: Extracts Open Graph, Twitter Cards, and Schema.org data
- **CLI Interface**: Easy-to-use command-line interface with multiple options

## Installation

```bash
npm install
```

## Usage

### Basic Usage

Scrape a single page:

```bash
node src/index.js scrape https://example.com
```

### Advanced Options

```bash
# Specify output directory and format
node src/index.js scrape https://example.com -o ./my-output -f json

# Follow internal links with depth control
node src/index.js scrape https://example.com --follow-links --max-depth 2 --max-pages 20

# Run with visible browser (for debugging)
node src/index.js scrape https://example.com --no-headless --verbose

# Include image descriptions
node src/index.js scrape https://example.com --include-images

# Custom delay between requests
node src/index.js scrape https://example.com --delay 2000
```

### CLI Commands

#### Scrape Command

```bash
node src/index.js scrape <url> [options]
```

**Options:**

- `-o, --output <dir>` - Output directory (default: ./output)
- `-f, --format <type>` - Output format: json, markdown, or both (default: both)
- `--max-depth <number>` - Maximum crawl depth for links (default: 1)
- `--max-pages <number>` - Maximum number of pages to scrape (default: 10)
- `--delay <ms>` - Delay between requests in milliseconds (default: 1000)
- `--headless` - Run browser in headless mode (default: true)
- `--no-headless` - Run browser with GUI (for debugging)
- `--include-images` - Include image descriptions in output
- `--follow-links` - Follow internal links
- `--user-agent <string>` - Custom user agent string
- `--timeout <ms>` - Request timeout in milliseconds (default: 30000)
- `--verbose` - Enable verbose logging

#### Formats Command

```bash
node src/index.js formats
```

Lists all supported output formats.

### Examples

1. **Simple scrape with JSON output:**
   ```bash
   node src/index.js scrape https://example.com -f json
   ```

2. **Deep crawl with multiple pages:**
   ```bash
   node src/index.js scrape https://example.com --follow-links --max-depth 3 --max-pages 50
   ```

3. **Debug mode with visible browser:**
   ```bash
   node src/index.js scrape https://example.com --no-headless --verbose
   ```

4. **Scrape with custom settings:**
   ```bash
   node src/index.js scrape https://example.com -o ./data --delay 2000 --timeout 60000
   ```

## Output Structure

The tool generates the following files:

### JSON Output

- `scraped-data-[timestamp].json` - Complete data with all pages and metadata
- `scraped-data-[timestamp]-chunks.json` - Content split into LLM-friendly chunks
- `index.json` - Index file with overview and navigation
- `pages/` - Individual JSON files for each page

### Markdown Output

- `scraped-data-[timestamp].md` - Complete data in Markdown format
- `pages-md/` - Individual Markdown files for each page
- `README.md` - Documentation for the output

## Output Format Details

### JSON Structure

```json
{
  "version": "1.0",
  "generatedAt": "2025-10-07T...",
  "metadata": {
    "totalPages": 10,
    "totalWords": 5000,
    "baseUrl": "https://example.com",
    "themes": [...]
  },
  "summary": {...},
  "siteStructure": {...},
  "hierarchy": [...],
  "linkGraph": {...},
  "pages": [...]
}
```

### Chunks Format (Optimized for LLM)

```json
{
  "chunks": [
    {
      "id": "url_0",
      "context": {
        "url": "https://example.com/page",
        "title": "Page Title",
        "section": "docs",
        "chunkIndex": 0,
        "totalChunks": 3
      },
      "content": "...",
      "metadata": {...}
    }
  ]
}
```

## Architecture

The tool is built with a modular architecture:

```
src/
├── cli/           # Command-line interface
├── core/          # Core scraping logic
│   ├── scraper.js    # Main scraper
│   ├── extractor.js  # Content extraction
│   └── processor.js  # Context processing
├── output/        # Output generators
│   ├── json-generator.js
│   └── markdown-generator.js
├── utils/         # Utility modules
│   ├── url-validator.js
│   ├── logger.js
│   └── config.js
└── index.js       # Entry point
```

## Context Preservation

The tool preserves context through:

1. **Document Hierarchy**: Maintains heading structure and nesting
2. **Link Relationships**: Tracks internal and external links
3. **Site Structure**: Maps page organization and sections
4. **Metadata**: Extracts comprehensive metadata from multiple sources
5. **Chunking**: Splits content while maintaining context references
6. **Themes**: Identifies common topics across pages

## LLM Integration

The output is optimized for LLM processing:

- **Chunks File**: Use `scraped-data-[timestamp]-chunks.json` for best results
- **Context Metadata**: Each chunk includes position and relationship information
- **Size Optimization**: Chunks are sized for typical LLM context windows
- **Structured Data**: JSON format for easy parsing and processing
- **Human-Readable**: Markdown format for review and editing

## Dependencies

- **puppeteer** (^24.23.0) - Browser automation for dynamic content
- **cheerio** (^1.1.2) - Fast HTML parsing for static content
- **commander** (^14.0.1) - CLI framework
- **axios** (^1.12.2) - HTTP client for static scraping

## Requirements

- Node.js >= 16.0.0
- Sufficient disk space for output files
- Internet connection for scraping

## Error Handling

The tool includes comprehensive error handling:

- URL validation before scraping
- Timeout protection for slow pages
- Graceful fallback from dynamic to static scraping
- Detailed error logging with verbose mode
- Automatic browser cleanup

## Rate Limiting

Built-in rate limiting features:

- Configurable delay between requests
- Single concurrent request by default
- Respects server response times
- Prevents overwhelming target servers

## Best Practices

1. **Start Small**: Test with a single page before crawling
2. **Use Delays**: Add delays between requests to be respectful
3. **Check robots.txt**: Respect website scraping policies
4. **Monitor Output**: Use verbose mode to track progress
5. **Limit Depth**: Keep max-depth low to avoid excessive crawling
6. **Review Output**: Check generated files for quality

## Troubleshooting

### Browser Launch Fails

If Puppeteer fails to launch:
```bash
# Install system dependencies (Linux)
sudo apt-get install -y chromium-browser

# Or use --no-headless to see what's happening
node src/index.js scrape https://example.com --no-headless
```

### Memory Issues

For large scrapes:
- Reduce `--max-pages`
- Increase Node.js memory: `node --max-old-space-size=4096 src/index.js scrape ...`

### Timeout Errors

Increase timeout for slow sites:
```bash
node src/index.js scrape https://example.com --timeout 60000
```

## License

ISC

## Contributing

Contributions are welcome! Please ensure:
- Code follows the modular structure
- Error handling is comprehensive
- Documentation is updated
- No test files are included (as per project requirements)

## Support

For issues or questions, please check:
1. This README
2. Verbose output: `--verbose` flag
3. Generated output files for clues

## Version

1.0.0
