const { Command } = require('commander');
const path = require('path');
const { version, description } = require('../../package.json');

class CLI {
    constructor() {
        this.program = new Command();
        this.setupProgram();
    }

    setupProgram() {
        this.program
            .name('webscraper')
            .description(description)
            .version(version);

        // Main scrape command
        this.program
            .command('scrape')
            .description('Scrape a website and generate LLM-compatible files')
            .argument('<url>', 'URL to scrape')
            .option('-o, --output <dir>', 'Output directory', './output')
            .option('-f, --format <type>', 'Output format (json, markdown, both)', 'both')
            .option('--max-depth <number>', 'Maximum crawl depth for links', '1')
            .option('--max-pages <number>', 'Maximum number of pages to scrape', '10')
            .option('--delay <ms>', 'Delay between requests in milliseconds', '1000')
            .option('--headless', 'Run browser in headless mode', true)
            .option('--no-headless', 'Run browser with GUI (for debugging)')
            .option('--include-images', 'Include image descriptions in output')
            .option('--follow-links', 'Follow internal links')
            .option('--user-agent <string>', 'Custom user agent string')
            .option('--timeout <ms>', 'Request timeout in milliseconds', '30000')
            .option('--verbose', 'Enable verbose logging')
            .action(async (url, options) => {
                try {
                    await this.handleScrapeCommand(url, options);
                } catch (error) {
                    console.error('Error:', error.message);
                    process.exit(1);
                }
            });

        // List command to show supported formats
        this.program
            .command('formats')
            .description('List supported output formats')
            .action(() => {
                console.log('Supported output formats:');
                console.log('  json     - Structured JSON with metadata');
                console.log('  markdown - Human-readable Markdown format');
                console.log('  both     - Generate both JSON and Markdown files');
            });

        // Help examples
        this.program.addHelpText('after', `
Examples:
  $ webscraper scrape https://example.com
  $ webscraper scrape https://example.com -o ./my-output -f json
  $ webscraper scrape https://example.com --follow-links --max-pages 5
  $ webscraper scrape https://example.com --no-headless --verbose
  $ webscraper formats
        `);
    }

    async handleScrapeCommand(url, options) {
        // Validate URL
        if (!this.isValidUrl(url)) {
            throw new Error('Invalid URL provided');
        }

        // Validate output format
        const validFormats = ['json', 'markdown', 'both'];
        if (!validFormats.includes(options.format)) {
            throw new Error(`Invalid format. Supported formats: ${validFormats.join(', ')}`);
        }

        // Ensure output directory is absolute
        options.output = path.resolve(options.output);

        // Convert string numbers to integers
        options.maxDepth = parseInt(options.maxDepth);
        options.maxPages = parseInt(options.maxPages);
        options.delay = parseInt(options.delay);
        options.timeout = parseInt(options.timeout);

        // Validate numeric options
        if (isNaN(options.maxDepth) || options.maxDepth < 0) {
            throw new Error('Max depth must be a non-negative number');
        }
        if (isNaN(options.maxPages) || options.maxPages < 1) {
            throw new Error('Max pages must be a positive number');
        }
        if (isNaN(options.delay) || options.delay < 0) {
            throw new Error('Delay must be a non-negative number');
        }
        if (isNaN(options.timeout) || options.timeout < 1000) {
            throw new Error('Timeout must be at least 1000ms');
        }

        if (options.verbose) {
            console.log('Scraping configuration:');
            console.log(`  URL: ${url}`);
            console.log(`  Output: ${options.output}`);
            console.log(`  Format: ${options.format}`);
            console.log(`  Max Depth: ${options.maxDepth}`);
            console.log(`  Max Pages: ${options.maxPages}`);
            console.log(`  Delay: ${options.delay}ms`);
            console.log(`  Headless: ${options.headless}`);
            console.log(`  Follow Links: ${options.followLinks}`);
            console.log(`  Include Images: ${options.includeImages}`);
            console.log('');
        }

        // Import and run the scraper
        const WebScraper = require('../core/scraper');
        const scraper = new WebScraper(options);
        
        console.log(`Starting to scrape: ${url}`);
        const results = await scraper.scrape(url);
        
        console.log(`Scraping completed. Generated ${results.filesCreated} file(s) in ${options.output}`);
        
        if (options.verbose) {
            console.log('Results summary:');
            console.log(`  Pages scraped: ${results.pagesScraped}`);
            console.log(`  Total content size: ${results.totalSize} characters`);
            console.log(`  Files created: ${results.filesCreated}`);
        }
    }

    isValidUrl(string) {
        try {
            const url = new URL(string);
            return url.protocol === 'http:' || url.protocol === 'https:';
        } catch (_) {
            return false;
        }
    }

    parse(argv) {
        this.program.parse(argv);
    }

    parseAsync(argv) {
        return this.program.parseAsync(argv);
    }
}

module.exports = CLI;
