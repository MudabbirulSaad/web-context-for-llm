# Quick Start Guide

Get started with the Website Scraper for LLM in 5 minutes.

## Installation

The dependencies are already installed. If you need to reinstall:

```bash
npm install
```

## Your First Scrape

### Step 1: Basic Scrape

```bash
node src/index.js scrape https://example.com
```

This will scrape example.com and save the results to the `output/` directory.

### Step 2: Check the Output

```bash
# List generated files
ls output/

# View the index file
cat output/index.json

# View the README
cat output/README.md
```

### Step 3: View the Results

The tool generates several files:

1. **Main JSON file**: Complete data with all pages
2. **Chunks JSON file**: LLM-optimized chunks with context
3. **Index JSON file**: Navigation and overview
4. **Markdown files**: Human-readable versions
5. **Individual page files**: Separate files for each page

## Common Commands

### Scrape with JSON Output Only

```bash
node src/index.js scrape https://example.com -f json
```

### Scrape with Markdown Output Only

```bash
node src/index.js scrape https://example.com -f markdown
```

### Scrape Multiple Pages

```bash
node src/index.js scrape https://example.com --follow-links --max-pages 10
```

### Verbose Mode (See What's Happening)

```bash
node src/index.js scrape https://example.com --verbose
```

### Custom Output Directory

```bash
node src/index.js scrape https://example.com -o ./my-data
```

## Understanding the Output

### For LLM Processing

Use the **chunks file** for best results:

```bash
cat output/scraped-data-*-chunks.json
```

This file contains:
- Content split into manageable chunks
- Context for each chunk (URL, title, position)
- Metadata for understanding relationships

### For Human Review

Use the **markdown file**:

```bash
cat output/scraped-data-*.md
```

This file contains:
- Human-readable content
- Structured headings and sections
- Links and images
- Tables and lists

### For Complete Data

Use the **main JSON file**:

```bash
cat output/scraped-data-*.json
```

This file contains:
- All scraped pages
- Complete metadata
- Site structure
- Link graph
- Hierarchy information

## Next Steps

### 1. Explore More Options

```bash
node src/index.js scrape --help
```

### 2. Read the Examples

```bash
cat EXAMPLES.md
```

### 3. Read the Full Documentation

```bash
cat README.md
```

## Troubleshooting

### Command Not Found

Make sure you're in the project directory:

```bash
cd website-scrapper
node src/index.js scrape https://example.com
```

### Browser Launch Failed

If Puppeteer fails to launch, try:

```bash
node src/index.js scrape https://example.com --verbose
```

### Timeout Errors

For slow websites, increase the timeout:

```bash
node src/index.js scrape https://example.com --timeout 60000
```

### Memory Issues

For large scrapes, limit the pages:

```bash
node src/index.js scrape https://example.com --max-pages 10
```

## Tips

1. Always start with a single page to test
2. Use `--verbose` to see what's happening
3. Check the output files to verify quality
4. Add delays (`--delay 2000`) to be respectful to servers
5. Use the chunks file for LLM processing

## Help

Get help anytime:

```bash
# General help
node src/index.js --help

# Scrape command help
node src/index.js scrape --help

# List supported formats
node src/index.js formats
```

## Example Workflow

Here's a complete workflow for scraping a documentation site:

```bash
# 1. Test with a single page
node src/index.js scrape https://docs.example.com --verbose

# 2. Check the output
ls output/
cat output/index.json

# 3. If it looks good, scrape more pages
node src/index.js scrape https://docs.example.com \
  --follow-links \
  --max-pages 20 \
  --delay 1500 \
  -o ./docs-data

# 4. Review the results
cat ./docs-data/README.md

# 5. Use the chunks file for LLM processing
cat ./docs-data/scraped-data-*-chunks.json
```

## What's Next?

- Read EXAMPLES.md for more use cases
- Read README.md for complete documentation
- Experiment with different options
- Try scraping different types of websites

## Support

If you encounter issues:

1. Check the verbose output: `--verbose`
2. Read the error messages carefully
3. Check the README.md troubleshooting section
4. Review EXAMPLES.md for similar scenarios

Happy scraping!
