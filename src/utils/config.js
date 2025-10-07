const path = require('path');
const fs = require('fs').promises;

class Config {
    constructor() {
        this.defaults = {
            // Scraping settings
            maxDepth: 1,
            maxPages: 10,
            delay: 1000,
            timeout: 30000,
            headless: true,
            followLinks: false,
            includeImages: false,
            
            // Output settings
            outputDir: './output',
            format: 'both',
            
            // Browser settings
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            viewport: {
                width: 1920,
                height: 1080
            },
            
            // Content extraction settings
            minTextLength: 10,
            maxTextLength: 1000000,
            preserveFormatting: true,
            extractMetadata: true,
            
            // Rate limiting
            concurrency: 1,
            respectRobotsTxt: true,
            
            // Logging
            verbose: false,
            logLevel: 'info'
        };
        
        this.config = { ...this.defaults };
    }

    /**
     * Load configuration from a file
     * @param {string} configPath - Path to configuration file
     */
    async loadFromFile(configPath) {
        try {
            const configData = await fs.readFile(configPath, 'utf8');
            const fileConfig = JSON.parse(configData);
            this.merge(fileConfig);
        } catch (error) {
            // Config file is optional, so we don't throw errors
            console.warn(`Could not load config file ${configPath}: ${error.message}`);
        }
    }

    /**
     * Save current configuration to a file
     * @param {string} configPath - Path to save configuration
     */
    async saveToFile(configPath) {
        try {
            const configDir = path.dirname(configPath);
            await fs.mkdir(configDir, { recursive: true });
            await fs.writeFile(configPath, JSON.stringify(this.config, null, 2));
        } catch (error) {
            throw new Error(`Could not save config file: ${error.message}`);
        }
    }

    /**
     * Merge configuration options
     * @param {Object} options - Options to merge
     */
    merge(options) {
        this.config = { ...this.config, ...options };
        this.validate();
    }

    /**
     * Get a configuration value
     * @param {string} key - Configuration key
     * @returns {*} - Configuration value
     */
    get(key) {
        return this.config[key];
    }

    /**
     * Set a configuration value
     * @param {string} key - Configuration key
     * @param {*} value - Configuration value
     */
    set(key, value) {
        this.config[key] = value;
        this.validate();
    }

    /**
     * Get all configuration
     * @returns {Object} - All configuration
     */
    getAll() {
        return { ...this.config };
    }

    /**
     * Reset configuration to defaults
     */
    reset() {
        this.config = { ...this.defaults };
    }

    /**
     * Validate configuration values
     */
    validate() {
        // Validate numeric values
        if (this.config.maxDepth < 0) {
            throw new Error('maxDepth must be non-negative');
        }
        
        if (this.config.maxPages < 1) {
            throw new Error('maxPages must be positive');
        }
        
        if (this.config.delay < 0) {
            throw new Error('delay must be non-negative');
        }
        
        if (this.config.timeout < 1000) {
            throw new Error('timeout must be at least 1000ms');
        }
        
        if (this.config.concurrency < 1) {
            throw new Error('concurrency must be positive');
        }

        // Validate format
        const validFormats = ['json', 'markdown', 'both'];
        if (!validFormats.includes(this.config.format)) {
            throw new Error(`format must be one of: ${validFormats.join(', ')}`);
        }

        // Validate log level
        const validLogLevels = ['error', 'warn', 'info', 'debug'];
        if (!validLogLevels.includes(this.config.logLevel)) {
            throw new Error(`logLevel must be one of: ${validLogLevels.join(', ')}`);
        }

        // Validate viewport
        if (this.config.viewport) {
            if (this.config.viewport.width < 100 || this.config.viewport.height < 100) {
                throw new Error('viewport dimensions must be at least 100x100');
            }
        }

        // Validate text length limits
        if (this.config.minTextLength < 0) {
            throw new Error('minTextLength must be non-negative');
        }
        
        if (this.config.maxTextLength < this.config.minTextLength) {
            throw new Error('maxTextLength must be greater than minTextLength');
        }
    }

    /**
     * Create a configuration object for Puppeteer
     * @returns {Object} - Puppeteer configuration
     */
    getPuppeteerConfig() {
        return {
            headless: this.config.headless,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-accelerated-2d-canvas',
                '--no-first-run',
                '--no-zygote',
                '--disable-gpu'
            ],
            defaultViewport: this.config.viewport
        };
    }

    /**
     * Create a configuration object for HTTP requests
     * @returns {Object} - HTTP configuration
     */
    getHttpConfig() {
        return {
            timeout: this.config.timeout,
            headers: {
                'User-Agent': this.config.userAgent
            }
        };
    }
}

module.exports = Config;
