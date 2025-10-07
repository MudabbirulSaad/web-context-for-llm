const puppeteer = require('puppeteer');
const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs').promises;
const path = require('path');

const URLValidator = require('../utils/url-validator');
const Logger = require('../utils/logger');
const Config = require('../utils/config');
const ContentExtractor = require('./extractor');
const ContextProcessor = require('./processor');

class WebScraper {
    constructor(options = {}) {
        this.config = new Config();
        this.config.merge(options);
        
        this.logger = new Logger({
            verbose: this.config.get('verbose'),
            logLevel: this.config.get('logLevel')
        });
        
        this.urlValidator = new URLValidator();
        this.extractor = new ContentExtractor(this.config, this.logger);
        this.processor = new ContextProcessor(this.config, this.logger);
        
        this.browser = null;
        this.visitedUrls = new Set();
        this.scrapedData = [];
        this.stats = {
            pagesScraped: 0,
            totalSize: 0,
            filesCreated: 0,
            errors: 0
        };
    }

    /**
     * Main scraping method
     * @param {string} startUrl - URL to start scraping from
     * @returns {Object} - Scraping results
     */
    async scrape(startUrl) {
        const timer = this.logger.timer('Scraping');
        
        try {
            // Validate starting URL
            const validation = this.urlValidator.validate(startUrl);
            if (!validation.isValid) {
                throw new Error(`Invalid URL: ${validation.error}`);
            }

            this.logger.info(`Starting scrape of: ${startUrl}`);
            
            // Initialize browser if needed
            await this.initializeBrowser();
            
            // Create output directory
            await this.ensureOutputDirectory();
            
            // Start scraping
            await this.scrapeUrl(startUrl, 0);
            
            // Process and save results
            const results = await this.processResults();
            
            this.logger.success(`Scraping completed successfully`);
            return results;
            
        } catch (error) {
            this.logger.error('Scraping failed', error);
            throw error;
        } finally {
            await this.cleanup();
            timer();
        }
    }

    /**
     * Initialize Puppeteer browser
     */
    async initializeBrowser() {
        if (this.browser) return;
        
        this.logger.debug('Initializing browser');
        
        try {
            this.browser = await puppeteer.launch(this.config.getPuppeteerConfig());
            this.logger.debug('Browser initialized successfully');
        } catch (error) {
            throw new Error(`Failed to initialize browser: ${error.message}`);
        }
    }

    /**
     * Scrape a single URL
     * @param {string} url - URL to scrape
     * @param {number} depth - Current crawl depth
     */
    async scrapeUrl(url, depth) {
        // Check if we should skip this URL
        if (this.shouldSkipUrl(url, depth)) {
            return;
        }

        this.visitedUrls.add(url);
        this.logger.progress(`Scraping`, this.stats.pagesScraped + 1, this.config.get('maxPages'));

        try {
            let content;
            
            // Try dynamic scraping first (for SPAs and dynamic content)
            try {
                content = await this.scrapeDynamic(url);
                this.logger.debug(`Dynamic scraping successful for: ${url}`);
            } catch (dynamicError) {
                this.logger.debug(`Dynamic scraping failed, trying static: ${dynamicError.message}`);
                // Fallback to static scraping
                content = await this.scrapeStatic(url);
                this.logger.debug(`Static scraping successful for: ${url}`);
            }

            if (content) {
                // Extract meaningful content
                const extractedData = await this.extractor.extract(content, url);
                
                if (extractedData && extractedData.text.length >= this.config.get('minTextLength')) {
                    this.scrapedData.push(extractedData);
                    this.stats.pagesScraped++;
                    this.stats.totalSize += extractedData.text.length;
                    
                    this.logger.debug(`Extracted ${extractedData.text.length} characters from ${url}`);
                    
                    // Find and queue internal links if following links is enabled
                    if (this.config.get('followLinks') && depth < this.config.get('maxDepth')) {
                        await this.queueInternalLinks(extractedData.links, url, depth + 1);
                    }
                }
            }

            // Add delay between requests
            if (this.config.get('delay') > 0) {
                await this.sleep(this.config.get('delay'));
            }

        } catch (error) {
            this.stats.errors++;
            this.logger.warn(`Failed to scrape ${url}: ${error.message}`);
        }
    }

    /**
     * Scrape using Puppeteer (for dynamic content)
     * @param {string} url - URL to scrape
     * @returns {Object} - Page content and metadata
     */
    async scrapeDynamic(url) {
        const page = await this.browser.newPage();
        
        try {
            // Set user agent and viewport
            await page.setUserAgent(this.config.get('userAgent'));
            await page.setViewport(this.config.get('viewport'));
            
            // Navigate to page
            await page.goto(url, {
                waitUntil: 'networkidle2',
                timeout: this.config.get('timeout')
            });

            // Wait a bit for any remaining dynamic content
            await page.waitForTimeout(1000);

            // Extract content
            const content = await page.evaluate(() => {
                return {
                    html: document.documentElement.outerHTML,
                    title: document.title,
                    url: window.location.href
                };
            });

            return content;

        } finally {
            await page.close();
        }
    }

    /**
     * Scrape using Axios + Cheerio (for static content)
     * @param {string} url - URL to scrape
     * @returns {Object} - Page content and metadata
     */
    async scrapeStatic(url) {
        const response = await axios.get(url, {
            ...this.config.getHttpConfig(),
            responseType: 'text'
        });

        const $ = cheerio.load(response.data);
        
        return {
            html: response.data,
            title: $('title').text() || '',
            url: url
        };
    }

    /**
     * Check if URL should be skipped
     * @param {string} url - URL to check
     * @param {number} depth - Current depth
     * @returns {boolean} - True if should skip
     */
    shouldSkipUrl(url, depth) {
        // Check if already visited
        if (this.visitedUrls.has(url)) {
            return true;
        }

        // Check depth limit
        if (depth > this.config.get('maxDepth')) {
            return true;
        }

        // Check page limit
        if (this.stats.pagesScraped >= this.config.get('maxPages')) {
            return true;
        }

        // Check if URL should be skipped based on extension
        if (this.urlValidator.shouldSkipUrl(url)) {
            return true;
        }

        return false;
    }

    /**
     * Queue internal links for scraping
     * @param {Array} links - Array of link objects
     * @param {string} baseUrl - Base URL for resolving relative links
     * @param {number} depth - Next depth level
     */
    async queueInternalLinks(links, baseUrl, depth) {
        const baseDomain = this.urlValidator.extractDomain(baseUrl);
        
        for (const link of links) {
            if (this.stats.pagesScraped >= this.config.get('maxPages')) {
                break;
            }

            const absoluteUrl = this.urlValidator.resolveUrl(link.href, baseUrl);
            if (!absoluteUrl) continue;

            // Only follow internal links
            if (this.urlValidator.isInternalUrl(absoluteUrl, baseUrl)) {
                await this.scrapeUrl(absoluteUrl, depth);
            }
        }
    }

    /**
     * Process scraped results and generate output files
     * @returns {Object} - Processing results
     */
    async processResults() {
        this.logger.info('Processing scraped data...');
        
        // Process content to maintain context
        const processedData = await this.processor.process(this.scrapedData);
        
        // Generate output files
        const JsonGenerator = require('../output/json-generator');
        const MarkdownGenerator = require('../output/markdown-generator');
        
        const outputDir = this.config.get('outputDir');
        const format = this.config.get('format');
        
        let filesCreated = 0;
        
        if (format === 'json' || format === 'both') {
            const jsonGenerator = new JsonGenerator(this.config, this.logger);
            await jsonGenerator.generate(processedData, outputDir);
            filesCreated++;
        }
        
        if (format === 'markdown' || format === 'both') {
            const markdownGenerator = new MarkdownGenerator(this.config, this.logger);
            await markdownGenerator.generate(processedData, outputDir);
            filesCreated++;
        }
        
        this.stats.filesCreated = filesCreated;
        
        return {
            pagesScraped: this.stats.pagesScraped,
            totalSize: this.stats.totalSize,
            filesCreated: this.stats.filesCreated,
            errors: this.stats.errors,
            outputDir: outputDir
        };
    }

    /**
     * Ensure output directory exists
     */
    async ensureOutputDirectory() {
        const outputDir = this.config.get('outputDir');
        try {
            await fs.mkdir(outputDir, { recursive: true });
            this.logger.debug(`Output directory ensured: ${outputDir}`);
        } catch (error) {
            throw new Error(`Failed to create output directory: ${error.message}`);
        }
    }

    /**
     * Sleep for specified milliseconds
     * @param {number} ms - Milliseconds to sleep
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Cleanup resources
     */
    async cleanup() {
        if (this.browser) {
            try {
                await this.browser.close();
                this.logger.debug('Browser closed');
            } catch (error) {
                this.logger.warn('Error closing browser:', error.message);
            }
        }
    }
}

module.exports = WebScraper;
